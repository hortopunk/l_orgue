// launcher.js — Serveur HTTP local du launcher L'Orgue : sert src/ (front Alpine),
// expose l'API /api/data (lecture/écriture data.json) et gère l'archivage. Point d'entrée
// du launcher desktop, hors périmètre du front (src/js/*).
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const LAUNCHER_DIR = __dirname;
const PROJECT_ROOT = path.join(LAUNCHER_DIR, '..');
const CONFIG_PATH = path.join(LAUNCHER_DIR, 'config.json');
const PUBLIC_DIR = path.join(PROJECT_ROOT, 'src');

const DEFAULT_CONFIG = {
  dataJsonPath: path.join(PROJECT_ROOT, 'data', 'data.json'),
  archiveFolder: path.join(PROJECT_ROOT, 'archive'),
  port: 3847
};

function loadConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    const template = {
      dataJsonPath: '..\\data\\data.json',
      archiveFolder: '..\\archive',
      port: 3847
    };
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(template, null, 2), 'utf8');
    console.log('[config] Aucun config.json trouve : un fichier par defaut a ete cree.');
    console.log(`[config] Verifiez/ajustez les chemins dans ${CONFIG_PATH} avant de continuer.`);
  }

  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  } catch (err) {
    console.error(`[config] Impossible de lire ou parser config.json (${err.message}). Utilisation des valeurs par defaut.`);
    return DEFAULT_CONFIG;
  }

  return {
    dataJsonPath: raw.dataJsonPath ? path.resolve(LAUNCHER_DIR, raw.dataJsonPath) : DEFAULT_CONFIG.dataJsonPath,
    archiveFolder: raw.archiveFolder ? path.resolve(LAUNCHER_DIR, raw.archiveFolder) : DEFAULT_CONFIG.archiveFolder,
    port: raw.port || DEFAULT_CONFIG.port
  };
}

const config = loadConfig();

function nowInParis() {
  const parts = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).formatToParts(new Date());

  const get = (type) => parts.find((p) => p.type === type).value;
  return {
    day: get('day'),
    month: get('month'),
    year: get('year'),
    hour: get('hour').replace('24', '00'),
    minute: get('minute'),
    second: get('second')
  };
}

function archiveFileName() {
  const t = nowInParis();
  return `data_${t.day}-${t.month}-${t.year}_${t.hour}-${t.minute}-${t.second}.json`;
}

function logTimestamp() {
  const t = nowInParis();
  return `${t.day}/${t.month}/${t.year} ${t.hour}:${t.minute}`;
}

// PHASE 1.3b — throttle d'archivage : n'archive data.json avant écrasement que si
// plus de 10 min se sont écoulées depuis le dernier archivage, pour éviter une
// copie complète du fichier à chaque sauvegarde (coût disproportionné sur saisie
// continue, même avec le debounce 4s de la 1.3a).
let horodatageDerniereArchive = 0;
const INTERVALLE_MIN_ARCHIVAGE_MS = 10 * 60 * 1000;

// PHASE 1.3c — rotation : si archive/ (racine) contient plus de 100 fichiers, déplace
// les plus anciens vers archive/archives_anciennes/ (dossier déjà existant). Piège :
// le nom `data_JJ-MM-AAAA_HH-MM-SS.json` n'est PAS trié correctement par ordre
// lexicographique (ex. "01-09" précède "31-08" alors que postérieur) — tri par
// fs.statSync().mtime uniquement. Aucune suppression : purge manuelle par l'utilisateur.
const LIMITE_ARCHIVES_RACINE = 100;

// PHASE 9.3 (H.3) — plafond du corps POST. Sans lui, handlePostData() accumulait
// `body += chunk` sans borne : un corps arbitrairement gros tenait toute la RAM du
// processus launcher jusqu'à l'échec. Valeur : 50 Mo, soit ~50x le data.json réel
// (1,0 Mo mesuré) — assez large pour ne jamais gêner un usage légitime, assez bas
// pour que l'accumulation reste bornée. Compté en OCTETS (Buffer.byteLength) et non
// en longueur de chaîne : req.setEncoding('utf8') fait arriver les chunks en string,
// où un caractère accentué compte 1 alors qu'il pèse 2 octets — mesurer la chaîne
// sous-estimerait la mémoire réellement consommée.
const LIMITE_CORPS_POST_OCTETS = 50 * 1024 * 1024;

function rotationArchives() {
  const entrees = fs.readdirSync(config.archiveFolder);
  const fichiersArchive = entrees
    .filter((nom) => nom.startsWith('data_') && nom.endsWith('.json'))
    .map((nom) => {
      const chemin = path.join(config.archiveFolder, nom);
      return { nom, chemin, mtime: fs.statSync(chemin).mtime.getTime() };
    });

  if (fichiersArchive.length <= LIMITE_ARCHIVES_RACINE) return;

  fichiersArchive.sort((a, b) => a.mtime - b.mtime); // plus ancien en premier (par mtime, jamais par nom)
  const dossierAnciennes = path.join(config.archiveFolder, 'archives_anciennes');
  if (!fs.existsSync(dossierAnciennes)) {
    fs.mkdirSync(dossierAnciennes, { recursive: true });
  }

  const nombreADeplacer = fichiersArchive.length - LIMITE_ARCHIVES_RACINE;
  for (let i = 0; i < nombreADeplacer; i++) {
    const src = fichiersArchive[i].chemin;
    const dest = path.join(dossierAnciennes, fichiersArchive[i].nom);
    fs.renameSync(src, dest);
  }
  console.log(`[${logTimestamp()}] rotation archives : ${nombreADeplacer} fichier(s) deplace(s) vers archives_anciennes/`);
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  // PHASE 9.1 (H.1) — types des polices vendorisées (src/fonts/). Sans entrée
  // dédiée, serveStatic retombait sur 'application/octet-stream' : Firefox et Chrome
  // acceptent encore une woff2 ainsi typée, mais le navigateur ne peut plus l'écarter
  // tôt en cas de fichier corrompu, et la console signale un type incorrect. Les
  // formats legacy (.woff/.ttf) sont déclarés bien qu'inutilisés aujourd'hui : coût
  // nul, et évite le même piège si une police non-woff2 est ajoutée un jour.
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf'
};

// PHASE 9.6 (H.4) — EN-TÊTES DE CACHE. Sans eux, aucune réponse ne portait de
// directive : le navigateur applique alors sa propre heuristique et peut RÉAFFICHER
// index.html depuis son cache alors que le serveur est ÉTEINT. Symptôme observé le
// 22/08/2026 : page servie de mémoire, ses <script> échouant en silence, et le filet
// anti-page-blanche accusant à tort vendor/alpine.min.js — un faux coupable coûteux
// à diagnostiquer. index.html reçoit donc no-store (jamais conservé : serveur éteint
// = erreur de connexion franche, pas de page fantôme) ; les autres assets reçoivent
// no-cache, qui AUTORISE la conservation mais IMPOSE la revalidation — le fichier
// reste en cache disque et n'est retransmis que s'il a changé, donc aucun coût
// sensible sur les relances fréquentes du serveur en développement.
function enTetesCache(ext) {
  if (ext === '.html') {
    return {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache', // HTTP/1.0 : proxies et vieux caches ignorent Cache-Control
      'Expires': '0'
    };
  }
  return { 'Cache-Control': 'no-cache' };
}

function serveStatic(req, res) {
  let reqPath = decodeURIComponent(req.url.split('?')[0]);
  if (reqPath === '/') reqPath = '/index.html';

  const filePath = path.join(PUBLIC_DIR, reqPath);

  // PHASE 9.2 (H.2) — ACQUIS PRÉSERVÉ + FAILLE LATENTE CORRIGÉE.
  // Acquis (inchangé) : path.join() normalise les '..' AVANT le contrôle, donc
  // "/../data.json" est déjà résolu en chemin absolu hors src/ au moment du
  // test — c'est cet ORDRE qui fait la sûreté, ne jamais l'inverser.
  // Faille corrigée (mesurée 21/08/2026) : startsWith(PUBLIC_DIR) SEUL comparait
  // des préfixes de CHAÎNE, pas des frontières de DOSSIER — "/../src_backup/x"
  // résout en ".../l_orgue/src_backup/x", qui commence bien par ".../l_orgue/src"
  // et passait donc le contrôle, hors du bac à sable. Non exploitable en l'état
  // (0 dossier frère "src*" existant, vérifié), mais 9.1 va élargir ce qui est
  // servi (vendor/, fonts/) : le garde-fou devait être exact avant, pas après.
  // Le test compare désormais soit l'égalité stricte, soit un préfixe suivi du
  // séparateur de chemin — seule façon de comparer des dossiers et non du texte.
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403, enTetesCache('.html'));
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, enTetesCache('.html'));
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, Object.assign(
      { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' },
      enTetesCache(ext)
    ));
    res.end(content);
  });
}

function handleGetData(req, res) {
  try {
    if (!fs.existsSync(config.dataJsonPath)) {
      res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ error: `data.json introuvable à ${config.dataJsonPath}` }));
      return;
    }
    const content = fs.readFileSync(config.dataJsonPath, 'utf8');
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(content);
  } catch (err) {
    console.error(`[data] Erreur de lecture de dataJsonPath (${config.dataJsonPath}) : ${err.message}`);
    res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ error: 'Lecture de data.json impossible.' }));
  }
}

function handlePostData(req, res) {
  // PHASE 4.3.A — setEncoding('utf8') OBLIGATOIRE avant d'accumuler les chunks.
  // Sans lui, chaque chunk arrive en Buffer et `body += chunk` le convertit en
  // chaine independamment des autres : tout caractere multi-octets (accents,
  // guillemets typographiques, (R), (TM)) a cheval sur une frontiere de chunk
  // etait casse en U+FFFD. Sur data.json (1,5 Mo, donc plusieurs chunks), cela
  // corrompait silencieusement le fichier a chaque sauvegarde, a des offsets
  // differents a chaque fois — 15 caracteres detruits entre fin juillet et le
  // 11/08/2026 avant detection (audit PHASE 4.3, section 3.A).
  // setEncoding fait tamponner les octets incomplets par Node jusqu'au chunk
  // suivant : le decodage UTF-8 devient correct quelle que soit la decoupe.
  req.setEncoding('utf8');
  let body = '';
  // PHASE 9.3 — `corpsTropGros` sert de verrou : req.destroy() coupe la socket mais
  // ne garantit pas qu'aucun 'data'/'end' déjà mis en file ne sera livré ensuite.
  // Sans ce drapeau, on risquerait d'écrire une réponse déjà envoyée (ERR_STREAM_
  // WRITE_AFTER_END) ou pire, de traiter un corps tronqué comme un data.json valide.
  let octetsRecus = 0;
  let corpsTropGros = false;
  req.on('data', (chunk) => {
    if (corpsTropGros) return;
    octetsRecus += Buffer.byteLength(chunk, 'utf8');
    if (octetsRecus > LIMITE_CORPS_POST_OCTETS) {
      corpsTropGros = true;
      body = '';
      console.error(`[data] POST refuse : corps > ${Math.round(LIMITE_CORPS_POST_OCTETS / 1024 / 1024)} Mo (limite PHASE 9.3).`);
      res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ error: `Corps de requete trop volumineux (limite ${Math.round(LIMITE_CORPS_POST_OCTETS / 1024 / 1024)} Mo).` }));
      req.destroy();
      return;
    }
    body += chunk;
  });
  req.on('end', () => {
    if (corpsTropGros) return;
    let obj;
    try {
      obj = JSON.parse(body);
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ error: 'JSON invalide.' }));
      return;
    }

    const formeValide = obj && typeof obj === 'object' && !Array.isArray(obj)
      && Array.isArray(obj.matieres_premieres) && Array.isArray(obj.accords) && Array.isArray(obj.formules);
    if (!formeValide) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ error: 'Structure inattendue : matieres_premieres/accords/formules requis.' }));
      return;
    }

    try {
      if (fs.existsSync(config.dataJsonPath)) {
        const maintenant = Date.now();
        if (maintenant - horodatageDerniereArchive > INTERVALLE_MIN_ARCHIVAGE_MS) {
          if (!fs.existsSync(config.archiveFolder)) {
            fs.mkdirSync(config.archiveFolder, { recursive: true });
          }
          const archiveName = archiveFileName();
          const archivePath = path.join(config.archiveFolder, archiveName);
          fs.copyFileSync(config.dataJsonPath, archivePath);
          horodatageDerniereArchive = maintenant;
          console.log(`[${logTimestamp()}] data.json archive vers ${archiveName}`);
          rotationArchives();
        }
      }

      const tmpPath = config.dataJsonPath + '.tmp';
      fs.writeFileSync(tmpPath, body, 'utf8');
      fs.renameSync(tmpPath, config.dataJsonPath);
      console.log(`[${logTimestamp()}] data.json ecrit (${config.dataJsonPath})`);

      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ ok: true }));
    } catch (err) {
      console.error(`[data] Erreur lors de l'ecriture/archivage (${err.message})`);
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ error: "Ecriture de data.json impossible." }));
    }
  });
}

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/api/data')) {
    if (req.method === 'GET') return handleGetData(req, res);
    if (req.method === 'POST') return handlePostData(req, res);
    res.writeHead(405, enTetesCache('.html'));
    res.end('Method not allowed');
    return;
  }
  serveStatic(req, res);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[server] Le port ${config.port} est deja utilise. Fermez l'autre processus ou changez "port" dans config.json.`);
    process.exit(1);
  } else {
    console.error(`[server] Erreur serveur : ${err.message}`);
    process.exit(1);
  }
});

function openFirefox(url) {
  const candidates = [
    'C:\\Program Files\\Mozilla Firefox\\firefox.exe',
    'C:\\Program Files (x86)\\Mozilla Firefox\\firefox.exe'
  ];
  const firefoxPath = candidates.find((p) => fs.existsSync(p));

  if (!firefoxPath) {
    console.warn('[firefox] Firefox introuvable aux emplacements standards. Ouvrez manuellement : ' + url);
    return;
  }

  exec(`"${firefoxPath}" ${url}`, (err) => {
    if (err) {
      console.warn(`[firefox] Impossible de lancer Firefox (${err.message}). Ouvrez manuellement : ${url}`);
    }
  });
}

server.listen(config.port, () => {
  const url = `http://localhost:${config.port}`;
  console.log(`[server] L'Orgue launcher demarre sur ${url}`);
  console.log(`[server] dataJsonPath : ${config.dataJsonPath}`);
  console.log(`[server] archiveFolder : ${config.archiveFolder}`);
  openFirefox(url);
});
