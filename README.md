# L'Orgue

Assistant de formulation en parfumerie — catalogue de matières, bibliothèque d'accords/formules, module pédagogique avec exercice École.

Ce projet est sous licence **GNU GPL v3** — voir [LICENSE](LICENSE).


---

## Aperçu


![Écran d'accueil de L'Orgue](docs/captures/accueil.png)

<br>

![Catalogue des matières premières, filtres par famille olfactive](docs/captures/matieres.png)

<br>

![Écran Formules, onglet Accords](docs/captures/accords.png)

---

## Fonctionnalités principales

- **Base de données de matières premières** : catalogue complet (famille olfactive, fournisseur, coût, statut, fiche technique détaillée), recherche et filtres par famille/tag, fusion de doublons (alias).
- **Composition d'accords et de formules** : création et édition d'accords/formules par ingrédients (matières ou sous-accords), dosages en grammes ou en parts, suivi de versions (mère/versions) au sein d'une même filiation.
- **Scaling** : mise à l'échelle d'un accord ou d'une formule existante à un nouveau poids cible, aperçu du recalcul avant toute application.
- **Exercices École** : module pédagogique dédié, structuré par méthode (Jean Carles, Karen Gilbert simplifiée, Karen Gilbert construction fonctionnelle, Calice Becker), avec conversion d'un exercice conclu vers un accord/formule du catalogue principal sur demande explicite.

<br>

![Écran École : les quatre méthodes pédagogiques](docs/captures/ecole.png)

<br>

---

## Stack technique

- **Réactivité** : Alpine.js
- **Styles** : Tailwind (vendorisé, servi localement) + design tokens CSS
- **Persistance** : fichier `data/data.json` local, via mini-serveur Node natif (`launcher/launcher.js`)
- **Navigateur** : testé sur Firefox Desktop, 1440px de largeur et plus, thème sombre uniquement — un autre navigateur récent peut fonctionner mais n'est pas garanti
- **Environnement** : Node.js installé sur le poste, aucun serveur distant requis

---

## Installation

1. Installer [Node.js](https://nodejs.org/) (version LTS recommandée) si ce n'est pas déjà fait sur le poste.
2. Copier ou cloner le dossier du projet à l'emplacement de son choix sur le poste (l'emplacement exact n'a pas d'importance, tant qu'il reste stable d'une session à l'autre).
3. Vérifier que le dossier `src/vendor/` est bien présent : Alpine.js et Tailwind y sont fournis en fichiers figés, aucune installation ni téléchargement supplémentaire n'est nécessaire pour ces deux bibliothèques.

Aucune base de données externe, aucun compte, aucune configuration réseau n'est requise : toutes les données sont stockées localement dans `data/data.json`.

Le launcher (`launcher/launcher.js`) ne dépend d'aucun paquet npm : il n'utilise que des modules Node natifs (`http`, `fs`, `path`, `child_process`). Le `package.json` à la racine ne sert qu'à déclarer le script `npm start` et les bibliothèques vendorisées : ses listes `dependencies` et `devDependencies` sont vides, aucun `npm install` n'est nécessaire avant le premier lancement.

---

## Lancement

### Méthode simplifiée

Depuis un terminal, se placer à la racine du projet et lancer :

```bash
npm start
```

Équivalent direct, sans passer par npm (le launcher retrouve seul les dossiers du projet, quel que soit le répertoire courant) :

```bash
node launcher/launcher.js
```

Le serveur démarre, tente d'ouvrir Firefox (navigateur cible du projet ; s'il est introuvable, l'adresse à ouvrir manuellement est affichée dans le terminal) et sert l'application sur `http://localhost:3847`. Le port est configurable dans `launcher/config.json`, tout comme l'emplacement de `data.json` et du dossier d'archives.

**Ne jamais ouvrir le fichier `src/index.html` directement dans le navigateur** (double-clic ou `file://`) : l'application dépend du serveur pour charger et sauvegarder les données. Sans serveur actif, l'app affiche une erreur explicite avec un bouton **Réessayer** plutôt qu'un échec silencieux — mais elle ne fonctionnera pas tant que le serveur n'est pas lancé par la méthode ci-dessus.

### Avec un script `.bat` (Windows)

Sur Windows, un script `.bat` peut automatiser le lancement : recherche du dossier du projet, vérification de la présence de Node.js, démarrage du serveur, puis attente que celui-ci réponde avant de rendre la main. Modèle de script, à adapter aux chemins réels du poste :

```bat
@echo off
setlocal enabledelayedexpansion
rem === L'Orgue — Lancement du launcher ===
title L'Orgue - Service de lancement
set "ORGUE_DIR_1=C:\Chemin\Vers\l_orgue\launcher"
set "ORGUE_DIR_2=D:\Autre\Chemin\Vers\l_orgue\launcher"
set "ORGUE_URL=http://localhost:3847"
rem 1. Verification et selection du dossier d'acces
if exist "%ORGUE_DIR_1%\" (
    set "ORGUE_DIR=%ORGUE_DIR_1%"
    echo [OK] Repertoire principal trouve : %ORGUE_DIR_1%
) else if exist "%ORGUE_DIR_2%\" (
    set "ORGUE_DIR=%ORGUE_DIR_2%"
    echo [OK] Repertoire secondaire trouve : %ORGUE_DIR_2%
) else (
    echo [ERREUR] Aucun des repertoires specifies n'a ete trouve :
    echo   - %ORGUE_DIR_1%
    echo   - %ORGUE_DIR_2%
    goto :error
)
cd /d "%ORGUE_DIR%"
rem 2. Verification de la presence de Node.js
where node >nul 2>&1
if errorlevel 1 (
    echo [ERREUR] Node.js n'est pas installe ou pas accessible dans le PATH.
    goto :error
)
echo [OK] Demarrage du serveur L'Orgue V3...
start "L'Orgue Backend" /b node launcher.js
echo [..] Attente de la mise en route du serveur...
set "RETRIES=0"
set "MAX_RETRIES=10"
:check_port
timeout /t 1 /nobreak >nul
curl -s "%ORGUE_URL%" >nul 2>&1
if not errorlevel 1 goto :success
set /a RETRIES+=1
if !RETRIES! lss %MAX_RETRIES% goto :check_port
echo [ATTENTION] Le serveur met du temps a repondre. Ouverture forcee du navigateur.
:success
echo [OK] Serveur pret. Le launcher gere l'ouverture de Firefox.
exit /b 0
:error
echo.
echo Le lancement a echoue. Appuyez sur une touche pour quitter.
pause >nul
exit /b 1
```

**À adapter avant usage** : remplacer `ORGUE_DIR_1`/`ORGUE_DIR_2` par le ou les emplacements réels du dossier `launcher/` sur le poste concerné, et vérifier que `ORGUE_URL` correspond bien au port utilisé par `launcher.js`.

Le script vérifie les emplacements renseignés dans l'ordre, confirme la présence de Node.js, démarre `node launcher.js` en arrière-plan, puis attend que le serveur réponde avant de rendre la main (10 tentatives, 1 seconde d'intervalle) — au-delà, il ouvre quand même le navigateur en supposant que le serveur finira par répondre.

Dans les deux cas (méthode simplifiée ou script `.bat`), le launcher sert l'application et ouvre le navigateur automatiquement une fois prêt.

**Archivage automatique** : à chaque sauvegarde, `data/data.json` est archivé avant d'être écrasé (dossier `archive/`, nommage `data_JJ-MM-AAAA_HH-MM-SS.json`), avec un minimum de 10 minutes entre deux archivages. Au-delà de 100 fichiers d'archive, les plus anciens migrent automatiquement vers `archive/archives_anciennes/`.

---

## Résolution de problèmes (troubleshooting)

Les entrées sont classées par le message que vous voyez réellement — à l'écran ou dans le terminal. Cherchez le vôtre.

### Au lancement

**`node` n'est pas reconnu comme une commande interne ou externe**
Node.js n'est pas installé, ou n'est pas accessible dans le `PATH`. L'installer depuis [nodejs.org](https://nodejs.org/), puis ouvrir un **nouveau** terminal : une fenêtre déjà ouverte conserve l'ancien `PATH` et continuera d'échouer.

**`[server] Le port 3847 est deja utilise.`**
Une instance du launcher tourne déjà, probablement dans une fenêtre de terminal réduite ou fermée sans arrêter le processus. Dans ce cas, inutile d'en relancer une : l'application est déjà servie à l'adresse habituelle. Sinon, deux issues :

- retrouver l'occupant du port — sous Windows, `netstat -ano | findstr :3847` en donne le PID, que le Gestionnaire des tâches permet d'arrêter ;
- ou changer `"port"` dans `launcher/config.json` pour un port libre (3848, par exemple).

**`[firefox] Firefox introuvable aux emplacements standards. Ouvrez manuellement : http://localhost:3847`**
Ce n'est pas une panne : le launcher ne sait ouvrir que Firefox, cherché à deux emplacements précis. **Le serveur, lui, tourne normalement.** Ouvrir l'adresse affichée dans le navigateur de votre choix — l'application fonctionne dans tout navigateur récent, même si elle n'est testée que sous Firefox.

### Au chargement des données

**« Launcher inaccessible » — `Impossible de charger data.json depuis le launcher (Failed to fetch)`**
Le serveur n'est pas joignable : jamais lancé, arrêté, ou fenêtre de terminal fermée. Le relancer, puis cliquer **Réessayer**.

**« Launcher inaccessible » — `Impossible de charger data.json depuis le launcher (Réponse HTTP 503)`**
Nuance importante : le serveur **tourne**, mais ne trouve pas le fichier de données. Le terminal affiche le chemin exact qu'il a cherché (`data.json introuvable à ...`). Causes habituelles : projet déplacé, ou `dataJsonPath` de `launcher/config.json` qui pointe à côté. Corriger le chemin, puis **Réessayer**.

**Vos données restent consultables sans serveur**
Sur l'écran « Launcher inaccessible », le bouton **Ouvrir mon fichier data** charge un `data.json` (ou une archive horodatée) directement depuis le disque. Filet de secours pour consulter ou récupérer une version — mais **la sauvegarde reste impossible tant que le serveur n'est pas relancé**.

**Un bandeau rouge annonce que l'interface n'a pas pu démarrer**
Le message précise lequel des trois cas s'applique :

- *« Le serveur du launcher ne répond pas »* — serveur arrêté, le relancer ;
- *« vendor/alpine.min.js est introuvable sur le serveur (erreur 404) »* — `src/vendor/` absent ou incomplet, restaurer le projet depuis le dépôt ;
- *« a bien été téléchargé mais ne s'est pas exécuté »* — fichier corrompu, remplacer `src/vendor/alpine.min.js`.

### À la sauvegarde

**`Échec de la sauvegarde vers le launcher`**
Vos modifications ne sont pas perdues : elles restent dans l'autosave local du navigateur en attendant. Relancer le launcher, puis refaire une modification pour déclencher une nouvelle sauvegarde.

**Le terminal affiche `Erreur lors de l'ecriture/archivage`**
Le serveur n'a pas pu écrire le fichier. Vérifier l'espace disque, et surtout **si le projet réside dans un dossier synchronisé** (Synology Drive, OneDrive, Dropbox) : la synchronisation peut verrouiller `data.json` au moment de l'écriture. Mettre la synchro en pause, ou sortir le projet du dossier synchronisé.

**`Structure inattendue : matieres_premieres/accords/formules requis.` ou `JSON invalide.`**
Survient à l'import global (Paramètres → Importer) ou en Édition avancée. Le launcher refuse d'écrire un fichier qui n'a pas la forme attendue — **c'est une protection : votre `data.json` actuel est intact.** L'objet envoyé doit contenir les trois tableaux `matieres_premieres`, `accords` et `formules`, même vides.

### Divers

**`src/index.html` ouvert directement (double-clic) et rien ne fonctionne**
Comportement attendu : en `file://`, le navigateur interdit les requêtes vers le launcher ; l'application ne peut ni charger ni sauvegarder. Fermer cet onglet et passer par `npm start`.

**Une valeur modifiée réapparaît à l'ancienne après rechargement**
Une sauvegarde a échoué sans être remarquée. Le terminal du launcher est l'arbitre : chaque sauvegarde réussie y écrit une ligne `data.json ecrit`, et tout échec y laisse son motif exact.

**Récupérer une version antérieure des données**
Le dossier `archive/` contient des copies horodatées (`data_JJ-MM-AAAA_HH-MM-SS.json`), les plus anciennes étant rangées dans `archive/archives_anciennes/`. Deux façons de revenir en arrière : les charger via **Ouvrir mon fichier data** pour les inspecter d'abord, ou — launcher arrêté — remplacer `data/data.json` par la copie choisie avant de relancer.

---

## Ajouter une matière première via JSON

L'écran **Matières → fiche détail → Éditer** propose un accordéon **« Importer un JSON »** (replié par défaut) contenant un bouton **« Pré-remplir depuis ce JSON »**. Coller un objet conforme au format ci-dessous et cliquer ce bouton pré-remplit **uniquement les champs du groupe « Fiche technique »** listés plus bas (aucune écriture tant que **Enregistrer** n'est pas cliqué ensuite) — les champs des groupes Identité, Classification olfactive et Achat/stock, même présents dans l'objet collé, ne sont pas lus par ce bouton : ils doivent être saisis séparément dans le formulaire (voir *Règles* ci-dessous).

### Format attendu

Le format complet, avec les champs regroupés par usage :

```json
{
  // Identité
  "nom": "string",
  "type_matiere": "commerciale | generique",

  // Classification olfactive
  "famille_olfactive": "string | null",
  "tags": ["string"],
  "scentree_id": "string | null",
  "scentree_url": "string | null",

  // Achat et stock
  "fournisseur": "string",
  "dilution": "string",
  "cout_par_gramme": 0,
  "quantite_totale_g": 0,
  "date_achat": "iso-date",
  "limite_ifra_pct": null,
  "notes": "string",

  // Fiche technique (renseignée depuis les sources externes, voir plus bas)
  "numero_cas": "string | null",
  "tenue": "string | null",
  "usages_parfumerie": "string | null",
  "presence_naturelle": "string | null",
  "commentaires": "string | null",
  "odor_type": "string | null",
  "odor_strength": "faible | moyenne | élevée | extrême | null",
  "noms_commerciaux": ["string"],
  "designation_chimique": ["string"],
  "blenders_resume": "string | null",
  "lien_securite_externe": "string | null",
  "source": "string | null",
  "date_maj_fiche": "iso-date | null"
}
```

*Note : les commentaires `//` ci-dessus sont là pour expliquer les groupes de champs — un JSON valide ne les accepte pas, à retirer avant de coller l'objet dans l'application.*

*Précision importante : le bouton « Pré-remplir depuis ce JSON » ne lit que les 13 champs du groupe **Fiche technique** ci-dessus (`numero_cas` à `date_maj_fiche` — c'est d'ailleurs le seul bloc que l'app elle-même appelle « JSON FicheTechnique » dans le texte d'aide de la zone de collage). Les champs des groupes Identité, Classification olfactive et Achat/stock sont ignorés silencieusement par ce bouton s'ils sont présents dans l'objet collé, même si ce sont des champs réels du schéma `matiere_premiere`. En particulier, `type_matiere`, `scentree_id` et `scentree_url` n'ont aucun champ de saisie ailleurs dans l'application (uniquement affichés en lecture sur la fiche détail) ; `quantite_totale_g` n'apparaît nulle part à l'écran, ni en lecture ni en saisie.*

### Règles

- `nom` est le seul champ strictement requis à la création.
- `type_matiere` distingue une matière commerciale possédée, achetée chez un fournisseur (ex. *Ambroxan® Crystals*), d'une matière générique de référentiel externe non possédée (ex. *Ambroxan* en tant que substance) — champ obligatoire au niveau du schéma. Ce champ n'a aucun effet sur l'affichage des champs à l'écran (aucune fiche ni aucun formulaire ne conditionne un champ à sa valeur) et n'est éditable nulle part dans l'interface : il ne peut être positionné que via un import JSON global (écran Paramètres → Importer) ou l'édition JSON complète (Paramètres → Édition avancée), pas via le bouton « Pré-remplir depuis ce JSON » ni via un champ de formulaire dédié.
- `famille_olfactive` est un tag verrouillé (une des 17 familles officielles, listées dans le filtre « Familles olfactives » de l'écran Matières) — ne pas y dupliquer une valeur déjà portée par `tags[]`, et inversement.
- `tags[]` est libre : facettes secondaires, descripteurs naturel/synthétique, précisions non couvertes par `famille_olfactive`.
- Les champs scalaires laissés vides (`null` ou `""`) s'affichent comme *« Non renseigné »* dans la fiche — c'est le comportement normal, pas une erreur.
- La couleur d'affichage n'est jamais stockée : elle est calculée depuis `famille_olfactive` au moment de l'affichage.
- Aucun champ de sécurité structuré (IFRA détaillé, phrases H/P) n'est stocké : `limite_ifra_pct` est le seul champ IFRA du schéma, et `lien_securite_externe` renvoie vers la fiche source externe plutôt que de dupliquer une donnée de sécurité.

### Procédure

1. Récupérer les informations de la matière sur une fiche source (voir *Sources* ci-dessous).
2. Construire l'objet JSON selon le format ci-dessus.
3. Ouvrir la fiche matière (existante) ou créer une nouvelle matière avec au minimum un nom.
4. Depuis **Éditer**, ouvrir l'accordéon **« Importer un JSON »**, coller l'objet, puis cliquer **« Pré-remplir depuis ce JSON »**.
5. Vérifier les champs pré-remplis à l'écran (seul le bloc Fiche technique l'est — compléter manuellement Identité/Classification/Achat-stock si besoin).
6. Cliquer **Enregistrer** pour appliquer et persister.

---

## Sources d'information technique et de sécurité

Les fiches techniques (données olfactives, tenue, présence naturelle, usages, sécurité) sont constituées à partir de deux référentiels externes :

- **[The Good Scents Company (TGSC)](http://www.thegoodscentscompany.com/)** — données organoleptiques (type et force olfactifs, tenue), usages en parfumerie, présence naturelle, synonymes/désignations chimiques, informations de sécurité (Safety / Safety in use).
- **[Scentree](https://www.scentree.co/)** — classification olfactive de référence (familles olfactives) et traçabilité de fiche source (`scentree_id` / `scentree_url`).

L'Orgue ne stocke aucune donnée de sécurité structurée (pas de bloc IFRA/GHS détaillé) : `lien_securite_externe` renvoie systématiquement vers la fiche source (TGSC ou fiche IFRA officielle) où l'information est tenue à jour.

---

## Fichiers importants

- **`launcher/launcher.js`** — serveur local : sert l'application, expose le chargement/la sauvegarde des données, archive automatiquement `data/data.json` avant chaque écrasement, ouvre Firefox au démarrage.
- **`launcher/config.json`** — configuration du launcher : port d'écoute, chemin de `data.json`, dossier d'archives.
- **`data/data.json`** — données de l'utilisateur (matières, accords, formules, exercices École). Livré avec un jeu de données de départ ; les modifications ultérieures restent locales à votre poste, à vous de décider si vous les versionnez.
- **`archive/`** — copies horodatées de `data/data.json`, créées automatiquement (voir *Lancement*). Les plus anciennes sont déplacées dans `archive/archives_anciennes/` au-delà de 100 fichiers.
- **`src/index.html`** — page unique de l'application (ne jamais l'ouvrir directement, voir *Lancement*).
- **`src/js/app.js`** — logique principale : matières, accords, formules, scaling, persistance.
- **`src/js/school.js`** — logique du module École (exercices, méthodes pédagogiques).
- **`src/js/alias-matching.js`** — correspondances et fusion entre noms de matières (alias).
- **`src/js/utils.js`** — fonctions utilitaires partagées.
- **`src/css/`** — styles et jetons de design (couleurs, typographie, espacements).
- **`src/vendor/`** — bibliothèques vendorisées en versions figées (Alpine.js 3.16.2, Tailwind 3.4.17), servies localement : aucun CDN, aucun accès réseau requis.
- **`src/fonts/`** — polices EB Garamond et Libre Baskerville servies localement, pour la même raison.
- **`LICENSE`** — texte intégral de la GNU General Public License v3.

---

## Licence

L'Orgue est distribué sous licence **GNU General Public License v3.0 ou ultérieure** — le texte intégral figure dans le fichier [LICENSE](LICENSE).

Concrètement : vous êtes libre d'utiliser, d'étudier, de modifier et de redistribuer ce logiciel, à condition que toute version redistribuée le soit sous la même licence et avec son code source. Le logiciel est fourni sans aucune garantie.

Le jeu de données de départ livré dans `data/data.json` fait partie du projet et suit la même licence.
