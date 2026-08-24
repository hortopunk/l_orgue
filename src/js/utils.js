// utils.js — Fonctions utilitaires pures (UUID, dates, matching flou, téléchargement fichier)
// Aucune dépendance externe. Chargé avant app.js.

// PHASE 8.2 (E.2) — extraite de becRenderRadarSVGInner() (school.js, seule utilisatrice
// jusqu'ici, const locale) : primitive PARTAGÉE dès qu'un 2e consommateur apparaît
// (renderInfoMatiere(), même fichier) — même principe que les autres primitives de ce
// fichier (0 dépendance, utilisable par toute injection x-html du projet).
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// PHASE 8.4 (E.6) — remplace 6 générateurs quasi-identiques de school.js
// (genererIdExercice/Etape/SerieTest/Note/Role/Accessoire) : mesuré, seule leur
// LONGUEUR de suffixe aléatoire divergeait (6 caractères pour Exercice/Role, 4 pour
// les 4 autres) — écart non intentionnel (pas documenté, aucune raison fonctionnelle
// trouvée), pas une variation à préserver. Uniformisé sur 6 caractères (le plus sûr
// des deux, écart de collision négligeable dans les deux cas pour un usage
// mono-utilisateur). Préfixes conservés tels quels (valeur de débogage réelle :
// distinguer un id d'étape d'un id de rôle à la lecture d'un `data.json`).
function genererId(prefixe) {
  return `${prefixe}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Génère un UUID v4.
 * @returns {string}
 */
function genererUUID() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback (navigateurs sans crypto.randomUUID)
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * PHASE 2.7 — Primitive unique de validation numérique. La validation vivait
 * jusqu'ici dans des attributs HTML (min/max/type="number") jamais consultés
 * par Alpine côté JS (x-model ne repasse pas par le contrôle du navigateur) :
 * une valeur hors bornes, vide ou non numérique passait telle quelle en base.
 * Ne clampe PAS (une valeur hors bornes n'est pas "la borne la plus proche",
 * c'est une saisie invalide) : retourne `defaut` dans ce cas, jamais NaN.
 * @param {*} valeur
 * @param {number} [min]
 * @param {number} [max]
 * @param {number|null} [defaut]
 * @returns {number|null}
 */
function nombreBorne(valeur, min, max, defaut = null) {
  const n = typeof valeur === 'number' ? valeur : parseFloat(valeur);
  if (!Number.isFinite(n)) return defaut;
  if (min !== undefined && min !== null && n < min) return defaut;
  if (max !== undefined && max !== null && n > max) return defaut;
  return n;
}

/**
 * Retourne la date/heure courante au format ISO 8601.
 * @returns {string}
 */
function dateISOMaintenant() {
  return new Date().toISOString();
}

/**
 * Formate une date/heure ISO pour affichage compact (fr-FR).
 * @param {string} isoString
 * @returns {string}
 */
function formaterDateHeure(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  return new Intl.DateTimeFormat('fr-FR', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit'
  }).format(d);
}

/**
 * Formate une date/heure ISO pour l'Arborescence de versions (DD/MM/YYYY - HH:MM).
 * Distincte de formaterDateHeure() (fr-FR "DD/MM/YYYY HH:MM", sans tiret,
 * utilisée par l'autosave/l'historique) — séparateur demandé par Romain
 * spécifique à ce bloc, ne pas fusionner avec formaterDateHeure().
 * @param {string} isoString
 * @returns {string}
 */
function formaterDateVersion(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  const jour = String(d.getDate()).padStart(2, '0');
  const mois = String(d.getMonth() + 1).padStart(2, '0');
  const annee = d.getFullYear();
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${jour}/${mois}/${annee} - ${h}:${min}`;
}

/**
 * Génère un horodatage pour nom de fichier d'archive (YYYY-MM-DD_HHhMM).
 * @returns {string}
 */
function horodatageArchive() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}_${h}h${min}`;
}

/**
 * Normalise une chaîne pour comparaison floue (minuscules, sans accents, trim).
 * @param {string} texte
 * @returns {string}
 */
function normaliserTexte(texte) {
  if (!texte) return '';
  return texte
    .toString()
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

/**
 * Calcule la distance de Levenshtein (nombre minimal d'insertions/suppressions/
 * substitutions pour passer de a à b).
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
function distanceLevenshtein(a, b) {
  a = a || '';
  b = b || '';
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let ligneProc = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const ligneAct = [i];
    for (let j = 1; j <= n; j++) {
      const cout = a[i - 1] === b[j - 1] ? 0 : 1;
      ligneAct[j] = Math.min(
        ligneProc[j] + 1,        // suppression
        ligneAct[j - 1] + 1,     // insertion
        ligneProc[j - 1] + cout  // substitution
      );
    }
    ligneProc = ligneAct;
  }
  return ligneProc[n];
}

/**
 * Retire un 's' ou 'es' final (singularisation simple, sans dictionnaire).
 * @param {string} mot
 * @returns {string}
 */
// DETTE D-6 OUVERTE, REPORTÉE V7 (Phase 8.13, 21/08/2026, décision Romain) —
// `length > 2` casse les mots de 3 lettres finissant par "s" (ex. "cis"→"ci"),
// cause racine transverse des ex æquo à 0.85 du moteur de matching. Fonction
// partagée par les 4 profils de scoring (DOUBLON_CATALOGUE/NOM_LIBRE_INTERNE/
// NOM_LIBRE_EXTERNE/RECHERCHE_VOCABULAIRE) — la corriger ici exige la même
// validation exhaustive qu'une refonte complète du moteur, pour un gain
// aujourd'hui marginal. Contournement en place : `_departagerExterne()`
// (app.js, Levenshtein à score égal). Ne pas corriger isolément — la vraie
// solution est l'extraction du moteur en module pur (architecture B.0/B.1,
// `docs/rapports/CONCEPTION_SOLUTIONS_V6.md`), prévue pour V7.
function singulariserMot(mot) {
  if (!mot) return mot;
  if (mot.length > 3 && mot.endsWith('es')) return mot.slice(0, -2);
  if (mot.length > 2 && mot.endsWith('s')) return mot.slice(0, -1);
  return mot;
}

/**
 * Découpe un texte en tokens (racines de mots) : normalise les accents,
 * sépare sur tout caractère non alphanumérique, puis singularise chaque token.
 * @param {string} texte
 * @returns {string[]}
 */
function tokenizerMots(texte) {
  const normalise = normaliserTexte(texte);
  return normalise
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(singulariserMot);
}

// Tolérance de matching flou : un token trouvé est considéré "match" si sa
// distance de Levenshtein au meilleur token candidat est ≤ 2.
const TOLERANCE_FUZZY_MATCH = 2;

/**
 * Compare deux chaînes libres token par token (accents normalisés, pluriels
 * simplifiés) et retourne la meilleure similarité trouvée entre un token de
 * chacune.
 * @param {string} nomSaisi
 * @param {string} nomCible
 * @returns {{ distance: number, matchPct: number }}
 */
function fuzzyMatch(nomSaisi, nomCible) {
  const tokensSaisi = tokenizerMots(nomSaisi);
  const tokensCible = tokenizerMots(nomCible);

  if (tokensSaisi.length === 0 || tokensCible.length === 0) {
    return { distance: Infinity, matchPct: 0 };
  }

  let meilleureDistance = Infinity;
  let meilleureLongueur = 1;

  tokensSaisi.forEach((ts) => {
    tokensCible.forEach((tc) => {
      const d = distanceLevenshtein(ts, tc);
      if (d < meilleureDistance) {
        meilleureDistance = d;
        meilleureLongueur = Math.max(ts.length, tc.length);
      }
    });
  });

  const matchPct = meilleureDistance === Infinity
    ? 0
    : Math.max(0, Math.round((1 - meilleureDistance / meilleureLongueur) * 100));

  return { distance: meilleureDistance, matchPct };
}

/**
 * Recherche la matière première correspondant le mieux à un nom saisi (accents,
 * pluriels, variantes), via matching flou token par token (fuzzyMatch).
 * @param {string} nomSaisi
 * @param {Array<object>} matieresPremieres
 * @returns {{ matiere: object|null, distance: number, matchPct: number, trouvee: boolean }}
 */
function trouverMatiereParNomFlou(nomSaisi, matieresPremieres) {
  let meilleur = { matiere: null, distance: Infinity, matchPct: 0 };

  (matieresPremieres || []).forEach((matiere) => {
    const { distance, matchPct } = fuzzyMatch(nomSaisi, matiere.nom);
    if (distance < meilleur.distance || (distance === meilleur.distance && matchPct > meilleur.matchPct)) {
      meilleur = { matiere, distance, matchPct };
    }
  });

  return {
    matiere: meilleur.matiere,
    distance: meilleur.distance,
    matchPct: meilleur.matchPct,
    trouvee: meilleur.distance <= TOLERANCE_FUZZY_MATCH,
  };
}

/**
 * Parse une ligne au format "Nom : quantité".
 * @param {string} ligne
 * @returns {{ nom: string, quantite: string }|null}
 */
function parserLigneFormule(ligne) {
  if (!ligne) return null;
  const idx = ligne.indexOf(':');
  if (idx === -1) return null;
  const nom = ligne.slice(0, idx).trim();
  const quantite = ligne.slice(idx + 1).trim();
  if (!nom) return null;
  return { nom, quantite };
}

/**
 * Déclenche le téléchargement d'un objet JSON sous forme de fichier.
 * @param {object} donnees
 * @param {string} nomFichier
 */
function telechargerJSON(donnees, nomFichier) {
  const jsonString = JSON.stringify(donnees, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomFichier || 'data.json';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
