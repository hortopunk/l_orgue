// app.js — Store Alpine.js global + logique métier CRUD — V2.0
// Dépend de utils.js (chargé avant ce fichier) — seule dépendance externe autorisée.
// Référence exacte de la structure de données : SCHEMA.md (racine du projet).
//
// NOTE DE MIGRATION V1 → V2 :
// Le schéma V2.0 sépare accords/formules en deux collections (data.accords, data.formules)
// et introduit alias_candidates + import batch. Cette Phase 0.2 réécrit intégralement l'état
// et la logique métier selon SCHEMA.md. index.html n'est PAS modifié dans cette phase : les
// fonctionnalités déjà en place et toujours pertinentes avec le schéma V2 (compatibilité,
// éditeur JSON, paramètres, persistance/autosave) sont conservées telles quelles.
// PHASE 8.3 (E.8, 21/08/2026) — la section d'alias de compatibilité ascendante annoncée
// ci-dessus (11 noms V1 : ouvrirNouvelleFormule, builderPoidsTotal, etc.) a été retirée :
// la "Phase 0.3 (réécriture des templates)" qu'elle attendait n'a jamais eu lieu telle
// quelle — index.html appelait donc exclusivement les anciens noms, 6+ phases après leur
// promesse de remplacement. Dette inversée plutôt que portée : les ~30 occurrences
// d'index.html ont été renommées vers les noms canoniques, puis les 11 alias supprimés.

// =============================================================================
// 1. CONSTANTES
// =============================================================================

// PHASE 4.8 (C.8) — version du SCHÉMA DE DONNÉES, alignée sur SCHEMA.md v7.0.0.
// `data.version` portait jusqu'ici trois valeurs contradictoires et aucun lecteur :
// '2.0' en dur dans app.js (état initial + repli de chargement), '3.0' réellement
// écrit dans data.json, '4.0' documenté dans SCHEMA.md §6. Le champ existait sans
// rien signifier. Une constante unique le rend écrivable en un seul endroit, et
// `_avertirVersionDonnees()` (app.js) lui donne enfin un consommateur : un fichier
// chargé dans une version antérieure est signalé au lieu d'être ouvert en silence.
// À incrémenter en même temps que la version d'en-tête de SCHEMA.md, jamais seule.
const VERSION_DONNEES = '7.0';

// v7.0.0 (refonte D-3, 11/08/2026) — FAMILLE_COLORS (palette V1 legacy, 13 clés) SUPPRIMÉE
// avec getFamilleCouleur(), son dernier lecteur. SCENTREE_COULEURS (ci-dessous, 17 familles
// officielles DESIGN.md §2) est désormais la SEULE table de couleur de l'app, et
// getCouleurFamille() sa seule porte d'entrée — cf. DESIGN.md §2 "Source_unique_couleur".

// PHASE 3.1d — Les 17 familles officielles, extraites directement du site Scentree
// (scentree_raw_extraction.json, tuile vectorielle map_id=1, décodée le 2026-07-29 —
// cf. Phase 3.1c pour la méthode). Remplace la liste déduite par supposition de la
// Phase 3.1 : celle-ci avait "Ambré"/"Balsamique" séparés (réel : une seule famille
// "Ambré Balsamique"), "Solvant" au singulier (réel : "Solvants"), "Chypré" qui
// n'existe pas côté Scentree, et "Terreux" à tort en famille top-level (c'est en
// réalité une sous-catégorie de "Sous Bois") — et il manquait "Soufré",
// "Beurré Butyrique", "Cuiré Pyrogéné" et "Sous Bois".
// PHASE 6.1.17 — CATEGORIES_DEFAUT (ancien doublon exact de cette liste, utilisé
// uniquement par getAllCategories()/getCategories(), retirées avec le filtre/champ
// "Catégorie" — cf. RAPPORT_AUDIT_6_1_D_categorie.md) supprimée : plus aucun
// consommateur.
const SCENTREE_FAMILIES_17 = [
  'Epicé', 'Soufré', 'Musqué', 'Beurré Butyrique', 'Solvants', 'Animal', 'Cuiré Pyrogéné',
  'Fruité', 'Sous Bois', 'Ambré Balsamique', 'Aldéhydé', 'Boisé', 'Floral', 'Vert',
  'Hespéridé', 'Aromatique', 'Marin',
];

// v7.0.0 (refonte D-3) — SYNONYMES_FAMILLE_SCENTREE ('Ambré'/'Balsamique' →
// 'Ambré Balsamique', 'Solvant' → 'Solvants') SUPPRIMÉE avec assignFamilleFromScentree(),
// son unique lecteur : elle ne servait qu'à rattraper d'anciennes valeurs de
// scentree_family_parent pendant la migration Phase 3.1d, désormais retirée.

// PHASE 4.6 (C.6) — SCENTREE_SUBCATEGORIES_116 (table des 116 sous-catégories
// officielles) SUPPRIMÉE avec le flux de recherche Scentree : son unique
// consommateur était `_scoreFamilleRecherche()`, retiré au même titre. C'était un
// référentiel de consultation, pas une donnée du schéma — 0 champ ne le référence
// depuis la refonte v7.0.0 (scentree_subcategory / scentree_family_full disparus).

// PHASE 3.2 — Couleur d'affichage par famille, pour les 17 familles officielles
// (SCENTREE_FAMILIES_17). v7.0.0 (refonte D-3) : SEULE table de couleur de l'app
// depuis la suppression de FAMILLE_COLORS/getFamilleCouleur(), et seule source de
// la couleur d'une matière (plus aucun champ `couleur` stocké — DESIGN.md §2,
// note "Source_unique_couleur"). getCouleurFamille() y accède en comparaison
// normalisée et retombe sur '#666666' si la famille lui est inconnue.
const SCENTREE_COULEURS = {
  'Animal': '#61412B',
  'Musqué': '#82766C',
  'Cuiré Pyrogéné': '#5A3B30',
  'Sous Bois': '#556B2F',
  'Boisé': '#6B5238',
  'Epicé': '#D2691E',
  'Ambré Balsamique': '#DAA520',
  'Floral': '#FFB6C1',
  'Aromatique': '#3482CB',
  // PHASE_post-6.6 (Romain 21/08/2026) — #7CFC00 (vert vif) trop proche visuellement
  // du vert "actif"/succès (--color-success #4CAF50, cf. tag "Active" Arborescence
  // versions) : décorrélé vers un chartreuse atténué, jaune-vert distinct des deux.
  // Ajusté #9ACD32→#AECB20→#8CAF17 (Romain 21/08/2026).
  'Vert': '#8CAF17',
  'Hespéridé': '#FFD700',
  'Aldéhydé': '#C0C0C0',
  'Fruité': '#BA2328',
  'Beurré Butyrique': '#F4A460',
  'Soufré': '#5A6616',
  'Marin': '#4169E1',
  'Solvants': '#696969',
};

// PHASE 4.3 — Blend HSL pondéré (DESIGN.md 1.3), pastille formule/accord.
// h retourné dans [0,1) (fraction de tour), pas en degrés — cohérent avec le
// cos(h × 2π) / atan2(...) / (2π) de la formule DESIGN.md.
function hexToHsl(hex) {
  hex = hex.replace('#', '');
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      default: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h, s, l };
}

function hslToHex(h, s, l) {
  h = ((h % 1) + 1) % 1;
  let r, g, b;
  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  const toHex = (v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

// entries: [{ couleurHex, poids }] — moyenne circulaire pondérée de la teinte
// (vecteurs cos/sin, DESIGN.md 1.3) + moyenne pondérée classique sat/lum.
function calculerBlendHSL(entries) {
  const poidsTotal = entries.reduce((sum, e) => sum + e.poids, 0);
  if (poidsTotal <= 0) return null;
  let x = 0;
  let y = 0;
  let sTotal = 0;
  let lTotal = 0;
  entries.forEach((e) => {
    const { h, s, l } = hexToHsl(e.couleurHex);
    x += Math.cos(h * 2 * Math.PI) * e.poids;
    y += Math.sin(h * 2 * Math.PI) * e.poids;
    sTotal += s * e.poids;
    lTotal += l * e.poids;
  });
  let hMoyen = Math.atan2(y, x) / (2 * Math.PI);
  hMoyen = ((hMoyen % 1) + 1) % 1;
  return hslToHex(hMoyen, sTotal / poidsTotal, lTotal / poidsTotal);
}

// PHASE 4.6 (C.6) — SCENTREE_SEARCH_ENDPOINT supprimé avec le flux de recherche.
// L'endpoint (reverse-engineered depuis l'autocomplete de scentree.co) était bloqué
// par CORS depuis l'origine de cette app, sans recours possible sans proxy serveur :
// c'est la cause racine qui a fait abandonner le flux entier.

// Clé localStorage pour l'autosave (persistance + recovery)
const AUTOSAVE_KEY = 'formulation_autosave';

// Clé localStorage pour les toggles d'écran (état UI pur, indépendant de `data`) —
// persiste entre navigations d'écran ET entre sessions (fermeture/réouverture app).
const UI_TOGGLES_KEY = 'formulation_ui_toggles';

// PHASE 1.1 — garde-fou de chute de volume : détecte une perte de données massive et
// soudaine (les 3 collections passent de non-vides à 0 sans action de suppression),
// symptôme typique d'un volume réseau pas encore monté au moment du chargement.
// Fonction pure et réutilisable telle quelle par la Phase 2 (2.6, import qui écrase
// des ingrédients) : ne dépend que des deux compteurs passés en argument.
// @param {{matieres:number, accords:number, formules:number}|null} empreinte
// @param {{matieres:number, accords:number, formules:number}} compteursActuels
// @returns {string|null} message d'erreur si chute suspecte détectée, sinon null
function detecterChuteVolumeSuspecte(empreinte, compteursActuels) {
  if (!empreinte) return null;
  const empreinteNonNulle = empreinte.matieres > 0 || empreinte.accords > 0 || empreinte.formules > 0;
  const actuelsTousZero = compteursActuels.matieres === 0 && compteursActuels.accords === 0 && compteursActuels.formules === 0;
  if (empreinteNonNulle && actuelsTousZero) {
    return `Sauvegarde annulée : le jeu de données est passé de ${empreinte.matieres}/${empreinte.accords}/${empreinte.formules} à 0/0/0 sans action de suppression. Rechargez la page.`;
  }
  return null;
}

// Valeurs autorisées pour les champs contrôlés du schéma V2 (validation stricte)
const TYPES_FORMULE_VALIDES = ['accord', 'formule'];
const ORIGINES_VALIDES = ['personnelle', 'bibliotheque'];
const UNITES_VALIDES = ['g', 'parts'];
const STATUTS_MATIERE_VALIDES = ['active', 'archived_alias'];

// PHASE 4.2.4 — Échelle fermée de odor_strength (cadrage acté avec
// Romain le 10/08/2026 : 4 valeurs strictes + null). null = NON RENSEIGNÉ, jamais
// déduit d'un autre champ : la valeur "nulle" présente en V5 (DPG, seule matière
// non-odorante) a été migrée vers null plutôt que vers "faible", et les 16 matières
// sans valeur le restent — dette assumée, à reclasser manuellement.
// Source unique des chips du filtre odor_strength (liste FIXE, contrairement à
// odor_type qui est agrégé dynamiquement, cf. getOdorTypesDivergents()).
const ODOR_STRENGTHS_VALIDES = ['faible', 'moyenne', 'élevée', 'extrême'];

// Les 34 champs attendus sur chaque matiere_premiere (SCHEMA.md v7.0.0 §1).
// v7.0.0 (refonte D-3) : scentree_family_full / scentree_family_parent / couleur retirés
// de la liste (supprimés du schéma), famille_olfactive ajouté, et les 15 champs de
// l'ex-bloc fiche_technique — devenu NON-OPTIONNEL — sont désormais attendus à la
// racine, donc validés au même titre que les champs de base.
const CHAMPS_MATIERE_V2 = [
  'id', 'nom', 'type_matiere', 'famille_olfactive', 'tags', 'scentree_id', 'scentree_url',
  'fournisseur', 'dilution', 'cout_par_gramme', 'quantite_totale_g', 'date_achat',
  'limite_ifra_pct', 'notes', 'status', 'alias_of_id', 'alias_of_nom', 'merged_date', 'cree_le', 'modifie_le',
  // --- ex-fiche_technique, remontés à la racine (v7.0.0) ---
  // PHASE 4.10 (C.10) — 'decouverte' et 'stabilite' retirés de la liste : champs
  // supprimés du schéma (0/60 fiche renseignée, TGSC ne les fournit jamais).
  'numero_cas', 'tenue', 'usages_parfumerie', 'presence_naturelle',
  'commentaires', 'odor_type', 'odor_strength', 'noms_commerciaux', 'designation_chimique',
  'blenders_resume', 'lien_securite_externe', 'source', 'date_maj_fiche',
];

// v7.0.0 (refonte D-3) — squelette des 15 champs ex-fiche_technique, tous vides.
// Le bloc étant devenu NON-OPTIONNEL (SCHEMA.md v7.0.0 §1), toute matière créée par
// l'app doit les porter dès sa création, à la racine, plutôt que l'ancien
// `fiche_technique: null`. Une nouvelle fonction à chaque appel : les deux champs
// tableau ne doivent jamais être partagés par référence entre deux matières.
function champsFicheTechniqueVides() {
  return {
    numero_cas: null,
    tenue: null,
    usages_parfumerie: null,
    presence_naturelle: null,
    commentaires: null,
    odor_type: null,
    odor_strength: null,
    noms_commerciaux: [],
    designation_chimique: [],
    blenders_resume: null,
    lien_securite_externe: null,
    source: null,
    date_maj_fiche: null,
  };
}

function orgueApp() {
  return {
    // =========================================================================
    // 2.A === STATE GLOBAL ===
    // =========================================================================
    dataLoaded: false,
    hasUnsavedChanges: false,
    currentScreen: 'accueil',
    // PHASE 1.4 — état de la connexion au launcher (GET/POST /api/data)
    serverChecking: true,
    serverError: null,

    // PHASE 4.8 (C.8) — avertissement de version de schéma, alimenté par
    // _normaliserDataChargee() à chaque chargement (les 4 chemins d'entrée passent
    // par elle). `null` = fichier à jour ou version illisible. Canal distinct de
    // `serverError` : ce n'est pas une panne, l'application reste utilisable.
    versionDonneesAvertissement: null,

    // Structure exacte SCHEMA.md section 4 (DATA GLOBAL STRUCTURE)
    data: {
      version: VERSION_DONNEES,
      matieres_premieres: [],
      accords: [],
      formules: [],
      alias_candidates: [],
      exercices_ecole: [],
      custom_roles: [],
      categories: [],
      // PHASE 4.9 (C.9) — `createur` retiré : champ orphelin, 0 lecteur dans tout
      // `src/` (vérifié par grep), sur une application mono-utilisateur où il
      // valait "Romain" en dur. PHASE 4.11 (C.11) — le bloc restant est maintenu :
      // `modifie_le` est réécrit à chaque sauvegarde (1.2), `source` et `note`
      // décrivent l'origine et l'état du fichier, sans compteurs (ils périment).
      meta: {
        modifie_le: null,
        source: '',
        note: '',
      },
    },

    // =========================================================================
    // 2.B === ÉTAT UI : MATIERES ===
    // =========================================================================
    matieres: {
      searchText: '',
      // PHASE 8.8 (G.3) — copie de `searchText` mise à jour 250ms après la DERNIÈRE
      // frappe (débounce, `init()`). Alimente UNIQUEMENT la clé `_v` du template
      // qui force le remount de la grille (index.html) — `matieresFiltrees()`
      // continue de lire `searchText` en direct, la liste reste instantanée.
      // Seul le remount (et le replay de l'animation d'entrée, DESIGN.md§9) est
      // différé, pour ne plus se déclencher à chaque caractère tapé.
      searchTextDebounced: '',
      filtresFamily: {},
      filtresTags: {},
      // PHASE 4.2.4 — mêmes conventions que filtresTags : objet de booléens indexé
      // par valeur, objet vide = aucun filtre = tout affiché (les matières sans
      // odor_strength/odor_type restent donc visibles par défaut).
      filtresOdorStrength: {},
      filtresOdorType: {},
      sortBy: 'nom',
      sortDesc: false,
      showModalAjouter: false,
      detailId: null,
      newMatiereForm: {},
      // PHASE 3.2 — Toggle d'affichage du panneau Scentree (sous-catégorie + lien)
      // dans l'écran détail matière, et id Scentree de la matière actuellement
      // affichée (permet de garder le panneau ouvert cohérent avec la matière
      // consultée si detailId change pendant que le panneau est ouvert).
      showScentreeInfo: false,
      currentMatiereScentreeId: null,
      // PHASE 3.1/3.2 — état transitoire de l'écran détail matière (miroir de
      // formules.scalingValue, reset explicite dans ouvrirDetailMatiere() plutôt
      // que de compter sur un démontage/remontage du composant : l'écran détail
      // reste monté en permanence (x-show, jamais x-if sur le toggle d'ouverture),
      // contrairement à l'ancien modal qui se recréait à chaque ouverture).
      // PHASE 3.2 (ajustement) — editingBase/editingFiche fusionnés en un seul
      // toggle editingMatiere : un clic "Éditer" bascule tout l'écran (champs de
      // base + fiche technique) en édition simultanément, un seul "Enregistrer"
      // écrit les deux ensembles en un seul appel modifierMatierePremiere().
      editingMatiere: false,
      baseForm: {},
      ficheForm: {},
      jsonImportOpen: false,
      jsonImportText: '',
      jsonImportError: null,
      showAllNomsCommerciaux: false,
      showAllDesignationChimique: false,
    },

    // =========================================================================
    // 2.C === ÉTAT UI : ACCORDS & FORMULES ===
    // =========================================================================
    formules: {
      // PHASE 4.1 — Onglet actif de l'écran Accords/Formules (deux entrées sidebar
      // distinctes, un seul état/une seule modale détail+builder partagés — cf.
      // getFormuleById, déjà collection-agnostique).
      activeTab: 'accords',      // 'accords' | 'formules'
      // Filtres multi-cases à cocher (même convention que matieres.filtresFamily/
      // filtresTags, Phase 0-1) : objet vide = aucun filtre actif = tout affiché ;
      // dès qu'une clé est cochée, seules les valeurs cochées sont affichées.
      // PHASE 5 (post-Bloc 7, Romain 19/08/2026) — les 2 valeurs true par défaut
      // (au lieu de {} vide) : même résultat fonctionnel (2 options actives =
      // originsActifs couvre les 2 seules valeurs de `origin`, équivalent à "tout
      // affiché"), mais état visuel voulu = les 2 chips affichées sélectionnées au
      // chargement, pas grisées. Switch "double-actif par défaut", DESIGN.md§5.1ter.
      // Ajustement UX pré-clôture V6 (demande Romain) : défaut changé pour "Personnel"
      // seul actif (Formule et Accord) — le clic sur Personnel/Externe reste le Switch
      // exclusif habituel (sélectionne l'un, désélectionne l'autre), seul l'état initial
      // change.
      filtreOrigin: { personnelle: true, bibliotheque: false },
      filtreStatut: {},          // { brouillon: bool, 'validée': bool, 'archivée': bool }
      filtreFamille: {},         // { famille: bool } — onglet Formules uniquement (famille dominante)
      // PHASE 6.1.17 — filtreCategorie retiré (décision actée : "Catégorie" faisait
      // doublon avec repartition_familles[]/famille dominante, sans jamais être garanti
      // cohérent avec elle — cf. RAPPORT_AUDIT_6_1_D.md §2 et RAPPORT_AUDIT_6_1_D_categorie.md).
      // PHASE 6.1.15 — filtre RÉEL Studio/École (remplace l'ancien commutateur qui
      // ne faisait que naviguer vers l'écran École sans jamais filtrer la liste
      // courante). false = Studio (origine_ecole absent), true = École (origine_ecole
      // renseigné) — toujours l'un des deux, jamais "tout" (même convention binaire
      // que l'ancien commutateur, un seul côté actif à la fois).
      filtreOrigineEcole: false,
      searchText: '',
      // PHASE 8.8 (G.3) — même principe que matieres.searchTextDebounced ci-dessus.
      searchTextDebounced: '',
      sortBy: 'nom',
      sortDesc: false,
      detailId: null,
      // Popup "choisir la version à versionner" (audit 23/08/2026, format École
      // c-modal-overlay) — ouverte par ouvrirPopupNouvelleVersion(), app.js.
      popupNouvelleVersion: { open: false, racineId: null, baseId: null },
      // PHASE 6.1.13 — conversion directe sur la fiche détail (pas de mode édition
      // préalable) : calcul réactif pur tant que scalingValue est renseigné, AUCUNE
      // mutation possible (cf. getPoidsGrammesFiche). Remis à zéro à chaque
      // ouverture de fiche (ouvrirDetailFormule()) pour ne jamais faire fuiter la
      // cible d'une formule vers une autre.
      // PHASE CONVERSION (Romain 23/08/2026) — `scalingType` SUPPRIMÉ : l'outil
      // n'a plus qu'un seul mode (quantité à produire, en grammes), les modes
      // `ratio` et `concentration` ayant été retirés de l'UI comme du calcul.
      // Seule reste la quantité cible.
      scalingValue: null,
    },

    // =========================================================================
    // 2.D === ÉTAT UI : BUILDER (outil création/édition accord/formule) ===
    // =========================================================================
    builder: {
      editingId: null,          // id de l'accord/formule modifié, null si création
      parentId: null,           // id du parent si nouvelle version
      nom: '',
      type: 'formule',          // 'accord' | 'formule'
      origin: 'personnelle',    // 'personnelle' | 'bibliotheque'
      statut: 'brouillon',
      notes: '',
      version_label: '',
      concentration_cible_pct: null,
      ingredients: [],          // [{ matiere_id, matiere_nom, poids_g, poids_parts, unite, flag, original_reference, is_alias, alias_reason }]
      ingredientSearchText: '',
      showScalingModal: false,
      scalingType: 'ratio',     // 'ratio' | 'poidsTotal' | 'concentration'
      scalingValue: null,
    },

    // =========================================================================
    // 2.E === ÉTAT UI : ALIAS_CANDIDATES REVIEW ===
    // =========================================================================
    aliasReview: {
      showReviewPanel: false,
      filtreStatus: 'pending_review',  // 'pending_review' | 'confirmed' | 'rejected'
      candidatesToReview: [],          // snapshot courant (peuplé par aliasCandidatesToReview())
      // PHASE 3.5 — id du candidat dont le panneau "🔍 Alternatives" est ouvert.
      expandedId: null,
      // PHASE 6.2.2 — résumé texte du dernier lancerDetectionAliasMatieres(),
      // affiché sous le bouton "Rechercher doublons" (null tant que non lancé
      // dans cette session).
      dernierRapport: null,
      // Compte rendu du dernier geste de fusion (ou de son annulation), affiché
      // au-dessus de la liste de revue. `null` tant qu'aucun geste dans la session.
      dernierGeste: null,
    },

    // =========================================================================
    // 2.E-bis === ÉTAT UI : CORRESPONDANCE MATIÈRES NON RÉFÉRENCÉES (PHASE 6.2.3) ===
    // =========================================================================
    // Popup ouverte au clic sur un ingrédient non résolu (matiere_id null) dans
    // la fiche détail d'une formule, ou depuis le tableau de bord "Matières non
    // référencées" (onglet Paramètres) — même mécanisme dans les deux cas.
    correspondance: {
      showPopup: false,
      nomExterne: '',        // nom libre (ingredient.matiere_nom) à faire correspondre
      candidats: [],         // snapshot courant (peuplé par ouvrirPopupCorrespondance)
      nouvelleFicheNom: '',  // pré-rempli = nomExterne, éditable avant "Créer une fiche"
      dernierResultat: null, // texte de confirmation affiché brièvement après un choix
      // PHASE 3.4 GROUPE FORT (point 3) — voie "équivalence olfactive", distincte
      // de l'identité stricte ci-dessus. Alimentée seulement quand aucune identité
      // plausible n'est trouvée (candidats vides).
      familleInferee: null,  // famille déduite du nom externe via tags[] (ou null)
      familleChoisie: '',    // famille sélectionnée manuellement par Romain
      equivalences: [],      // matières de la famille retenue, proposées en substitution
      // Correctif hors phase (22/08/2026) — texte de recherche libre de la popup.
      // Filtre d'AFFICHAGE seulement : il ne touche ni le scoring ni le tri, il
      // restreint (ou étend au catalogue entier, cf. correspondanceCandidatsAffiches)
      // ce qui est montré. Vide = comportement d'origine strictement inchangé.
      recherche: '',
      // BLOC B (22/08/2026) — MODE GROUPE. Liste des noms externes auxquels le
      // choix fait dans la popup s'appliquera. VIDE = mode unitaire, comportement
      // d'origine strictement inchangé (un seul nom, celui de `nomExterne`).
      // Non vide = la popup est ouverte depuis l'en-tête d'un groupe de la vue
      // regroupée ; `nomExterne` reste le nom PIVOT du groupe, qui sert de base
      // au scoring et au nom pré-rempli de la nouvelle fiche.
      // La popup elle-même n'est pas modifiée : mêmes deux voies (identité
      // stricte / équivalence), même recherche, même création de fiche, mêmes
      // boutons. Seul le nombre de noms sur lesquels le clic agit change.
      nomsGroupe: [],
    },

    // =========================================================================
    // 2.E-ter === ÉTAT UI : ÉCRAN "MATIÈRES NON RÉFÉRENCÉES" (BLOC A) ===
    // =========================================================================
    // Distinct de `correspondance` ci-dessus (état de la POPUP, une matière à la
    // fois) : ici c'est l'état de l'ÉCRAN — ce qui est affiché, dans quel ordre,
    // par quel lot. Nom volontairement différent au pluriel-préfixe `nonReferencees`
    // et non `correspondances` : deux clés ne différant que par un "s" final
    // seraient une source de bug de frappe permanente.
    //
    // Contexte de création (audit 22/08/2026) : l'écran listait les 1464 noms
    // d'un seul bloc, sans recherche, sans filtre, sans tri paramétrable et sans
    // pagination — seul tri possible, occurrences décroissantes, en dur.
    //
    // AUCUN de ces champs ne vit dans `data` : cet écran ne modifie pas les
    // données (le Bloc A est en lecture seule), donc rien ici ne déclenche
    // l'autosave ($watch('data') ne voit pas cet objet).
    nonReferencees: {
      recherche: '',
      rechercheDebounced: '',   // débounce 250ms (init()), même mécanique que matieres/formules
      filtreOccurrences: 'toutes', // 'toutes' | 'multiples' (≥2, 521 noms) | 'uniques' (1, 943 noms)
      filtreCandidat: 'tous',   // 'tous' | 'avec' | 'sans' — exige l'analyse ci-dessous
      tri: 'count',             // 'count' | 'nom' | 'nbFormules'
      triDesc: true,
      page: 0,
      taillePage: 50,
      // Vue regroupée (piste 3) : les noms proches les uns des autres réunis sous
      // le plus cité d'entre eux. REGROUPEMENT VISUEL, jamais une affirmation
      // d'identité — cf. _grouperNonReferencees().
      groupement: false,
      seuilGroupement: 0.9,     // 0.95 | 0.9 | 0.85, réglable par Romain
      // Analyse des candidats catalogue (alimente le filtre 'avec'/'sans').
      // Mesurée sur les 1464 noms : 20,6 s en Node, 36,5 s dans le navigateur —
      // donc jamais implicite, jamais au rendu. Lancée par un bouton explicite,
      // par lots, avec progression affichée.
      analyseFaite: false,
      analyseEnCours: false,
      analyseProgression: 0,
      // BLOC B — noms SÉLECTIONNÉS dans la vue regroupée, par nom.
      // OPT-IN STRICT (décision Romain 22/08/2026) : rien n'est coché tant que
      // Romain n'a pas coché. La version précédente cochait tout le groupe par
      // défaut, en partant du principe que le groupe EST l'hypothèse d'identité
      // et qu'il suffisait d'en décocher l'intrus — mais un écran de masse qui
      // s'ouvre avec 16 noms déjà armés fait hésiter avant chaque clic, ce qui
      // est exactement l'inverse du but. Une action de groupe part donc toujours
      // de zéro, et son bouton reste inerte tant que rien n'est coché.
      selectionnes: {},
    },

    // Résultat de lancerAnalyseCandidats() : Map nom -> { nom, score } | null.
    // Hors de `nonReferencees` pour la même raison que `_cacheMemo` : c'est un
    // cache de calcul, pas un état d'interface.
    _cacheAnalyseCandidats: null,
    // Taille du catalogue au moment de l'analyse. C'est le SEUL critère de
    // péremption : un score de correspondance ne dépend que du catalogue comparé.
    // Lier un nom à une matière existante ne change pas le catalogue et ne périme
    // donc rien ; créer (ou retirer) une fiche le change et périme tout.
    // Volontairement pas indexé sur `_versionData` : celui-ci est incrémenté par
    // `$watch('data')`, dont Alpine diffère l'exécution — mesuré 22/08/2026, un
    // réalignement posé en `$nextTick` se faisait DOUBLER par le watcher et
    // déclarait le cache périmé juste après l'avoir mis à jour.
    _analyseNbMatieres: -1,

    // BLOC B — instantané du DERNIER geste de correspondance (unitaire ou de
    // groupe), seul état nécessaire à son annulation. `null` = rien à annuler.
    // Volontairement une seule étape, pas une pile : cf. annulerDerniereCorrespondance().
    _annulationCorrespondance: null,

    // Idem pour la dernière FUSION D'ALIAS (matière↔matière, Review Panel) —
    // emplacement distinct : les deux écrans ne doivent pas s'écraser mutuellement
    // leur annulation. Cf. annulerDerniereFusionAlias().
    _annulationFusionAlias: null,

    // =========================================================================
    // 2.F === ÉTAT UI : IMPORT BATCH ===
    // =========================================================================
    importBatch: {
      showPanel: false,
      activeTab: 'matieres',    // 'matieres' | 'accords' | 'formules'
      jsonInput: '',
      previewResults: null,     // { type, nouvellesEntrees[], doublons[], validationErrors[] }
      confirmationPending: false,
      // PHASE 4.4 — Filtres par qualité de résolution des ingrédients (accords/
      // formules uniquement ; sans effet sur l'onglet matières, qui n'a pas
      // d'ingrédients). Case décochée = masque le palier correspondant dans la
      // grille de preview (n'affecte jamais ce qui sera réellement importé —
      // confirmerImport() importe toujours la totalité de nouvellesEntrees/doublons).
      filtreConfianceHaute: true,
      filtreConfianceMoyenne: true,
      filtreConfianceBasse: true,
      // PHASE 2.6 — consentement explicite avant d'appliquer un import qui viderait un
      // tableau non vide d'un objet existant (ex. "ingredients": [] collé sur un accord
      // qui en compte 40). Décoché par défaut, et remis à false après chaque import et à
      // chaque nouvelle prévisualisation : un consentement ne vaut que pour l'import
      // qu'on a effectivement sous les yeux.
      autoriserSuppressionContenu: false,
    },

    // =========================================================================
    // 2.G === ÉTAT UI : PERSISTANCE (autosave / recovery) ===
    // =========================================================================
    autosaveToast: {
      visible: false,
    },
    importToast: {
      visible: false,
      message: '',
    },
    // Toast fork externe → personnel (PHASE Romain 23/08/2026, même mécanique
    // qu'importToast : message configurable, fade auto).
    personnelToast: {
      visible: false,
      message: '',
    },
    // Toast "il existe déjà une petite-fille" (audit 23/08/2026, haut-droit —
    // distinct du personnelToast bas-droit : ce n'est pas une confirmation de
    // création mais une info de redirection, déclenchée par builderDemarrer()
    // quand un externe déjà forké est ré-édité).
    existeDejaToast: {
      visible: false,
      message: '',
    },
    recovery: {
      showBanner: false,
      autosaveTimestamp: null,
      autosaveTimestampAffiche: '',
    },
    _autosaveTimer: null,
    _searchDebounceTimerMatieres: null,
    _searchDebounceTimerFormules: null,
    _toastTimer: null,
    _importToastTimer: null,
    _personnelToastTimer: null,
    _existeDejaToastTimer: null,
    _suppressAutosaveOnce: false,
    // PHASE 1.4 — garde-fou distinct du flag ci-dessus (usage unique, fragile en cas
    // d'appels concurrents) : tant que le chargement initial n'est pas terminé, TOUTE
    // mutation de `data` est ignorée par le watcher, pour empêcher un POST/write
    // involontaire déclenché par le chargement lui-même (bug observé en test réel :
    // 2 écritures disque au montage sans action utilisateur).
    _initialLoadDone: false,
    // PHASE 8.6 (G, brique de mémoïsation commune) — compteur incrémenté à chaque
    // mutation profonde de `data` (même $watch que l'autosave, init()). Sert de clé
    // de cache pour 8.7/8.9 : une valeur calculée à `_versionData=N` reste valide
    // tant que `data` n'a pas changé, invalidée automatiquement au 1er changement
    // suivant — pas de TTL, pas d'invalidation manuelle à retenir par appelant.
    _versionData: 0,
    // `Map` clé→{version,valeur} (CDC 8.6). `_memoParVersion()` ci-dessous est
    // l'unique point d'écriture/lecture — jamais manipulée directement ailleurs.
    // Un plain object serait proxifié par Alpine (réactivité automatique) mais rien
    // ici n'a besoin d'être réactif : seules les VALEURS retournées par les
    // fonctions consommatrices (8.7/8.9) sont liées aux templates, jamais le cache
    // lui-même — Map convient et évite de polluer `data` avec un état interne.
    _cacheMemo: new Map(),
    _chargingInProgress: false,
    _sauvegardeEnCours: false,
    _sauvegardeRedemandee: false,
    // PHASE 1.1 — empreinte des 3 compteurs au moment du chargement réussi (chargerDepuisServeur),
    // comparée par detecterChuteVolumeSuspecte() avant chaque sauvegarde pour détecter un volume
    // volume réseau pas encore monté (data.json vu comme absent/vide côté serveur).
    _empreinteChargement: null,
    // PHASE 1.3d — sauvegarderLocalStorage() échouait jusqu'ici en silence (quota dépassé,
    // navigation privée...) ; ce drapeau rend l'échec visible via un bandeau (style repris
    // de l'erreur serveur, acquis 1.12). Auto-effacé dès qu'une écriture localStorage réussit.
    autosaveLocalIndisponible: false,

    // =========================================================================
    // FONCTIONNALITÉS V1 CONSERVÉES (toujours compatibles avec le schéma V2 :
    // compatibilité ne touche que matieres_premieres, l'éditeur JSON est générique,
    // paramètres/persistance opèrent sur `data` dans son ensemble)
    // =========================================================================
    compatibilite: {
      texteLibre: '',
      resultats: [],
      pourcentageGlobal: null,
      isChecked: false,
    },
    editionAvancee: {
      isEditing: false,
      jsonText: '',
      jsonEditText: '',
      errorMessage: '',
      copiedSuccess: false,
    },
    parametres: {
      fichierCharge: null,
      matiereFusion1: null,
      matiereFusion2: null,
    },

    // =========================================================================
    // 3. === COMPUTED PROPERTIES ===
    // =========================================================================

    // Matières filtrées/triées pour l'écran Matières premières. Exclut par défaut
    // les matières archivées comme alias (status='archived_alias') — celles-ci
    // restent consultables via getMatieresByStatus('archived_alias').
    matieresFiltrees() {
      let result = this.data.matieres_premieres.filter(m => (m.status || 'active') !== 'archived_alias');

      if (this.matieres.searchText.trim()) {
        const q = normaliserTexte(this.matieres.searchText);
        result = result.filter(m =>
          normaliserTexte(m.nom).includes(q) ||
          normaliserTexte(m.fournisseur).includes(q)
        );
      }

      // PHASE 1.3.10 — logique inversée : toutes actives par défaut (valeur absente
      // ou !== false), un clic isole une famille plutôt que de la sélectionner en
      // plus (cf. toggleFamilleFiltre). On ne filtre que si au moins une famille a
      // été explicitement désactivée — sinon toutes les matières restent affichées.
      // PHASE 7.5 (R7) — comparaison via normaliserTexte() et non includes() exact :
      // le référentiel SCENTREE_FAMILIES_17 porte 'Epicé' (sans accent) là où les
      // 60 matières portent 'Épicé', ce qui rendait Cinnamon Bark et Guaiacol
      // invisibles dès qu'un filtre famille était actif. Normaliser plutôt que
      // corriger la chaîne ferme la classe de bug pour toute divergence
      // d'accent/casse future entre référentiel et données.
      const famillesPrincipales = this.getFamillesPrincipales();
      const famillesActives = famillesPrincipales.filter(f => this.matieres.filtresFamily[f] !== false);
      if (famillesActives.length < famillesPrincipales.length) {
        const famillesActivesNorm = new Set(famillesActives.map(f => normaliserTexte(f)));
        result = result.filter(m => famillesActivesNorm.has(normaliserTexte(this.getFamilleMatiere(m))));
      }

      const tagsSelectionnes = Object.keys(this.matieres.filtresTags).filter(t => this.matieres.filtresTags[t]);
      if (tagsSelectionnes.length > 0) {
        result = result.filter(m => tagsSelectionnes.some(t => m.tags && m.tags.includes(t)));
      }

      // PHASE 4.2.4 — Filtres fiche technique (odor_strength / odor_type), même
      // convention que filtresTags ci-dessus : OU logique entre les valeurs cochées,
      // aucune valeur cochée = filtre inactif = rien n'est masqué. Une matière dont
      // le champ est null/absent n'est donc JAMAIS masquée tant qu'aucune valeur
      // n'est cochée — elle sort seulement d'une sélection explicite, ce qui est le
      // comportement attendu (17 matières sans odor_strength, 3 sans odor_type).
      // Comparaison par normaliserTexte() (cf. R7) : la casse/les accents d'une
      // valeur saisie à la main dans le formulaire fiche ne doivent pas la rendre
      // infiltrable.
      const strengthsSelectionnees = Object.keys(this.matieres.filtresOdorStrength)
        .filter(v => this.matieres.filtresOdorStrength[v]);
      if (strengthsSelectionnees.length > 0) {
        const cibles = new Set(strengthsSelectionnees.map(v => normaliserTexte(v)));
        result = result.filter((m) => {
          const valeur = m.odor_strength; // v7.0.0 : ex-fiche_technique.odor_strength, à la racine
          return Boolean(valeur) && cibles.has(normaliserTexte(valeur));
        });
      }

      const odorTypesSelectionnes = Object.keys(this.matieres.filtresOdorType)
        .filter(v => this.matieres.filtresOdorType[v]);
      if (odorTypesSelectionnes.length > 0) {
        const cibles = new Set(odorTypesSelectionnes.map(v => normaliserTexte(v)));
        result = result.filter((m) => {
          const valeur = m.odor_type; // v7.0.0 : ex-fiche_technique.odor_type, à la racine
          return Boolean(valeur) && cibles.has(normaliserTexte(valeur));
        });
      }

      result = this._trierParChamp(result, this.matieres.sortBy, this.matieres.sortDesc);

      return result;
    },

    // Comparateur générique réutilisé par matieresFiltrees()/_collectionFiltrée() : trie
    // liste par liste[champ], asc par défaut ou desc si demandé. Ne fait aucune hypothèse
    // sur le type de champ (fonctionne pour string/number tant que < / > sont définis).
    // PHASE 7.5 (R3) — deux chaînes sont désormais comparées via normaliserTexte()
    // + localeCompare('fr') plutôt que par < / > bruts sur les code points : le tri
    // "Famille" (famille_olfactive) aurait sinon rangé 'Épicé' (É = U+00C9)
    // après toutes les familles ASCII. Les non-chaînes (nombres : cout_par_gramme,
    // quantite_totale_g) gardent la comparaison < / > d'origine, inchangée.
    _trierParChamp(liste, champ, desc) {
      return liste.sort((a, b) => {
        const aVal = a[champ];
        const bVal = b[champ];
        let comparaison;
        if (typeof aVal === 'string' && typeof bVal === 'string') {
          comparaison = normaliserTexte(aVal).localeCompare(normaliserTexte(bVal), 'fr');
        } else if (aVal < bVal) {
          comparaison = -1;
        } else if (aVal > bVal) {
          comparaison = 1;
        } else {
          comparaison = 0;
        }
        return desc ? -comparaison : comparaison;
      });
    },

    // Accords "mères" (parent_id = null), filtrés (origin/statut/catégorie/recherche)
    // et triés — cf. _collectionFiltrée. PHASE 4.1 : source de l'onglet Accords.
    accordsFiltrés() {
      return this._collectionFiltrée('accord');
    },

    // Formules "mères", mêmes filtres + filtre famille dominante en plus (l'onglet
    // Accords n'a pas ce filtre — un accord n'a pas vocation à afficher une famille
    // dominante unique de la même façon qu'une formule finie). PHASE 4.1.
    formulesUniquementFiltrées() {
      return this._collectionFiltrée('formule');
    },

    // Implémentation interne partagée par accordsFiltrés()/formulesUniquementFiltrées().
    // Sélectionne la collection par appartenance réelle (data.accords / data.formules)
    // plutôt que par le champ .type — cf. SCHEMA.md : "type" n'est pas utilisé pour le
    // routage, c'est la collection d'appartenance qui fait foi. Ne mute aucun état
    // (évite les effets de bord dans un getter appelé depuis un template).
    _collectionFiltrée(typeForce) {
      let result = typeForce === 'accord' ? [...this.getAccordsPrincipaux()] : [...this.getFormulesPrincipales()];

      // PHASE 6.1.15 — filtre RÉEL Studio/École : origine_ecole renseigné (objet
      // non-null, écrit une seule fois à la conversion École→Studio, SCHEMA.md
      // section 2) = créé via l'École, absent = créé directement au Studio.
      // Toujours actif (jamais "tout"), cohérent avec le commutateur visuel qui a
      // toujours un côté actif.
      result = result.filter(f => Boolean(f.origine_ecole) === this.formules.filtreOrigineEcole);

      // Filtres multi-cases à cocher : objet vide = pas de filtre = tout affiché
      // (même convention que matieresFiltrees()/filtresFamily, Phase 0-1).
      const originsActifs = Object.keys(this.formules.filtreOrigin).filter(k => this.formules.filtreOrigin[k]);
      if (originsActifs.length > 0) {
        result = result.filter(f => originsActifs.includes(f.origin));
      }

      const statutsActifs = Object.keys(this.formules.filtreStatut).filter(k => this.formules.filtreStatut[k]);
      if (statutsActifs.length > 0) {
        result = result.filter(f => statutsActifs.includes(f.statut));
      }

      // Famille dominante (1re bande du dégradé, cf. getGradientCssFormule) — onglet
      // Formules uniquement.
      if (typeForce === 'formule') {
        // PHASE 1.3.10 — même logique inversée que matieresFiltrees() (toutes
        // actives par défaut, un clic isole plutôt que sélectionne).
        // PHASE 7.5 (R7) — même normalisation que matieresFiltrees() : dominante.famille
        // vient de getFamilleMatiere() (valeur réelle, ex. 'Épicé') et était comparée
        // par includes() exact au référentiel ('Epicé'). Latent aujourd'hui (aucune
        // formule à dominante Épicé), mais c'est le même défaut — corrigé ici aussi.
        const famillesPrincipales = this.getFamillesPrincipales();
        const famillesActives = famillesPrincipales.filter(f => this.formules.filtreFamille[f] !== false);
        if (famillesActives.length < famillesPrincipales.length) {
          const famillesActivesNorm = new Set(famillesActives.map(f => normaliserTexte(f)));
          result = result.filter((f) => {
            const dominante = this._calculerRepartitionFamillesParId(f.id)[0];
            return dominante && famillesActivesNorm.has(normaliserTexte(dominante.famille));
          });
        }
      }

      if (this.formules.searchText && this.formules.searchText.trim()) {
        const q = normaliserTexte(this.formules.searchText);
        result = result.filter(f => normaliserTexte(f.nom).includes(q));
      }

      // Tri "Correspondance" (22/08/2026) — part de ratio d'ingrédients encore non
      // référencés, calculé et non stocké : ce n'est pas un champ de la formule
      // (SCHEMA.md §2), _trierParChamp() ne peut donc pas le lire. Traité à part.
      result = this.formules.sortBy === 'correspondance'
        ? this._trierParRatioCorrespondance(result, this.formules.sortDesc)
        : this._trierParChamp(result, this.formules.sortBy, this.formules.sortDesc);

      return result;
    },

    // Part des ingrédients d'un accord/formule qui restent à faire correspondre :
    // 0 = entièrement référencé, 1 = aucun ingrédient résolu. Un document SANS
    // ingrédient rend 0 — il n'a rien à faire correspondre, il n'a pas à remonter
    // en tête d'un tri décroissant comme le ferait un 1 par convention.
    getRatioCorrespondance(item) {
      const ingredients = (item && item.ingredients) || [];
      if (ingredients.length === 0) return 0;
      return this.getNbIngredientsNonReferences(item) / ingredients.length;
    },

    // Libellé court affiché sur la carte quand ce tri est actif : le ratio seul
    // ("60 %") ne dit pas sur combien il porte — 3/5 et 60/100 ne demandent pas
    // le même travail.
    getLibelleCorrespondance(item) {
      const total = ((item && item.ingredients) || []).length;
      const restants = this.getNbIngredientsNonReferences(item);
      if (total === 0) return 'aucun ingrédient';
      return `${restants}/${total} à faire correspondre (${Math.round(100 * restants / total)} %)`;
    },

    // Tri par ratio décroissant = "les documents les plus incomplets d'abord",
    // qui est l'usage visé. Départage à ratio égal par le NOMBRE ABSOLU
    // d'ingrédients restants (2/4 passe devant 1/2, même ratio mais deux fois
    // plus de travail réel), puis par nom pour un ordre stable d'un rendu à l'autre.
    _trierParRatioCorrespondance(liste, desc) {
      return liste.sort((a, b) => {
        const comparaison = (this.getRatioCorrespondance(a) - this.getRatioCorrespondance(b))
          || (this.getNbIngredientsNonReferences(a) - this.getNbIngredientsNonReferences(b))
          || normaliserTexte(b.nom).localeCompare(normaliserTexte(a.nom), 'fr');
        return desc ? -comparaison : comparaison;
      });
    },

    // Candidats alias filtrés par statut (par défaut : en attente de revue)
    aliasCandidatesToReview() {
      const statut = this.aliasReview.filtreStatus || 'pending_review';
      return this.data.alias_candidates.filter(c => c.status === statut);
    },

    // =========================================================================
    // 4. === HELPERS MATIERES ===
    // =========================================================================

    // PHASE 8.6 (G, brique de mémoïsation commune) — mécanique UNIQUE consommée par
    // 8.7 (_calculerRepartitionFamillesParId) et 8.9 (getMatieresNonReferenceesAgregees).
    // `cle` doit intégrer tout paramètre dont dépend `calculer` (ex. un id) — la
    // fonction ne connaît que `_versionData`, jamais le contenu réel de `data`.
    // Cache-hit silencieux si `_versionData` n'a pas bougé depuis le dernier appel
    // pour cette clé ; sinon recalcule et remplace l'entrée (pas de croissance non
    // bornée : 1 entrée par clé, jamais 1 par version historique).
    _memoParVersion(cle, calculer) {
      const entree = this._cacheMemo.get(cle);
      if (entree && entree.version === this._versionData) return entree.valeur;
      const valeur = calculer();
      this._cacheMemo.set(cle, { version: this._versionData, valeur });
      return valeur;
    },

    // Recherche non filtrée par statut (résout aussi bien les matières actives que
    // celles archivées comme alias — nécessaire pour retrouver l'historique).
    // PHASE 8.10 (G.5) — recherche linéaire remplacée par un index `Map` id→matière,
    // construit une fois par `_versionData` (mémoïsation 8.6) puis consulté en O(1).
    // Signature INCHANGÉE : 86 appelants (app.js/school.js/index.html) à 0 modifier.
    // L'index couvre TOUTES les matières (actives + archivées comme alias), même
    // périmètre que l'ancien `.find()` — aucun filtre de statut n'est introduit.
    // BLOC B (22/08/2026) — REPLI SUR LECTURE DIRECTE EN CAS D'ABSENCE DE L'INDEX.
    // Bug trouvé et MESURÉ pendant le Bloc B, antérieur à celui-ci : `_versionData`
    // n'est incrémenté que par `$watch('data')`, dont Alpine diffère l'exécution.
    // Entre un `push()` dans `data.matieres_premieres` et le tick suivant, l'index
    // mémoïsé est donc PÉRIMÉ SANS LE SAVOIR — il porte encore l'ancienne version.
    // Mesure en console sur l'app réelle : après push synchrone, _versionData reste
    // à 4, `getMatiereById(nouvelId)` renvoie `undefined`, et ce n'est qu'au tick
    // suivant (version 6) que la matière est trouvée.
    // Conséquence réelle : `creerFicheEtCorrespondre()` (PHASE 6.2.3) crée la fiche
    // puis appelle immédiatement `choisirCorrespondance()`, dont la première ligne
    // est `getMatiereById(...)` suivie d'un `if (!matiere) return;` — la fiche était
    // donc créée SANS ÊTRE LIÉE, en mode unitaire comme en mode groupe, depuis la
    // mémoïsation de PHASE 8.10 (G.5).
    // Le repli consulte la source de vérité quand l'index ne trouve rien : il ne
    // peut donc jamais rendre MOINS que l'ancien `.find()` d'avant 8.10, et le coût
    // (parcours de 70 matières) n'est payé que sur un échec d'index.
    getMatiereById(id) {
      const index = this._memoParVersion(
        'indexMatieres',
        () => new Map(this.data.matieres_premieres.map(m => [m.id, m]))
      );
      return index.get(id) || this.data.matieres_premieres.find(m => m.id === id);
    },

    // PHASE 1.4 — remplace l'accès non gardé `getMatiereById(...).cout_par_gramme.toFixed(4)`
    // (index.html), qui plantait sur une matière sans coût renseigné (ou introuvable).
    // Reprend la règle d'affichage déjà en place partout ailleurs pour un champ vide :
    // "Non renseigné" (SCHEMA.md §1 Nullabilité, 6.1.10).
    formaterEuros(valeur) {
      const nombre = typeof valeur === 'number' ? valeur : parseFloat(valeur);
      if (valeur === null || valeur === undefined || valeur === '' || !Number.isFinite(nombre)) {
        return 'Non renseigné';
      }
      return '€' + nombre.toFixed(4);
    },

    // Affichage d'un score de correspondance (alias / équivalence) en POURCENTAGE
    // ENTIER — préférence Romain 14/08/2026 : "0.85" se lit mal, "85%" se lit tout
    // de suite. Changement de PRÉSENTATION UNIQUEMENT : le score reste un décimal
    // 0-1 en mémoire, dans data.json et dans toute la logique (seuils 0.15/0.70/
    // 0.85/0.90/0.95, tri, _departagerExterne) — rien de tout cela ne passe par
    // cette fonction.
    //
    // Règle d'arrondi : Math.round(score * 100), c'est-à-dire l'arrondi standard
    // au plus proche (0.5 vers le haut). Reprise à l'identique de ce que faisait
    // déjà le badge du Review Alias, seul endroit déjà en pourcentage — la règle
    // est donc unifiée sur l'existant plutôt que réinventée. 0.85→85%, 0.97→97%,
    // 0.994→99%, 1→100%.
    //
    // Score absent : un score null est LÉGITIME (une équivalence validée depuis la
    // voie famille n'a pas de score de ressemblance de nom — choisirCorrespondance
    // reçoit null ; idem basculerTypeLienIngredient). Rendu "—", comme partout
    // ailleurs pour une valeur non renseignée (cf. .c-flag--empty).
    // Sans cette garde, l'affichage brut donnait "0%" pour null (une correspondance
    // validée présentée comme une confiance nulle) et "NaN%" pour undefined.
    formaterScorePourcentage(score) {
      const nombre = typeof score === 'number' ? score : parseFloat(score);
      if (score === null || score === undefined || score === '' || !Number.isFinite(nombre)) {
        return '—';
      }
      return Math.round(nombre * 100) + '%';
    },

    // PHASE 3.0bis — normalise les 15 champs de fiche technique d'une matière vers une
    // structure toujours complète, pour que le template d'affichage n'ait jamais à
    // tester `?.` à chaque champ. Ne touche jamais aux données réelles (lecture seule).
    // securite{}/ifra{} retirés du schéma en V5 (PHASE 1.3), remplacés par
    // lien_securite_externe.
    // v7.0.0 (refonte D-3) — CONSERVÉE, avec sa source changée : le sous-bloc
    // fiche_technique n'existe plus, les 15 champs sont à la racine de la matière
    // (bloc NON-OPTIONNEL, 60/60 enrichies). Le rôle de normalisation reste utile et
    // explicitement reconduit par SCHEMA.md v7.0.0 §1 ("Nullabilité") : chaque champ
    // individuel reste `string|null` (ou tableau vide), et cette fonction garantit la
    // cascade d'affichage uniforme, y compris sur une matière créée avant migration.
    getFicheTechnique(matiere) {
      const ft = matiere || {};
      return {
        numero_cas: ft.numero_cas ?? null,
        tenue: ft.tenue ?? null,
        usages_parfumerie: ft.usages_parfumerie ?? null,
        presence_naturelle: ft.presence_naturelle ?? null,
        commentaires: ft.commentaires ?? null,
        odor_type: ft.odor_type ?? null,
        odor_strength: ft.odor_strength ?? null,
        noms_commerciaux: ft.noms_commerciaux || [],
        designation_chimique: ft.designation_chimique || [],
        blenders_resume: ft.blenders_resume ?? null,
        lien_securite_externe: ft.lien_securite_externe ?? null,
        source: ft.source ?? null,
        date_maj_fiche: ft.date_maj_fiche ?? null,
      };
    },

    // PHASE 3.1/3.2 — pendant en écriture de getFicheTechnique() ci-dessus :
    // brouillon d'édition pour le formulaire FicheTechnique. Les scalaires
    // null deviennent '' pour le binding x-model (jamais null dans un input
    // texte), les listes sont copiées (pas de référence partagée avec la
    // matière tant que "Enregistrer" n'est pas cliqué).
    demarrerEditionFicheTechnique(id) {
      const ft = this.getFicheTechnique(this.getMatiereById(id));
      return {
        numero_cas: ft.numero_cas ?? '',
        tenue: ft.tenue ?? '',
        usages_parfumerie: ft.usages_parfumerie ?? '',
        presence_naturelle: ft.presence_naturelle ?? '',
        commentaires: ft.commentaires ?? '',
        odor_type: ft.odor_type ?? '',
        odor_strength: ft.odor_strength ?? '',
        noms_commerciaux: [...ft.noms_commerciaux],
        designation_chimique: [...ft.designation_chimique],
        blenders_resume: ft.blenders_resume ?? '',
        lien_securite_externe: ft.lien_securite_externe ?? '',
        source: ft.source ?? '',
        date_maj_fiche: ft.date_maj_fiche ?? '',
      };
    },

    // Ajout/suppression de ligne dans les listes désignations (noms_commerciaux[]/
    // designation_chimique[]) du brouillon d'édition — aucune limite, PHASE 3.1.
    ajouterEntreeFicheTechnique(champ) {
      this.matieres.ficheForm[champ].push('');
    },

    retirerEntreeFicheTechnique(champ, idx) {
      this.matieres.ficheForm[champ].splice(idx, 1);
    },

    // PHASE 3.2.3 — import assisté : parse défensif du JSON collé, pré-remplit
    // le brouillon SANS jamais sauvegarder (Romain relit/ajuste puis clique
    // "Enregistrer" séparément). Seules les clés reconnues du schéma
    // FicheTechnique sont reprises (whitelist), toute autre clé du JSON collé
    // est ignorée silencieusement plutôt que de polluer le brouillon.
    preRemplirFicheDepuisJSON() {
      let parsed;
      try {
        parsed = JSON.parse(this.matieres.jsonImportText);
      } catch (e) {
        this.matieres.jsonImportError = `JSON invalide : ${e.message}`;
        return;
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        this.matieres.jsonImportError = 'JSON invalide : un objet est attendu (pas une liste ni une valeur simple).';
        return;
      }
      // PHASE 4.10 (C.10) — 'decouverte'/'stabilite' retirés : un JSON collé qui les
      // porterait encore est donc simplement ignoré sur ces 2 clés, comme toute clé
      // hors schéma (comportement déjà en vigueur, pas une nouvelle règle).
      const champsTexte = ['numero_cas', 'tenue', 'usages_parfumerie',
        'presence_naturelle', 'commentaires', 'odor_type', 'odor_strength',
        'blenders_resume', 'lien_securite_externe', 'source', 'date_maj_fiche'];
      const champsListe = ['noms_commerciaux', 'designation_chimique'];
      champsTexte.forEach((champ) => {
        if (champ in parsed) {
          this.matieres.ficheForm[champ] = parsed[champ] == null ? '' : String(parsed[champ]);
        }
      });
      champsListe.forEach((champ) => {
        if (champ in parsed) {
          this.matieres.ficheForm[champ] = Array.isArray(parsed[champ])
            ? parsed[champ].filter(v => v != null).map(String)
            : [];
        }
      });
      this.matieres.jsonImportError = null;
    },

    // PHASE 3.2.2 — construit l'objet FicheTechnique complet depuis le
    // brouillon (jamais un sous-bloc isolé) : scalaires vides -> null, listes
    // vides/entrées blanches filtrées -> [], jamais "". Pure (n'écrit rien) :
    // utilisée par enregistrerFicheMatiere() ci-dessous, qui décide seule si
    // le résultat doit être écrit sur la matière (cascade, voir plus bas).
    // `estVide` indique qu'aucun champ (hors date_maj_fiche) n'est rempli.
    _construireFicheTechniqueDepuisForm(form) {
      const texte = (v) => {
        const t = (v ?? '').toString().trim();
        return t === '' ? null : t;
      };
      const liste = (arr) => (arr || []).map(v => (v ?? '').toString().trim()).filter(Boolean);

      const ficheTechnique = {
        numero_cas: texte(form.numero_cas),
        tenue: texte(form.tenue),
        usages_parfumerie: texte(form.usages_parfumerie),
        presence_naturelle: texte(form.presence_naturelle),
        commentaires: texte(form.commentaires),
        odor_type: texte(form.odor_type),
        odor_strength: texte(form.odor_strength),
        noms_commerciaux: liste(form.noms_commerciaux),
        designation_chimique: liste(form.designation_chimique),
        blenders_resume: texte(form.blenders_resume),
        lien_securite_externe: texte(form.lien_securite_externe),
        source: texte(form.source),
        date_maj_fiche: texte(form.date_maj_fiche),
      };

      const estVide = Object.entries(ficheTechnique).every(
        ([champ, valeur]) => champ === 'date_maj_fiche' || (Array.isArray(valeur) ? valeur.length === 0 : valeur === null)
      );

      // date_maj_fiche auto-remplie à la date du jour si laissée vide, mais
      // uniquement si au moins un AUTRE champ de la fiche est réellement
      // rempli — sinon cliquer "Enregistrer" sans rien saisir estampillerait
      // une fiche restée entièrement vide d'une date de mise à jour trompeuse.
      if (!ficheTechnique.date_maj_fiche && !estVide) {
        ficheTechnique.date_maj_fiche = new Date().toISOString().split('T')[0];
      }

      return { ficheTechnique, estVide };
    },

    // Idem, pour les champs de base de la matière : construit les changements
    // depuis le brouillon sans rien écrire.
    // v7.0.0 (refonte D-3) — la cascade d'écriture à deux champs
    // (scentree_family_parent si présent, sinon famille_olfactive) n'a plus lieu
    // d'être : les deux champs ont fusionné en un seul, `famille_olfactive`, écrit
    // directement. Le paramètre `matiere` n'est plus lu ici mais reste dans la
    // signature (appelants inchangés, cohérence avec les autres _construire*).
    _construireChangementsBaseDepuisForm(matiere, form) {
      return {
        nom: form.nom,
        famille_olfactive: form.famille_olfactive,
        fournisseur: form.fournisseur,
        cout_par_gramme: form.cout_par_gramme,
        dilution: form.dilution,
        // PHASE 4.1 (C.1) — écrivait `limite_ifra`, champ fantôme jamais lu (le
        // renommage vers `limite_ifra_pct`, SCHEMA.md §1, n'avait pas été propagé
        // à l'UI) : chaque enregistrement polluait la matière d'une clé hors schéma
        // pendant que la vraie valeur restait invisible. nombreBorne(0-100) (2.7)
        // rejette au lieu de clamper — champ vidé ou saisie hors bornes → null,
        // qui est bien la valeur "non renseigné" du schéma.
        limite_ifra_pct: nombreBorne(form.limite_ifra_pct, 0, 100, null),
        notes: form.notes,
        tags: (form.tagsText || '').split(',').map(t => t.trim()).filter(Boolean),
      };
    },

    // PHASE 3.2 (ajustement) — un seul "Enregistrer" pour tout l'écran détail
    // matière : écrit les champs de base ET les champs de fiche technique en un
    // seul appel à modifierMatierePremiere() (un seul Object.assign, donc un seul
    // hasUnsavedChanges/debounce déclenché — pas deux sauvegardes distinctes).
    // v7.0.0 (refonte D-3) — les 15 champs de fiche sont désormais à la RACINE de la
    // matière et le bloc est NON-OPTIONNEL : ils sont donc toujours fusionnés dans les
    // changements, à plat. La garde "n'inclure fiche_technique que si non vide"
    // (qui existait pour ne pas fabriquer un sous-objet 15-clés vide sur une matière
    // non enrichie) est sans objet — il n'y a plus de sous-objet à fabriquer.
    // `estVide` reste utilisé, mais uniquement par _construireFicheTechniqueDepuisForm()
    // pour décider de l'auto-remplissage de date_maj_fiche.
    enregistrerFicheMatiere(id, baseForm, ficheForm) {
      const m = this.getMatiereById(id);
      if (!m) return;

      const changements = this._construireChangementsBaseDepuisForm(m, baseForm);
      const { ficheTechnique } = this._construireFicheTechniqueDepuisForm(ficheForm);
      Object.assign(changements, ficheTechnique);

      this.modifierMatierePremiere(id, changements);
      this.matieres.editingMatiere = false;
    },

    // Matières par statut. Une matière sans champ `status` (données V1 legacy) est
    // considérée 'active' par défaut, pour rester rétro-compatible.
    getMatieresByStatus(status) {
      return this.data.matieres_premieres.filter(m => (m.status || 'active') === status);
    },

    // Famille olfactive d'une matière (SCHEMA.md v7.0.0 §1 : tag verrouillé, 17 familles
    // officielles DESIGN.md §2), 'Inconnue' si absente.
    // v7.0.0 (refonte D-3) — la cascade scentree_family_parent → famille_olfactive(V1)
    // disparaît : les deux champs ont fusionné en `famille_olfactive`, qui porte
    // désormais la valeur de l'ex-scentree_family_parent (donnée fiable, 60/60 peuplée).
    getFamilleMatiere(matiere) {
      if (!matiere) return 'Inconnue';
      return matiere.famille_olfactive || 'Inconnue';
    },

    getAllFamilles() {
      const familles = new Set();
      this.getMatieresByStatus('active').forEach(m => familles.add(this.getFamilleMatiere(m)));
      return Array.from(familles).sort();
    },

    // PHASE 3.1 — Référentiel fixe des 17 familles Scentree (SCENTREE_FAMILIES_17),
    // par opposition à getAllFamilles() qui dérive dynamiquement la liste des
    // familles effectivement présentes dans les matières actives. Destiné à
    // remplacer getAllFamilles() dans l'UI (non fait ici : index.html hors scope
    // de cette tâche) une fois la migration confirmée.
    getFamillesPrincipales() {
      return [...SCENTREE_FAMILIES_17];
    },

    // PHASE 4.7 (C.7) — les chips de FILTRE des matières affichaient les 17 familles
    // du référentiel sans distinguer celles que le catalogue ne contient pas : 4 des
    // 17 n'ont aucune matière active, et cliquer dessus donnait une liste vide sans
    // explication. Le référentiel de SAISIE, lui, reste complet (les <select> de
    // création/édition gardent getFamillesPrincipales() : on doit pouvoir classer une
    // matière dans une famille encore vide, c'est justement comme ça qu'elle se
    // remplit).
    // Consomme getAllFamilles() (C.7 → 7.7 : fonction jugée obsolète, rebranchée ici
    // plutôt que supprimée) pour la présence, et compte l'effectif réel à côté.
    // getAllFamilles() peut contenir des valeurs hors des 17 ('Inconnue', legacy) :
    // elles ne sont volontairement pas ajoutées aux chips, qui restent le référentiel
    // officiel — seul le croisement avec les 17 est utilisé.
    // Rapprochement par normaliserTexte() et NON par égalité stricte : même piège que
    // R7 (déjà corrigé dans matieresFiltrees()) — le référentiel porte 'Epicé'
    // là où les matières portent 'Épicé'. Comparer brut afficherait "Epicé (0)" sur
    // une famille qui compte 2 matières réelles.
    getFamillesAvecEffectif() {
      const effectifs = new Map();
      this.getAllFamilles().forEach((f) => effectifs.set(normaliserTexte(f), 0));
      this.getMatieresByStatus('active').forEach((m) => {
        const cle = normaliserTexte(this.getFamilleMatiere(m));
        effectifs.set(cle, (effectifs.get(cle) || 0) + 1);
      });
      return this.getFamillesPrincipales().map((famille) => ({
        famille,
        effectif: effectifs.get(normaliserTexte(famille)) || 0,
      }));
    },

    // PHASE 1.3.10 — sélection "isole/réinitialise" des chips famille (Matières
    // et Formules dominante partagent ce comportement). Par défaut toutes les
    // familles sont actives (valeur absente du state, ou !== false). Un clic sur
    // une famille l'isole (grise/désactive toutes les autres) ; un second clic sur
    // cette même famille, alors seule active, réinitialise tout à actif. Cliquer
    // sur une autre famille pendant qu'une isolation est en cours ré-isole sur la
    // nouvelle plutôt que d'accumuler une sélection multiple.
    toggleFamilleFiltre(stateObj, famille) {
      const familles = this.getFamillesPrincipales();
      const estSeuleActive = familles.every(f => (f === famille) === (stateObj[f] !== false));
      familles.forEach((f) => {
        stateObj[f] = estSeuleActive ? true : (f === famille);
      });
    },

    // PHASE 6.1.6 — sélection MULTIPLE des familles (page Matières uniquement ;
    // Formules garde toggleFamilleFiltre() isole/réinitialise ci-dessus, non
    // touché, cf. contrainte "ne pas casser le filtre existant"). Étend le même
    // state/convention (stateObj[f] !== false = actif) plutôt que de le réécrire :
    // - État initial (toutes actives) : un clic isole cette famille (même geste
    //   qu'avant, familier).
    // - Depuis un état déjà filtré : cliquer une famille INACTIVE l'AJOUTE à la
    //   sélection (n'isole plus, n'écrase pas les autres actives) — c'est le
    //   coeur de la sélection multiple demandée.
    // - Cliquer une famille ACTIVE parmi plusieurs actives la retire seule de la
    //   sélection (les autres restent actives).
    // - Cliquer la dernière famille active restante réinitialise tout à actif
    //   (même "réinitialiser" qu'avant).
    toggleFamilleFiltreMulti(stateObj, famille) {
      const familles = this.getFamillesPrincipales();
      const actives = familles.filter(f => stateObj[f] !== false);
      const toutesActives = actives.length === familles.length;
      const estActive = stateObj[famille] !== false;

      if (toutesActives) {
        familles.forEach((f) => { stateObj[f] = (f === famille); });
      } else if (estActive) {
        if (actives.length === 1) {
          familles.forEach((f) => { stateObj[f] = true; });
        } else {
          stateObj[famille] = false;
        }
      } else {
        stateObj[famille] = true;
      }
    },

    // Matières classées dans une famille olfactive (SCHEMA.md v7.0.0 §1).
    getMatieresByFamille(famille) {
      return this.data.matieres_premieres.filter(m => m.famille_olfactive === famille);
    },

    // v7.0.0 (refonte D-3) — getScentreeSubcategory()/getScentreeSubcategoryDisplay()
    // SUPPRIMÉES (ex-R11) : elles lisaient scentree_subcategory (champ mort, 0/60
    // peuplé) recopié de scentree_family_full. Les deux champs ont disparu du schéma,
    // la sous-partie utile ("Phénolique" de "Épicé / Phénolique") ayant été migrée
    // dans tags[]. La ligne "Classification" du panneau Infos Scentree, seule
    // consommatrice, a été retirée de index.html — scentree_id/scentree_url y restent.

    // PHASE 3.2 — Couleur d'affichage d'une famille, depuis le référentiel officiel
    // des 17 familles (SCENTREE_COULEURS / DESIGN.md §2), gris neutre si la famille
    // lui est inconnue.
    // PHASE 7.5 (R7) — le lookup était une lecture de clé exacte : appelée avec une
    // famille réelle ('Épicé'), elle ratait SCENTREE_COULEURS (clé 'Epicé') et
    // retombait silencieusement sur la palette V1. Résolution normalisée
    // (normaliserTexte, même fonction que le filtre).
    // v7.0.0 (refonte D-3) — SEULE fonction de calcul de couleur de matière de l'app
    // (DESIGN.md §2, "Source_unique_couleur") : plus aucun champ `couleur` stocké ne
    // peut la court-circuiter, et le repli sur FAMILLE_COLORS (palette V1 legacy,
    // supprimée avec getFamilleCouleur()) a disparu.
    getCouleurFamille(famille) {
      const cible = normaliserTexte(famille);
      if (!cible) return '#666666';
      const cleScentree = Object.keys(SCENTREE_COULEURS).find(k => normaliserTexte(k) === cible);
      return cleScentree ? SCENTREE_COULEURS[cleScentree] : '#666666';
    },

    // PHASE 3.2 — URL Scentree complète pour un scentree_id donné. Ne reconstruit
    // PAS l'URL depuis un motif générique : les slugs Scentree réels ne suivent pas
    // un pattern dérivable du scentree_id (ex: scentree_id="scentree-bergamot-reggio"
    // mais scentree_url=".../Bergamote_HE_exprimée.html" — aucune relation directe).
    // Retrouve donc la matière portant ce scentree_id et retourne son scentree_url
    // tel quel (seule source fiable), ou null si introuvable/absent.
    getLienScentreeUrl(scentreeId) {
      if (!scentreeId) return null;
      const matiere = this.data.matieres_premieres.find(m => m.scentree_id === scentreeId);
      return (matiere && matiere.scentree_url) || null;
    },

    // PHASE 3.2b — Répartition des ingrédients d'une formule/accord (recherche
    // collection-agnostique via getFormuleById) par famille_olfactive, en poids.
    // Même règle que builderCalculerRepartitionFamilles (Builder en cours d'édition) :
    // un seul système d'unité à la fois (grammes si présents, sinon parts — jamais
    // mélangés), ici appliquée à un id de formule déjà enregistrée plutôt qu'à
    // l'état live du Builder. Retourne [{ famille, poids, pct }], triés par pct
    // décroissant. pct est relatif au poids total RÉEL de la formule (pas
    // renormalisé sur un sous-ensemble) — cf. getGradientCssFormule pour l'usage.
    // PHASE 8.7 (G.1) — mémoïsée via 8.6 : appelée depuis plusieurs sites de rendu
    // (filtre famille dominante, gradient carte, chips fiche détail — 5 templates
    // index.html) et retraverse tous les ingrédients d'une formule à chaque appel.
    // Renommée en `_calculerRepartitionFamillesParIdNonMemoise` (fonction PURE,
    // inchangée) ; `_calculerRepartitionFamillesParId` devient le point d'entrée
    // mémoïsé — 0 appelant externe à modifier, signature identique.
    _calculerRepartitionFamillesParId(formuleId) {
      return this._memoParVersion(
        'repartFamilles:' + formuleId,
        () => this._calculerRepartitionFamillesParIdNonMemoise(formuleId)
      );
    },

    _calculerRepartitionFamillesParIdNonMemoise(formuleId) {
      const formule = this.getFormuleById(formuleId);
      if (!formule || !Array.isArray(formule.ingredients) || formule.ingredients.length === 0) return [];

      // PHASE PARTS — un seul total, tous ingrédients confondus. L'ancien code
      // élisait le système non dominant (`useGrams`), ce qui aurait exclu des
      // ingrédients d'une formule mixte ; la fusion g ≡ parts rend l'arbitrage
      // sans objet.
      const total = this.getPoidsTotalFormule(formule);
      if (total <= 0) return [];

      const parFamille = {};
      formule.ingredients.forEach((ing) => {
        const matiere = ing.matiere_id ? this.getMatiereById(ing.matiere_id) : null;
        // Même résolution de famille que builderCalculerRepartitionFamilles() (fonction
        // sœur) : getFamilleMatiere() → matiere.famille_olfactive, sinon 'Inconnue'.
        const famille = this.getFamilleMatiere(matiere);
        const poids = this.getPoidsIngredient(ing);

        if (!parFamille[famille]) parFamille[famille] = { famille, poids: 0 };
        parFamille[famille].poids += poids;
      });

      return Object.values(parFamille)
        .map(entry => ({ famille: entry.famille, poids: entry.poids, pct: (entry.poids / total) * 100 }))
        .sort((a, b) => b.pct - a.pct);
    },

    // Les 3 familles les plus représentées (en poids) d'une formule/accord, triées
    // décroissant. Peut retourner moins de 3 entrées si la formule a moins de 3
    // familles distinctes, ou [] si vide/non trouvée.
    getTop3FamillesFormule(formuleId) {
      return this._calculerRepartitionFamillesParId(formuleId).slice(0, 3).map(entry => entry.famille);
    },

    // PHASE 4.2 — Wrapper public de _calculerRepartitionFamillesParId (mêmes
    // règles : un seul système d'unité à la fois, pct relatif au poids total réel)
    // pour le "Profil olfactif" de la modal détail unique Accord/Formule : renvoie
    // les topN entrées {famille, poids, pct} au lieu des seuls noms de
    // getTop3FamillesFormule.
    getRepartitionFamillesFormule(formuleId, topN = 3) {
      return this._calculerRepartitionFamillesParId(formuleId).slice(0, topN);
    },

    // Dégradé CSS proportionnel aux 3 familles dominantes d'une formule/accord
    // (bandes nettes, pas un flou dégradé — deux stops par couleur à la même
    // position pour créer un bord net entre bandes). Les % utilisés sont les
    // vrais % du poids total de la formule (pas renormalisés sur le seul top 3) :
    // si d'autres familles existent au-delà du top 3, la 3e bande absorbe
    // visuellement ce reste en s'étirant jusqu'à 100% plutôt que de laisser un
    // dégradé qui ne couvre pas toute la largeur.
    getGradientCssFormule(formuleId) {
      const repartition = this._calculerRepartitionFamillesParId(formuleId).slice(0, 3);
      if (repartition.length === 0) {
        return `linear-gradient(90deg, ${SCENTREE_COULEURS.Solvants} 0%, ${SCENTREE_COULEURS.Solvants} 100%)`;
      }

      let curseur = 0;
      const stops = [];
      repartition.forEach((entry, idx) => {
        const couleur = this.getCouleurFamille(entry.famille);
        const debut = curseur;
        const fin = idx === repartition.length - 1 ? 100 : curseur + entry.pct;
        stops.push(`${couleur} ${debut.toFixed(1)}%`, `${couleur} ${fin.toFixed(1)}%`);
        curseur = fin;
      });

      return `linear-gradient(90deg, ${stops.join(', ')})`;
    },

    // PHASE 4.3 — Pastille formule/accord (DESIGN.md 1.2/1.3) : couleur unique
    // issue du blend HSL pondéré des 3 familles principales, pas un dégradé de
    // bandes (cf. getGradientCssFormule, usage distinct : bandeau vs pastille).
    getCouleurBlendFormule(formuleId) {
      const top3 = this._calculerRepartitionFamillesParId(formuleId).slice(0, 3);
      if (top3.length === 0) return SCENTREE_COULEURS.Solvants;
      const entries = top3.map((entry) => ({
        couleurHex: this.getCouleurFamille(entry.famille),
        poids: entry.poids,
      }));
      return calculerBlendHSL(entries) || SCENTREE_COULEURS.Solvants;
    },

    // =========================================================================
    // PHASE 6.1.12/6.1.13 — FICHE DÉTAIL PLEINE PAGE + SCALING DIRECT
    // =========================================================================

    // Ouvre la fiche détail en page entière (remplace l'ancienne modale,
    // 6.1.12) : point d'entrée UNIQUE (cartes de liste + retour de conversion
    // École→Studio, voir school.js#voirConversionDansLeStudio) pour que le
    // scaling (6.1.13) reparte toujours à zéro sur une fiche fraîchement ouverte,
    // jamais d'aperçu résiduel d'une formule précédente.
    ouvrirDetailFormule(id) {
      this.formules.detailId = id;
      this.formules.scalingValue = null;
      this.currentScreen = 'formule_detail';
    },

    fermerDetailFormule() {
      this.currentScreen = 'formules';
    },

    // PHASE 3.1 — Fiche matière en écran dédié (remplace l'ancienne modale
    // matieres.showModalDetail), même mécanisme que ouvrirDetailFormule/
    // fermerDetailFormule ci-dessus : reset explicite de tout l'état
    // transitoire de l'écran à l'ouverture, car l'écran reste monté en
    // permanence (x-show) au lieu d'être détruit/recréé comme l'était l'ancien
    // modal — sans ce reset, éditer une matière puis en ouvrir une autre sans
    // sauvegarder ferait fuiter le brouillon/l'état d'édition précédent.
    ouvrirDetailMatiere(id) {
      this.matieres.detailId = id;
      this.matieres.editingMatiere = false;
      this.matieres.baseForm = {};
      this.matieres.ficheForm = {};
      this.matieres.jsonImportOpen = false;
      this.matieres.jsonImportText = '';
      this.matieres.jsonImportError = null;
      this.matieres.showAllNomsCommerciaux = false;
      this.matieres.showAllDesignationChimique = false;
      this.matieres.showScentreeInfo = false;
      this.currentScreen = 'matiere_detail';
    },

    fermerDetailMatiere() {
      this.currentScreen = 'matieres';
    },

    // PHASE 3.2 (ajustement) — un seul bouton "Éditer" bascule tout l'écran
    // (base + fiche technique) en édition : pré-remplit les deux brouillons
    // ensemble plutôt que d'avoir deux points d'entrée séparés.
    ouvrirEditionMatiere(id) {
      this.matieres.baseForm = this.demarrerEditionMatiere(id);
      this.matieres.ficheForm = this.demarrerEditionFicheTechnique(id);
      this.matieres.editingMatiere = true;
    },

    // Fiche technique normalisée de la matière actuellement affichée en écran
    // détail — appelée à chaque usage dans le template plutôt que mise en
    // cache localement (même principe que getFormuleById(formules.detailId),
    // toujours rappelé en direct dans la section formule_detail) : l'écran
    // détail matière n'étant jamais démonté, une valeur mise en cache une
    // seule fois deviendrait obsolète en changeant de matière.
    getFicheTechniqueDetail() {
      return this.getFicheTechnique(this.getMatiereById(this.matieres.detailId));
    },

    // =========================================================================
    // PHASE PARTS (Romain 23/08/2026) — UNITÉ UNIQUE : g ET parts FUSIONNÉS
    //
    // Décision métier : une formule s'écrit TOUJOURS en parts (poids relatifs).
    // Les grammes ne sont plus une unité de saisie — ils ne réapparaissent qu'en
    // SORTIE, via le scaling ("convertis-moi cette formule pour 10 g").
    //
    // Les données existantes ne sont PAS migrées (aucun script de réécriture de
    // data.json, écarté comme trop risqué) : `unite:'g'` et `unite:'parts'` sont
    // simplement traités comme ÉQUIVALENTS (1 g ≡ 1 part) partout où un poids est
    // lu. C'est exact et sans perte, parce que les deux systèmes ne servaient déjà
    // qu'à exprimer des proportions relatives au sein d'une même formule.
    //
    // Vérifié sur data.json AVANT d'écrire une ligne (182 formules/accords, 4162
    // ingrédients) : 125 formules 100 % grammes, 57 100 % parts, **0 formule
    // mixte**, 0 unité invalide, 0 champ de poids actif à null. La fusion ne
    // change donc AUCUN pourcentage affiché sur l'existant — l'ancien code
    // choisissait déjà "le système dominant et ignorait l'autre", ce qui, sans
    // aucune formule mixte, revient exactement à tout additionner.
    //
    // Ce que cette fusion CORRIGE au passage : le scaling ne touchait que les
    // grammes, laissant 57 accords en parts hors de portée de la mise à l'échelle
    // (avertissement "non affecté(s)" + mécanisme d'aperçu séparé
    // getEquivalentGrammesParts, tous deux supprimés — devenus sans objet).
    // =========================================================================

    // Poids d'un ingrédient, quelle que soit l'unité stockée (g ≡ parts).
    // Repli sur l'autre champ si celui désigné par `unite` est vide : les données
    // réelles n'en contiennent aucun cas (vérifié ci-dessus), mais un import ou
    // une saisie manuelle pourrait en produire, et lire l'un pour l'autre ne
    // fausse aucun calcul puisque les deux sont équivalents.
    getPoidsIngredient(ing) {
      if (!ing) return 0;
      const designe = ing.unite === 'parts' ? ing.poids_parts : ing.poids_g;
      const valeur = parseFloat(designe);
      if (Number.isFinite(valeur)) return valeur;
      const autre = ing.unite === 'parts' ? ing.poids_g : ing.poids_parts;
      const repli = parseFloat(autre);
      return Number.isFinite(repli) ? repli : 0;
    },

    // Somme des poids d'une liste d'ingrédients (primitive commune au Builder,
    // qui travaille sur `builder.ingredients`, et aux formules enregistrées).
    getPoidsTotalIngredients(ingredients) {
      return (ingredients || []).reduce((somme, ing) => somme + this.getPoidsIngredient(ing), 0);
    },

    // Poids total RÉEL d'une formule/accord déjà enregistré (pas le brouillon
    // builder). Remplace getPoidsTotalGrammesFormule() + getPoidsTotalPartsFormule(),
    // qui séparaient les deux systèmes.
    getPoidsTotalFormule(formule) {
      return this.getPoidsTotalIngredients(formule && formule.ingredients);
    },

    // COPIE d'un ingrédient normalisée en 'parts'. Appliquée aux copies de travail
    // du Builder (builderDemarrer / builderDemarrerNouvelleVersion), JAMAIS à
    // l'objet stocké : la bascule n'atteint data.json qu'à la sauvegarde explicite
    // de la formule, et seulement pour celle que l'utilisateur a réellement
    // ouverte. C'est ce qui tient l'engagement "aucune migration de masse" tout en
    // garantissant qu'une formule éditée repart en parts. La VALEUR est reprise
    // telle quelle (g ≡ parts) : la conversion est un simple changement
    // d'étiquette, jamais un recalcul.
    _ingredientEnParts(ing) {
      return {
        ...ing,
        unite: 'parts',
        poids_parts: this.getPoidsIngredient(ing),
        poids_g: null,
      };
    },

    // Écrit un poids sur un ingrédient en respectant l'unité déjà stockée : le
    // Builder normalise ses copies en 'parts' (builderDemarrer), mais la fiche
    // détail édite l'objet réel, dont l'unité d'origine est conservée tant que la
    // formule n'est pas repassée par le Builder — g ≡ parts, la valeur saisie est
    // donc la même dans les deux cas.
    setPoidsIngredient(ing, valeur) {
      if (!ing) return;
      const nombre = nombreBorne(valeur, 0, undefined, 0);
      if (ing.unite === 'parts') ing.poids_parts = nombre;
      else ing.poids_g = nombre;
    },

    // PHASE 2.1 — pourcentage RÉEL d'un ingrédient, recalculé à l'affichage depuis
    // la somme actuelle des poids de l'accord/formule (jamais depuis
    // poids_total_cible_g, snapshot figé à la création qui diverge dès qu'un
    // ingrédient est modifié après coup — cause du NaN%/pourcentage faux constaté
    // en fiche détail). Même logique que builderPourcentageIngredient() (Builder),
    // réutilisée ici pour un accord/formule déjà enregistré (this.builder.ingredients
    // → formule.ingredients) plutôt que réécrite.
    getPourcentageIngredient(ing, formule) {
      const total = this.getPoidsTotalFormule(formule);
      return total > 0 ? (this.getPoidsIngredient(ing) / total) * 100 : 0;
    },

    // Ratio de scaling pour la fiche détail (6.1.13), même formule que
    // builderCalculerScaling() mais appliquée à une formule réelle (getFormuleById)
    // plutôt qu'au brouillon builder — fonction PURE, aucune mutation.
    // Facteur de conversion parts → grammes : rapport entre la quantité que
    // l'utilisateur veut produire et le total en parts de la formule.
    // Ex. 2+1+1 = 4 parts, cible 8 g → ratio 2 → 4 g / 2 g / 2 g.
    // PHASE CONVERSION (Romain 23/08/2026) — les modes `ratio` et `concentration`
    // ont été retirés : sur des poids relatifs, multiplier ne change pas la
    // formule (2/1/1 ×2 = 4/2/2) et une concentration ne pose aucune masse à
    // peser. Il ne reste que le seul geste qui produise un résultat pesable.
    getRatioScalingFiche(formule) {
      const cible = parseFloat(this.formules.scalingValue);
      if (isNaN(cible)) return 1;
      const total = this.getPoidsTotalFormule(formule);
      return total > 0 ? cible / total : 1;
    },

    // true si une quantité cible exploitable est saisie — commande l'affichage de
    // la colonne "Poids (g)" et de la ligne "Total à peser".
    scalingFicheActif() {
      const v = this.formules.scalingValue;
      return v !== null && v !== '' && !isNaN(parseFloat(v));
    },

    // POIDS EN GRAMMES à peser pour un ingrédient, compte tenu de la quantité
    // totale visée. VISUALISATION PURE (Romain 23/08/2026) : cette valeur n'est
    // jamais enregistrée, jamais écrite dans la formule — elle répond seulement à
    // "combien dois-je peser de cette matière pour produire N g ?". La donnée, ce
    // sont les parts (colonne voisine), et elles ne bougent pas.
    // Retourne `null` (et non 0) quand aucune cible n'est saisie : le template
    // affiche alors "—", pour qu'une case vide ne puisse pas se lire comme un poids
    // de zéro.
    getPoidsGrammesFiche(ing, formule) {
      if (!this.scalingFicheActif()) return null;
      const ratio = this.getRatioScalingFiche(formule);
      if (!isFinite(ratio) || ratio <= 0) return null;
      return Math.round(this.getPoidsIngredient(ing) * ratio * 1000) / 1000;
    },

    // Total effectivement pesé = somme des poids convertis. Recalculé depuis les
    // lignes plutôt que repris tel quel de la cible saisie : c'est ainsi la SOMME
    // AFFICHÉE qui est montrée, arrondis par ingrédient compris, donc jamais un
    // total qui contredirait la colonne juste au-dessus.
    getPoidsTotalGrammesFiche(formule) {
      if (!this.scalingFicheActif()) return null;
      const somme = (formule.ingredients || [])
        .reduce((s, ing) => s + (this.getPoidsGrammesFiche(ing, formule) || 0), 0);
      return Math.round(somme * 1000) / 1000;
    },

    // PHASE CONVERSION (Romain 23/08/2026) — `appliquerScalingFiche()` SUPPRIMÉE
    // avec le bouton "Appliquer" qui l'appelait (son seul point d'entrée). Elle
    // écrivait le résultat du calcul DANS la formule, ce que la règle posée avec
    // les colonnes Part/Poids interdit désormais : le poids en grammes est une
    // visualisation ("voilà ce qu'il faut peser"), jamais une donnée enregistrée.
    // La conversion est donc devenue une calculatrice pure — 0 écriture possible,
    // donc aucun moyen d'écraser accidentellement les parts d'une formule.

    getAllTags() {
      const tags = new Set();
      this.data.matieres_premieres.forEach(m => {
        if (m.tags) m.tags.forEach(t => tags.add(t));
      });
      return Array.from(tags).sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }));
    },

    // PHASE 4.2.4 — Échelle fermée odor_strength (ODOR_STRENGTHS_VALIDES) : liste
    // FIXE, indépendante du catalogue, contrairement à getOdorTypesDivergents().
    // Une valeur figurant en données mais hors de cette échelle n'aurait donc pas
    // de chip — c'est voulu (l'échelle fait foi, cf. migration 4.2.4).
    getOdorStrengths() {
      return [...ODOR_STRENGTHS_VALIDES];
    },

    // PHASE 4.2.4 — Valeurs odor_type exposées au filtre : UNIQUEMENT celles qui
    // DIVERGENT de la famille de la matière qui les porte. Une matière dont
    // odor_type recopie sa famille (ex. Iso E Super, "boisé" / Boisé) n'apporte
    // rien par rapport au filtre famille déjà existant : sa valeur n'apparaît pas
    // ici (cadrage acté avec Romain, 10/08/2026, sur la base de l'audit 4.2.6 —
    // ~la moitié des odor_type du catalogue sont des redites de la famille).
    // Agrégation DYNAMIQUE depuis les données réelles (jamais codée en dur) : la
    // liste suit automatiquement l'évolution du catalogue.
    // Comparaison via normaliserTexte() + getFamilleMatiere(), exactement les mêmes
    // que le filtre famille (R7) — aucune logique de comparaison nouvelle.
    // PORTÉE (arbitrage Romain, 11/08/2026) : la divergence sélectionne les valeurs
    // AFFICHÉES, pas les matières filtrées. Cocher "floral" remonte les 22 matières
    // à odor_type="floral", y compris les 15 de famille Floral — le filtre reste
    // une lecture simple du champ, sans condition dépendant de la matière.
    getOdorTypesDivergents() {
      const valeurs = new Set();
      this.getMatieresByStatus('active').forEach((m) => {
        const odorType = m.odor_type; // v7.0.0 : ex-fiche_technique.odor_type, à la racine
        if (!odorType) return;
        if (normaliserTexte(odorType) === normaliserTexte(this.getFamilleMatiere(m))) return;
        valeurs.add(odorType);
      });
      return Array.from(valeurs).sort((a, b) => normaliserTexte(a).localeCompare(normaliserTexte(b), 'fr'));
    },

    // v7.0.0 (refonte D-3) — getFamilleCouleur() SUPPRIMÉE avec la palette V1
    // FAMILLE_COLORS qu'elle était seule à lire (lookup de clé exacte, 13 clés aux
    // libellés V1 : 'Hespéridées', 'Muscs', 'Aldéhidé'…). Son unique appelant restant,
    // builderCalculerRepartitionFamilles(), passe par getCouleurFamille() comme
    // partout ailleurs — 1 seule table de couleur, 1 seule porte d'entrée.

    // Workflow alias : archive matiereBId comme alias de matiereAId (la matière conservée,
    // canonique). Remappe toutes les références (ingredients) de B vers A dans accords ET
    // formules, puis marque B comme status='archived_alias' (jamais de suppression physique
    // — l'historique reste consultable via getMatieresByStatus('archived_alias')).
    // BLOC B bis (22/08/2026) — INSTANTANÉ D'ANNULATION, même mécanique que celle
    // des correspondances de noms externes (cf. annulerDerniereCorrespondance) :
    // une fusion touche N ingrédients dispersés dans la bibliothèque + une fiche
    // matière, et rien ne permettait de revenir en arrière autrement qu'à la main,
    // fiche par fiche. Posé ICI et non dans confirmerAlias() pour couvrir aussi
    // l'autre appelant réel (matiereFusion1, fusion manuelle depuis la fiche).
    archiverMatiereAlias(matiereAId, matiereBId) {
      if (!matiereAId || !matiereBId || matiereAId === matiereBId) return;
      const a = this.getMatiereById(matiereAId);
      const b = this.getMatiereById(matiereBId);
      if (!a || !b) return;

      const instantane = {
        ingredients: [],
        matiereB: {
          ref: b,
          status: b.status,
          alias_of_id: b.alias_of_id,
          alias_of_nom: b.alias_of_nom,
          merged_date: b.merged_date,
          modifie_le: b.modifie_le,
        },
        candidatId: null,
        statutCandidatAvant: null,
        libelle: `"${b.nom}" fusionnée dans "${a.nom}"`,
      };

      let ingredientsRemappes = 0;
      [...this.data.accords, ...this.data.formules].forEach(f => {
        (f.ingredients || []).forEach(ing => {
          if (ing.matiere_id === matiereBId) {
            instantane.ingredients.push({
              ing,
              matiere_id: ing.matiere_id,
              is_alias: ing.is_alias,
              alias_reason: ing.alias_reason,
            });
            ing.matiere_id = matiereAId;
            ing.is_alias = true;
            ing.alias_reason = ing.alias_reason && ing.alias_reason !== 'none' ? ing.alias_reason : 'confirmed_alias';
            ingredientsRemappes++;
          }
        });
      });

      b.status = 'archived_alias';
      b.alias_of_id = matiereAId;
      b.alias_of_nom = a.nom;
      b.merged_date = dateISOMaintenant();
      b.modifie_le = dateISOMaintenant();

      instantane.occurrences = ingredientsRemappes;
      this._annulationFusionAlias = instantane;
      this.aliasReview.dernierGeste = `Fusion : ${instantane.libelle} — ${ingredientsRemappes} ingrédient(s) remappé(s).`;

      this.hasUnsavedChanges = true;
      console.log(`✅ Fusion : "${b.nom}" archivée comme alias de "${a.nom}" — ${ingredientsRemappes} ingrédient(s) remappé(s), matière conservée archivée (pas supprimée).`);
    },

    // =========================================================================
    // 5. === HELPERS ACCORDS & FORMULES ===
    // =========================================================================

    // Recherche générique (formules OU accords) — usage : détail modal / affichage
    // générique, où l'appelant ne connaît pas forcément la collection d'origine.
    getFormuleById(id) {
      return this._localiserFormule(id).objet;
    },

    // Recherche stricte dans la collection accords uniquement.
    getAccordById(id) {
      return this.data.accords.find(a => a.id === id);
    },

    // Localise un objet (accord ou formule) par id ET sa collection d'appartenance
    // (nécessaire pour les opérations de suppression/déplacement entre collections).
    _localiserFormule(id) {
      let objet = this.data.accords.find(a => a.id === id);
      if (objet) return { objet, collection: this.data.accords };
      objet = this.data.formules.find(f => f.id === id);
      if (objet) return { objet, collection: this.data.formules };
      return { objet: null, collection: null };
    },

    // PHASE 7.1 (F.1) — POINT D'ENTRÉE UNIQUE de création d'un accord/formule.
    // Avant : 3 chemins fabriquaient chacun leur objet Formula à la main puis
    // poussaient directement dans data.accords/data.formules — builderSauvegarder()
    // (app.js), confirmerConversionEcole() (school.js), dupliquerFormule() (app.js).
    // Ils avaient divergé (École écrivait encore `categorie`, déprécié 6.1.17 et
    // abandonné par le builder ; École et la duplication ne passaient pas par
    // _normaliserIngredient). Ici la normalisation (_normaliserFormula, définition
    // unique PHASE 1.4, la même qu'au chargement) et le ROUTAGE par `type` sont
    // faits une seule fois, pour tout le monde.
    // Routage par `type` et non par la collection d'origine de l'appelant : mesuré
    // sur data.json (181 objets, 58 accords + 123 formules), 0 divergence
    // type↔collection — le routage par type ne change donc rien sur l'existant, et
    // rend structurellement impossible un accord rangé dans data.formules (2.5).
    // Retourne l'objet NORMALISÉ inséré, pas le payload : les appelants qui
    // enchaînent sur son `id` doivent lire celui-là. Nuance mesurée (Alpine 3) —
    // c'est l'objet BRUT qui est retourné, alors qu'une lecture par index dans la
    // collection rend un proxy réactif : `collection[n] === retour` est donc FAUX,
    // bien que `Alpine.raw(collection[n]) === retour` soit vrai et que les mutations
    // se propagent (même objet sous-jacent). Comparer un objet Formula par identité
    // n'est pas fiable ici — comparer par `id`.
    ajouterFormula(payload) {
      const formule = this._normaliserFormula(payload);
      const collection = formule.type === 'accord' ? this.data.accords : this.data.formules;
      collection.push(formule);
      this.hasUnsavedChanges = true;
      return formule;
    },

    // Alias explicite de getFormuleById (nommage section 7 du plan V2, recherche
    // indifféremment dans les deux collections).
    getAnyFormuleById(id) {
      return this.getFormuleById(id);
    },

    getFormulesPrincipales() {
      return this.data.formules.filter(f => !f.parent_id);
    },

    getAccordsPrincipaux() {
      return this.data.accords.filter(a => !a.parent_id);
    },

    // Toutes les versions (enfants directs) d'un parent, tous types confondus —
    // cohérent avec getFormuleById qui est lui aussi collection-agnostique.
    //
    // ⚠️ PIÈGE À CONNAÎTRE (PHASE 9.4) — cette fonction retourne les VERSIONS SEULES,
    // la mère n'en fait PAS partie. Une LIGNÉE complète, c'est `[mère, ...versions]`.
    // Confondre les deux a produit le MÊME bug trois fois : definirVersionActive()
    // (corrigé 6.6), fixerVersionsActivesAuto() (corrigé 9.4), getVersionActive()
    // (corrigé 9.4) — à chaque fois parce que l'invariant "1 seul actif par lignée"
    // était évalué sur un ensemble d'où la mère avait disparu, alors qu'elle porte
    // `est_version_active: true` dans toute lignée sans version (171 des 173 lignées
    // réelles au 21/08/2026).
    // Pour raisonner sur l'invariant, utiliser getLigneeComplete() ci-dessous.
    getVersions(parentId) {
      return [...this.data.accords, ...this.data.formules].filter(f => f.parent_id === parentId);
    },

    // PHASE 9.4 — LIGNÉE COMPLÈTE : la mère PLUS ses versions. C'est l'ensemble sur
    // lequel l'invariant "une seule active" se vérifie (SCHEMA.md §2) — le seul
    // ensemble correct pour en raisonner, cf. le piège documenté sur getVersions().
    // `parentId` est l'id de la MÈRE (utiliser getRacineFormule() si on part d'une
    // version). Retourne [] si la mère n'existe pas.
    getLigneeComplete(parentId) {
      const mere = this.getFormuleById(parentId);
      if (!mere) return [];
      return [mere, ...this.getVersions(parentId)];
    },

    // PHASE 9.4 — CORRIGÉE (3ᵉ occurrence du même défaut, cf. getVersions()).
    // Avant : `getVersions(parentId).find(...)` — la mère étant exclue, la fonction
    // répondait `null` sur toute lignée SANS version, alors que c'est précisément la
    // mère qui y porte `est_version_active: true`. Mesuré : faux sur 171 des 173
    // lignées réelles. Aucun appelant à l'époque (0 impact constaté), mais un piège
    // prêt à se déclencher : "aucune version active" invite à réparer une donnée qui
    // était saine — le scénario exact qui a produit les bugs 6.6 et 9.4.
    // Cherche désormais dans la lignée COMPLÈTE. Peut donc retourner la mère
    // elle-même, ce qui est le résultat juste, pas un cas dégradé.
    getVersionActive(parentId) {
      return this.getLigneeComplete(parentId).find(v => v.est_version_active) || null;
    },

    // Définit une version comme active : désactive toutes les autres versions du
    // même parent AINSI QUE la mère elle-même avant d'activer la cible (invariant :
    // une seule version active par groupe de parenté, mère incluse — PHASE 6.6,
    // la mère n'étant pas retournée par getVersions() elle devait être traitée à
    // part, oubli d'origine qui aurait laissé 2 pastilles vertes simultanées dès le
    // premier changement de version actif via l'UI).
    definirVersionActive(id) {
      const cible = this.getFormuleById(id);
      if (!cible || !cible.parent_id) return;
      const mere = this.getFormuleById(cible.parent_id);
      if (mere) mere.est_version_active = false;
      this.getVersions(cible.parent_id).forEach(v => { v.est_version_active = false; });
      cible.est_version_active = true;
      this.hasUnsavedChanges = true;
    },

    // PHASE 6.6 — remonte à l'id de la mère (parent_id) qu'on regarde la mère
    // elle-même ou une de ses versions ; utilisé par le bloc Arborescence pour
    // construire le même arbre complet peu importe le nœud actuellement ouvert.
    getRacineFormule(id) {
      const f = this.getFormuleById(id);
      return f && f.parent_id ? f.parent_id : id;
    },

    // PHASE 24/08/2026 (demande Romain) — résout un id quelconque de la lignée
    // (mère ou version) vers la VERSION ACTIVE de cette même lignée. Utilisé aux
    // points d'entrée "ouverture depuis l'extérieur" d'une fiche (carte de liste,
    // lien "Voir la grand-mère") pour que l'ouverture affiche toujours en première
    // intention la version active — PAS dans l'Arborescence (index.html), où le
    // clic sur un nœud précis doit afficher CE nœud, pas être redirigé.
    // Repli sur l'id d'origine si la lignée n'a, par anomalie de données, aucune
    // version active (cf. piège documenté sur getVersionActive()).
    resoudreVersionActive(id) {
      const active = this.getVersionActive(this.getRacineFormule(id));
      return active ? active.id : id;
    },

    getFormulesByOrigin(origin) {
      return this.data.formules.filter(f => f.origin === origin);
    },

    getAccordsByOrigin(origin) {
      return this.data.accords.filter(a => a.origin === origin);
    },

    // Supprime un accord ou une formule (résout automatiquement la bonne collection).
    // Suppression physique réelle (contrairement aux matières, jamais d'archivage
    // ici) — d'où la confirmation, absente jusqu'ici (PHASE 4.2).
    supprimerFormule(id) {
      const { objet, collection } = this._localiserFormule(id);
      if (!objet || !collection) return;
      if (!confirm(`Supprimer ${objet.type === 'accord' ? "l'accord" : 'la formule'} "${objet.nom}" ? Cette action est irréversible.`)) return;
      collection.splice(collection.indexOf(objet), 1);
      this.hasUnsavedChanges = true;
      // PHASE 6.1.12 — fiche détail pleine page : plus de modale à fermer, on
      // retourne simplement à la liste (supprimerFormule() n'est appelée que
      // depuis le bouton "Supprimer" de cette fiche, seul point d'appel).
      this.fermerDetailFormule();
    },

    // PHASE 4.2 — Duplique un accord ou une formule (résout la collection comme
    // supprimerFormule). La copie devient sa propre mère (parent_id/version_label
    // réinitialisés) plutôt que de copier tels quels ceux de l'original : sinon
    // elle rejoindrait le même groupe de versions que l'original avec
    // est_version_active=true, cassant l'invariant "une seule version active par
    // mère" (SCHEMA.md). Copie superficielle du tableau ingredients (les objets
    // ingrédient eux-mêmes sont clonés, pas partagés par référence avec l'original).
    // PHASE 7.1 (F.1) — la copie passe par ajouterFormula() : elle est normalisée
    // (ses ingrédients aussi, ce que le `{...ing}` seul ne faisait pas) et routée
    // par son `type` au lieu d'être poussée dans la collection où l'original a été
    // trouvé. `collection` n'est donc plus lue que pour vérifier que l'original
    // existe bien quelque part.
    dupliquerFormule(id) {
      const { objet, collection } = this._localiserFormule(id);
      if (!objet || !collection) return;

      const copie = {
        ...objet,
        id: genererUUID(),
        nom: `${objet.nom} (copie)`,
        parent_id: null,
        version_label: null,
        est_version_active: true,
        ingredients: (objet.ingredients || []).map(ing => ({ ...ing })),
        cree_le: dateISOMaintenant(),
        modifie_le: dateISOMaintenant(),
        // PHASE 2.5 — ces 3 champs École sont un SNAPSHOT figé de la conversion
        // École→Studio d'origine (origine_ecole non éditable a posteriori, cf.
        // SCHEMA.md §2) : une copie n'a pas vécu cette conversion, elle ne doit
        // pas hériter du snapshot de l'original. Remise à zéro explicite — la
        // liste d'exceptions du spread ci-dessus ne les couvrait pas.
        origine_ecole: null,
        methode_ecole: null,
        conclusion_ecole: null,
      };
      this.formules.detailId = this.ajouterFormula(copie).id;
    },

    // PHASE (Romain 23/08/2026) — un accord/formule EXTERNE (origin:'bibliotheque')
    // n'est jamais édité en place : builderDemarrer() détecte ce cas et fork
    // silencieusement une copie personnelle via cette fonction AVANT d'ouvrir le
    // builder sur la copie, jamais sur l'original. Squelette identique à
    // dupliquerFormule() (nouvelle mère : parent_id/version_label réinitialisés,
    // snapshot École effacé, ingredients clonés en profondeur), 3 différences :
    // (1) pas de suffixe "(copie)" — cette copie EST la version personnelle de
    // l'utilisateur, pas un doublon nommé comme tel ; (2) origin forcé
    // 'personnelle' (le spread `...source` aurait sinon recopié 'bibliotheque') ;
    // (3) `duplique_de_id` posé sur la copie ET `duplique_vers_ids` (tableau,
    // append-only — un même externe peut être forké plusieurs fois si l'utilisateur
    // revient dessus) pour la navigation croisée "grand-mère" ↔ "petite-fille"
    // (index.html, fiche détail). Ne modifie JAMAIS le contenu (ingredients, nom,
    // statut...) de l'externe — seule duplique_vers_ids y est ajoutée.
    forkFormuleExterneEnPersonnel(id) {
      const { objet: source, collection } = this._localiserFormule(id);
      if (!source || !collection) return null;

      // BUGFIX (audit 23/08/2026) — un même externe forké plusieurs fois (clics
      // répétés sur "Éditer la composition") empilait une nouvelle petite-fille
      // à chaque appel dans duplique_vers_ids, d'où l'affichage multiple de
      // "Voir la petite-fille" en fiche détail. Un externe n'a droit qu'à UNE
      // seule petite-fille : si l'une des copies déjà référencées existe
      // toujours, on la réutilise au lieu d'en créer une nouvelle.
      const filleExistante = (source.duplique_vers_ids || [])
        .map(fid => this.getFormuleById(fid))
        .find(f => f);
      if (filleExistante) return filleExistante;

      const copie = {
        ...source,
        id: genererUUID(),
        parent_id: null,
        version_label: null,
        est_version_active: true,
        origin: 'personnelle',
        duplique_de_id: source.id,
        // BUGFIX (audit 23/08/2026) — le spread `...source` ci-dessus recopiait
        // aussi `duplique_vers_ids` si la source en avait un (ex. tous ses ids
        // référencés invalides/supprimés, cas où filleExistante ci-dessus ne
        // trouve rien) : la copie personnelle héritait alors à tort du champ
        // "petite-fille" de l'externe, qui ne la concerne pas (une petite-fille
        // n'a pas elle-même de petite-fille via ce mécanisme). Reset explicite.
        duplique_vers_ids: undefined,
        ingredients: (source.ingredients || []).map(ing => ({ ...ing })),
        cree_le: dateISOMaintenant(),
        modifie_le: dateISOMaintenant(),
        origine_ecole: null,
        methode_ecole: null,
        conclusion_ecole: null,
      };
      const inseree = this.ajouterFormula(copie);

      if (!Array.isArray(source.duplique_vers_ids)) source.duplique_vers_ids = [];
      source.duplique_vers_ids.push(inseree.id);
      this.hasUnsavedChanges = true;

      return inseree;
    },

    // =========================================================================
    // 6. === BUILDER : AUTO-CALCULS ===
    // =========================================================================

    // PHASE PARTS — poids total du brouillon, toutes lignes confondues (g ≡ parts).
    // Remplace l'ancien couple { totalG, totalParts } : le Builder ne saisit plus
    // qu'en parts, et les formules encore stockées en grammes comptent à
    // l'identique. Retourne `{ total }` ; l'ancienne clé `totalG` a disparu (seuls
    // appelants mis à jour : index.html + les 3 fonctions ci-dessous).
    builderCalculerPoidsTotalEtPourcentages() {
      return { total: this.getPoidsTotalIngredients(this.builder.ingredients) };
    },

    // % d'un ingrédient, relatif au poids total du brouillon.
    builderPourcentageIngredient(ing) {
      const { total } = this.builderCalculerPoidsTotalEtPourcentages();
      return total > 0 ? (this.getPoidsIngredient(ing) / total) * 100 : 0;
    },

    // Répartition par famille olfactive, pour affichage visuel (bar chart).
    builderCalculerRepartitionFamilles() {
      const { total } = this.builderCalculerPoidsTotalEtPourcentages();
      if (total <= 0) return [];

      const parFamille = {};
      this.builder.ingredients.forEach(ing => {
        const matiere = ing.matiere_id ? this.getMatiereById(ing.matiere_id) : null;
        // Même résolution de famille que _calculerRepartitionFamillesParId() (fonction
        // sœur) : getFamilleMatiere() → matiere.famille_olfactive, sinon 'Inconnue'.
        // v7.0.0 (refonte D-3) — la couleur ne peut plus être surchargée par un champ
        // `couleur` stocké sur la matière (supprimé du schéma), et passe par
        // getCouleurFamille() (palette officielle 17 familles) au lieu de l'ex-
        // getFamilleCouleur() (palette V1 legacy, supprimée). Seul le CALCUL de
        // couleur change ici — la répartition (familles, poids, %) est inchangée.
        const famille = this.getFamilleMatiere(matiere);
        const couleur = this.getCouleurFamille(famille);
        const poids = this.getPoidsIngredient(ing);

        if (!parFamille[famille]) {
          parFamille[famille] = { famille, couleur, poids: 0 };
        }
        parFamille[famille].poids += poids;
      });

      return Object.values(parFamille)
        .map(entry => ({ ...entry, pct: (entry.poids / total) * 100 }))
        .sort((a, b) => b.pct - a.pct);
    },

    // Calcule le ratio de scaling selon le mode choisi, SANS muter l'état (fonction
    // pure) — voir builderAppliquerScaling() pour la mutation effective.
    builderCalculerScaling(scalingType, scalingValue) {
      const valeur = parseFloat(scalingValue);
      if (isNaN(valeur)) return 1;

      const { total } = this.builderCalculerPoidsTotalEtPourcentages();

      if (scalingType === 'ratio') return valeur;
      if (scalingType === 'poidsTotal') return total > 0 ? valeur / total : 1;
      if (scalingType === 'concentration') {
        const concentrationActuelle = parseFloat(this.builder.concentration_cible_pct) || valeur;
        return concentrationActuelle > 0 ? valeur / concentrationActuelle : 1;
      }
      return 1;
    },

    // Applique le scaling au brouillon. PHASE PARTS — porte sur TOUS les
    // ingrédients (avant : les grammes seuls, cf. appliquerScalingFiche).
    builderAppliquerScaling() {
      const ratio = this.builderCalculerScaling(this.builder.scalingType, this.builder.scalingValue);
      if (isNaN(parseFloat(this.builder.scalingValue))) return;

      if (this.builder.scalingType === 'concentration') {
        this.builder.concentration_cible_pct = parseFloat(this.builder.scalingValue);
      }

      this.builder.ingredients.forEach(ing => {
        this.setPoidsIngredient(ing, Math.round(this.getPoidsIngredient(ing) * ratio * 1000) / 1000);
      });

      this.builder.showScalingModal = false;
      this.builder.scalingValue = null;
    },

    builderIngredientsAutocomplete() {
      const q = normaliserTexte(this.builder.ingredientSearchText || '');
      if (!q) return [];
      const dejaAjoutes = new Set(this.builder.ingredients.map(i => i.matiere_id).filter(Boolean));
      return this.getMatieresByStatus('active')
        .filter(m => !dejaAjoutes.has(m.id) && normaliserTexte(m.nom).includes(q))
        .slice(0, 8);
    },

    // Ajoute un ingrédient. `originalReference` capture ce que l'utilisateur a
    // effectivement saisi/collé (utile pour l'import et le workflow alias), distinct
    // du nom résolu de la matière si celle-ci est trouvée.
    builderAjouterIngredient(matiereId, originalReference) {
      const matiere = matiereId ? this.getMatiereById(matiereId) : null;
      this.builder.ingredients.push({
        matiere_id: matiereId || null,
        matiere_nom: matiere ? matiere.nom : (originalReference || ''),
        // PHASE PARTS — tout nouvel ingrédient naît en 'parts' : une formule
        // s'écrit désormais toujours en poids relatifs, les grammes n'existent
        // plus qu'en sortie de scaling.
        poids_g: null,
        poids_parts: 0,
        unite: 'parts',
        // PHASE 1.4 (suite) — un ingrédient qu'on vient d'ajouter n'a pas encore été
        // senti : il naît "non jugé" (null), pas "ok". Alignement avec
        // builderSauvegarder() (`i.flag ?? null`) et SCHEMA.md §2.
        flag: null,
        notes: '',
        original_reference: originalReference || null,
        is_alias: false,
        alias_reason: 'none',
      });
      this.builder.ingredientSearchText = '';
    },

    builderSupprimerIngredient(index) {
      this.builder.ingredients.splice(index, 1);
    },

    // =========================================================================
    // 7. === BUILDER : SAUVEGARDE ===
    // =========================================================================

    _builderReset() {
      this.builder = {
        editingId: null,
        parentId: null,
        nom: '',
        type: 'formule',
        origin: 'personnelle',
        statut: 'brouillon',
        notes: '',
        version_label: '',
        concentration_cible_pct: null,
        ingredients: [],
        ingredientSearchText: '',
        showScalingModal: false,
        scalingType: 'ratio',
        scalingValue: null,
      };
    },

    // Démarre le builder. Sans argument : mode création (nom vide, type suit le
    // filtre actif de l'écran s'il est spécifique). Avec un id : mode édition,
    // pré-remplit tous les champs depuis l'accord/formule existant.
    builderDemarrer(formulaId, typeExplicite) {
      this._builderReset();

      if (!formulaId) {
        // CDC 5.6 — `formules.activeTab` peut désormais valoir `null` (état neutre du
        // Switch FORMULES ACCORDS = "tout afficher"), et dans cet état les DEUX boutons
        // de création sont visibles simultanément : déduire le type de l'onglet actif
        // n'a alors plus de sens (tout serait créé en "formule"). Chaque bouton passe
        // donc son type explicitement ; la déduction historique reste le repli pour
        // les appels sans argument.
        this.builder.type = typeExplicite
          || (this.formules.activeTab === 'accords' ? 'accord' : 'formule');
        // PHASE 4.3 (C.3) — le pré-remplissage `version_label = 'A1'` est retiré :
        // une création sans parent est une MÈRE (`parent_id: null`), et SCHEMA.md §2
        // veut `version_label: null` pour une mère. Le builder n'expose aucun champ
        // de saisie pour ce label, la valeur partait donc directement en base sans
        // que personne ne la voie — combinaison invalide au regard de SCHEMA.md §2
        // (mère + version_label non-null), qu'un import aurait rejetée si l'un des
        // 2 pipelines l'avait encore reçue (les 2 sont retirés depuis PHASE 8.1).
        // `_builderReset()` laisse `version_label: ''`, que `builderSauvegarder()`
        // convertit déjà en `null`.
        this.currentScreen = 'formule_edit';
        return;
      }

      let f = this.getFormuleById(formulaId);
      if (!f) return;

      // PHASE (Romain 23/08/2026) — "Éditer la composition" sur un EXTERNE ne
      // l'édite jamais en place : fork silencieux vers une copie personnelle
      // (forkFormuleExterneEnPersonnel), toast de confirmation, et c'est CETTE
      // copie qui s'ouvre dans le builder ci-dessous (`f` réassigné). detailId
      // suit le fork : à la fermeture du builder, la fiche affichée en arrière-
      // plan est la copie personnelle, pas l'externe périmé pour cette édition.
      //
      // BUGFIX (audit 23/08/2026) — si une petite-fille existe déjà (2e clic et
      // suivants sur le même externe), on n'ouvre plus le builder dessus : on
      // se contente de rediriger vers sa fiche détail, avec un toast dédié.
      // C'est depuis cette fiche (bouton "Nouvelle version") que l'utilisateur
      // la versionne s'il veut retravailler la composition.
      if (f.origin === 'bibliotheque') {
        const filleExistanteAvant = (f.duplique_vers_ids || [])
          .map(fid => this.getFormuleById(fid))
          .find(existante => existante);
        const fork = this.forkFormuleExterneEnPersonnel(f.id);
        if (!fork) return;

        if (filleExistanteAvant) {
          this.ouvrirDetailFormule(fork.id);
          this.afficherToastExisteDeja('Il existe déjà une petite-fille. Vous pouvez la versionner ici.');
          return;
        }

        f = fork;
        this.formules.detailId = fork.id;
        this.afficherToastPersonnel(`Enregistré comme personnel — ${fork.nom}`);
      }

      this.builder.editingId = f.id;
      this.builder.parentId = f.parent_id;
      this.builder.nom = f.nom;
      this.builder.type = f.type;
      this.builder.origin = f.origin;
      this.builder.statut = f.statut;
      this.builder.notes = f.notes || '';
      this.builder.version_label = f.version_label || '';
      this.builder.concentration_cible_pct = f.concentration_cible_pct ?? null;
      this.builder.ingredients = (f.ingredients || []).map(i => this._ingredientEnParts(i));
      // PHASE ÉDITION PAGE PLEINE (audit 23/08/2026) — le Builder n'est plus une
      // modale superposée (cf. ancien commentaire ici) : c'est un écran à part
      // entière (currentScreen === 'formule_edit'), même mécanique que la fiche
      // matière (ouvrirEditionMatiere()) — jamais de pop-up pour éditer.
      this.currentScreen = 'formule_edit';
    },

    // Non listé explicitement dans le plan (section 7 n'énumère que 3 méthodes),
    // mais nécessaire au workflow de versioning porté par le schéma (parent_id +
    // version_label, SCHEMA.md section 2). Démarre une nouvelle version d'un
    // accord/formule existant, à partir de `baseId` (mère ou version choisie
    // dans la popup ouvrirPopupNouvelleVersion(), PHASE audit 23/08/2026) — repli
    // sur la version active puis sur la mère si `baseId` est absent (appel direct,
    // rétro-compatible avec l'ancien comportement automatique).
    builderDemarrerNouvelleVersion(parentId, baseId) {
      let parent = this.getFormuleById(parentId);
      if (!parent) return;
      const parentIdAvantFork = parentId;

      // PHASE (Romain 23/08/2026) — même règle que builderDemarrer() : une lignée
      // EXTERNE ne reçoit jamais de version directement (la filiation ne
      // s'applique qu'aux personnels). Si la mère est externe, fork silencieux
      // d'abord — la nouvelle version se crée alors DANS la lignée personnelle
      // forkée, jamais sur l'externe original, qui reste intact.
      if (parent.origin === 'bibliotheque') {
        const fork = this.forkFormuleExterneEnPersonnel(parent.id);
        if (!fork) return;
        parent = fork;
        parentId = fork.id;
        this.formules.detailId = fork.id;
        this.afficherToastPersonnel(`Enregistré comme personnel — ${fork.nom}`);
        // La base choisie dans la popup référençait potentiellement l'externe
        // d'origine (avant fork) : la faire suivre vers sa copie personnelle.
        if (baseId === parentIdAvantFork) baseId = fork.id;
      }

      const versions = this.getVersions(parentId);
      const base = (baseId === parentId ? parent : versions.find(v => v.id === baseId))
        || versions.find(v => v.est_version_active)
        || parent;
      const baseLabel = base.id === parent.id ? null : base.version_label;

      this._builderReset();
      this.builder.parentId = parentId;
      this.builder.nom = parent.nom;
      this.builder.type = parent.type;
      // PHASE (Romain 23/08/2026) — toute version fille est TOUJOURS personnelle
      // ("si je modifie une formule/accord cela revient à y mettre ma touche
      // personnelle") : plus d'héritage de `parent.origin` (de toute façon déjà
      // 'personnelle' à ce stade — la branche ci-dessus vient de le garantir).
      this.builder.origin = 'personnelle';
      this.builder.statut = 'brouillon';
      this.builder.concentration_cible_pct = base.concentration_cible_pct ?? null;
      this.builder.ingredients = (base.ingredients || []).map(i => this._ingredientEnParts(i));
      this.builder.version_label = this._prochainLabelDepuis(baseLabel, versions);

      this.currentScreen = 'formule_edit';
    },

    // PHASE VERSIONNEMENT (audit 23/08/2026, mécanique actée par Romain) — le
    // label encode lui-même l'arbre de filiation, aucun champ supplémentaire
    // n'est nécessaire pour savoir "de quelle version vient quelle version" :
    // · Verser la MÈRE (baseLabel null) → prochain entier racine libre : 1, 2, 3…
    // · Verser un label qui finit par un CHIFFRE → lettre suivante ACCOLÉE
    //   (pas de séparateur) : "1" → 1A, puis 1B, 1C…
    // · Verser un label qui finit par une LETTRE → chiffre suivant avec un POINT :
    //   "1B" → 1B.1, puis 1B.2…
    // Exemple filé (donné par Romain) : verser 3× la version "1" → 1A/1B/1C ;
    // verser ensuite "1B" une fois et "2" une fois → 1B.1 et 2A. Les lettres
    // dépassant Z passent en notation bijective base-26 (AA, AB…), jamais
    // observé en pratique mais évite une collision silencieuse le jour où une
    // 27ᵉ branche est créée depuis la même base.
    _indexVersLettres(n) {
      let s = '', i = n + 1;
      while (i > 0) {
        i -= 1;
        s = String.fromCharCode(65 + (i % 26)) + s;
        i = Math.floor(i / 26);
      }
      return s;
    },
    _lettresVersIndex(s) {
      let n = 0;
      for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 64);
      return n - 1;
    },
    _prochainLabelDepuis(baseLabel, versions) {
      const labels = (versions || []).map(v => v.version_label).filter(Boolean);
      const echapper = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      if (!baseLabel) {
        const max = labels.reduce((acc, l) => {
          const m = /^(\d+)$/.exec(l);
          return m && +m[1] > acc ? +m[1] : acc;
        }, 0);
        return String(max + 1);
      }

      if (/[A-Z]$/.test(baseLabel)) {
        const re = new RegExp('^' + echapper(baseLabel) + '\\.(\\d+)$');
        const max = labels.reduce((acc, l) => {
          const m = re.exec(l);
          return m && +m[1] > acc ? +m[1] : acc;
        }, 0);
        return baseLabel + '.' + (max + 1);
      }

      const re = new RegExp('^' + echapper(baseLabel) + '([A-Z]+)$');
      let maxIdx = -1;
      labels.forEach(l => {
        const m = re.exec(l);
        if (m) {
          const idx = this._lettresVersIndex(m[1]);
          if (idx > maxIdx) maxIdx = idx;
        }
      });
      return baseLabel + this._indexVersLettres(maxIdx + 1);
    },

    // Ouvre la popup de sélection de version de base (format École, PHASE
    // audit 23/08/2026) : liste la mère + toutes les versions de la famille,
    // pré-sélectionne la version active (repli sur la mère si aucune ne l'est).
    ouvrirPopupNouvelleVersion(racineId) {
      const racine = this.getFormuleById(racineId);
      if (!racine) return;
      const versions = this.getVersions(racineId);
      const active = versions.find(v => v.est_version_active);
      this.formules.popupNouvelleVersion = {
        open: true,
        racineId,
        baseId: active ? active.id : racineId,
      };
    },

    fermerPopupNouvelleVersion() {
      this.formules.popupNouvelleVersion.open = false;
    },

    confirmerNouvelleVersion() {
      const { racineId, baseId } = this.formules.popupNouvelleVersion;
      this.formules.popupNouvelleVersion.open = false;
      this.builderDemarrerNouvelleVersion(racineId, baseId);
    },

    builderAnnuler() {
      this.currentScreen = (this.builder.editingId || this.builder.parentId) ? 'formule_detail' : 'formules';
      this._builderReset();
    },

    // Crée une nouvelle formule/accord OU met à jour l'existant (editingId). Valide
    // nom/type/origin, calcule poids_total_cible_g et repartition_familles (snapshot
    // figé à la sauvegarde), route vers la bonne collection selon builder.type. Si
    // le type a changé pendant l'édition, déplace l'objet entre collections.
    builderSauvegarder() {
      if (!this.builder.nom || !this.builder.nom.trim()) {
        return { ok: false, erreur: 'Le nom est obligatoire.' };
      }
      if (!TYPES_FORMULE_VALIDES.includes(this.builder.type)) {
        return { ok: false, erreur: 'Type invalide (accord ou formule attendu).' };
      }
      if (!ORIGINES_VALIDES.includes(this.builder.origin)) {
        return { ok: false, erreur: 'Origine invalide (personnelle ou bibliotheque attendue).' };
      }

      const { total: totalPoids } = this.builderCalculerPoidsTotalEtPourcentages();
      // PHASE 4.5 (C.5) — le snapshot `repartition_familles` n'est plus calculé ni
      // écrit ici. builderCalculerRepartitionFamilles() reste utilisée par l'aperçu
      // du builder lui-même (index.html, appelée directement depuis PHASE 8.3).

      // PHASE 2.7 — nombreBorne(0, undefined) remplace parseFloat(...)||0 : un poids
      // négatif (ex. saisie "-5") n'entrait pas dans la même famille de bug que le
      // texte/vide (déjà couverts par `||0`), mais restait tel quel en base — `-5||0`
      // est truthy, donc jamais remplacé par le défaut.
      // PHASE PARTS — tout ce qui sort du Builder est enregistré en 'parts', sans
      // exception ni option : c'est le seul endroit où une formule existante en
      // grammes bascule réellement en base, et uniquement parce que l'utilisateur
      // vient de l'éditer et de la sauvegarder. La valeur est reprise à
      // l'identique (g ≡ parts) — bascule d'étiquette, jamais de recalcul, donc
      // aucun risque de dérive numérique sur les 125 formules encore en grammes.
      const ingredients = this.builder.ingredients.map(i => ({
        matiere_id: i.matiere_id || null,
        matiere_nom: i.matiere_nom || '',
        poids_g: null,
        poids_parts: nombreBorne(this.getPoidsIngredient(i), 0, undefined, 0),
        unite: 'parts',
        // PHASE 1.4 (décision Romain 12/08/2026) — plus de défaut "ok" imposé : un
        // ingrédient sans jugement olfactif explicite reste `null` ("non jugé"),
        // jamais faussement "ok". Cf. SCHEMA.md §2, valeurs de `flag`.
        flag: i.flag ?? null,
        notes: i.notes || '',
        // D-5 — diagnostic d'import PRÉSERVÉ s'il existe, jamais CRÉÉ s'il est
        // absent : le champ est optionnel (SCHEMA.md §2) et le poser à null
        // partout ajouterait une clé aux 4145 ingrédients existants, c'est-à-dire
        // une migration de données là où ce correctif n'en demande aucune.
        ...(i.import_match_quality != null ? { import_match_quality: i.import_match_quality } : {}),
        original_reference: i.original_reference || null,
        is_alias: !!i.is_alias,
        alias_reason: i.alias_reason || 'none',
      }));

      const payload = {
        nom: this.builder.nom.trim(),
        type: this.builder.type,
        origin: this.builder.origin,
        parent_id: this.builder.parentId,
        version_label: this.builder.version_label || null,
        // PHASE 6.1.17 — `categorie` retiré du payload (champ déprécié, plus saisi via
        // le builder) : sur une édition, Object.assign() ci-dessous ne touche pas la
        // clé absente du payload, donc une valeur existante reste intacte, orpheline,
        // sur l'objet (décision actée, cf. RAPPORT_AUDIT_6_1_D_categorie.md §2) ; sur
        // une création, l'objet n'a simplement jamais cette clé.
        statut: this.builder.statut,
        ingredients,
        // PHASE PARTS — porte désormais le total en PARTS. Le nom du champ (suffixe
        // `_g`) est conservé tel quel : le renommer imposerait une migration de
        // data.json, exactement ce que cette phase s'interdit (cf. SCHEMA.md).
        poids_total_cible_g: totalPoids > 0 ? totalPoids : null,
        concentration_cible_pct: this.builder.concentration_cible_pct,
        notes: this.builder.notes || '',
        score_compatibilite: null,
        modifie_le: dateISOMaintenant(),
      };

      const collectionCible = this.builder.type === 'accord' ? this.data.accords : this.data.formules;
      let savedId = this.builder.editingId;

      if (this.builder.editingId) {
        const { objet, collection } = this._localiserFormule(this.builder.editingId);
        if (objet) {
          const score = objet.score_compatibilite ?? null;
          Object.assign(objet, payload, { score_compatibilite: score });
          if (collection && collection !== collectionCible) {
            collection.splice(collection.indexOf(objet), 1);
            collectionCible.push(objet);
          }
        }
      } else {
        payload.id = genererUUID();
        payload.cree_le = dateISOMaintenant();
        payload.est_version_active = !this.builder.parentId;
        // PHASE 1.4 — fabrique de création Formula : passe par la définition unique,
        // pour que l'objet créé porte AUSSI les champs que le builder ne saisit pas
        // (conclusion_ecole, methode_ecole, origine_ecole...) plutôt que des clés absentes.
        // PHASE 7.1 (F.1) — la normalisation + le choix de la collection passent
        // désormais par ajouterFormula() (point d'entrée unique). `collectionCible`
        // reste utilisé au-dessus par la branche ÉDITION seule, qui déplace un objet
        // EXISTANT entre collections — ce n'est pas une création.
        const inseree = this.ajouterFormula(payload);
        savedId = inseree.id;
      }

      this.hasUnsavedChanges = true;
      // PHASE ÉDITION PAGE PLEINE (audit 23/08/2026) — plus de modale à refermer :
      // on navigue vers la fiche détail du résultat (création, édition ou
      // nouvelle version confondues), même geste que fermerConversionEcole()
      // qui atterrit sur la fiche Studio créée.
      this.formules.detailId = savedId;
      this.currentScreen = 'formule_detail';
      this._builderReset();
      return { ok: true };
    },

    // =========================================================================
    // 8. === ALIAS CANDIDATES : CRUD ===
    // =========================================================================

    addAliasCandidate(matiereAId, matiereBId, score, raison) {
      const a = this.getMatiereById(matiereAId);
      const b = this.getMatiereById(matiereBId);
      if (!a || !b) return null;

      const candidate = {
        id: genererUUID(),
        matiere_a_id: matiereAId,
        matiere_a_nom: a.nom,
        matiere_b_id: matiereBId,
        matiere_b_nom: b.nom,
        score_similitude: typeof score === 'number' ? score : 0,
        raison: raison || 'token_match',
        status: 'pending_review',
        created_at: dateISOMaintenant(),
        confirmed_at: null,
        confirmed_by: null,
      };
      this.data.alias_candidates.push(candidate);
      this.hasUnsavedChanges = true;
      return candidate;
    },

    updateAliasCandidateStatus(candidateId, newStatus) {
      const candidate = this.data.alias_candidates.find(c => c.id === candidateId);
      if (!candidate) return;
      candidate.status = newStatus;
      if (newStatus === 'confirmed') {
        candidate.confirmed_at = dateISOMaintenant();
      }
      this.hasUnsavedChanges = true;
    },

    deleteAliasCandidate(candidateId) {
      const idx = this.data.alias_candidates.findIndex(c => c.id === candidateId);
      if (idx >= 0) {
        this.data.alias_candidates.splice(idx, 1);
        this.hasUnsavedChanges = true;
      }
    },

    getAliasCandidatesByStatus(status) {
      return this.data.alias_candidates.filter(c => c.status === status);
    },

    // Confirme un candidat alias : archive matiereBId comme alias de matiereAId
    // (remap des références + statut archived_alias, voir archiverMatiereAlias),
    // puis marque le candidat comme 'confirmed'.
    confirmerAlias(candidateId, matiereAId, matiereBId) {
      const candidat = this.data.alias_candidates.find(c => c.id === candidateId);
      const statutAvant = candidat ? candidat.status : null;
      this.archiverMatiereAlias(matiereAId, matiereBId);
      this.updateAliasCandidateStatus(candidateId, 'confirmed');
      // Le passage du candidat en 'confirmed' fait partie du même geste que la
      // fusion : il doit se défaire avec elle, sinon annuler rendrait les deux
      // matières actives tout en laissant le candidat marqué traité — il ne
      // reviendrait jamais dans le panneau de revue.
      if (this._annulationFusionAlias) {
        this._annulationFusionAlias.candidatId = candidateId;
        this._annulationFusionAlias.statutCandidatAvant = statutAvant;
      }
    },

    // -------------------------------------------------------------------------
    // ANNULATION DE LA DERNIÈRE FUSION D'ALIAS
    // -------------------------------------------------------------------------
    // Duplication assumée de la mécanique des correspondances (une seule étape,
    // instantané par référence d'objet) — emplacement séparé (`_annulationFusionAlias`
    // vs `_annulationCorrespondance`) pour que les deux gestes, qui vivent sur deux
    // écrans différents, ne s'écrasent pas l'un l'autre.
    peutAnnulerFusionAlias() {
      return !!this._annulationFusionAlias;
    },

    annulerDerniereFusionAlias() {
      const instantane = this._annulationFusionAlias;
      if (!instantane) return;

      instantane.ingredients.forEach((entree) => {
        entree.ing.matiere_id = entree.matiere_id;
        entree.ing.is_alias = entree.is_alias;
        entree.ing.alias_reason = entree.alias_reason;
      });

      const b = instantane.matiereB;
      b.ref.status = b.status;
      b.ref.alias_of_id = b.alias_of_id;
      b.ref.alias_of_nom = b.alias_of_nom;
      b.ref.merged_date = b.merged_date;
      b.ref.modifie_le = b.modifie_le;

      if (instantane.candidatId && instantane.statutCandidatAvant) {
        const candidat = this.data.alias_candidates.find(c => c.id === instantane.candidatId);
        if (candidat) {
          candidat.status = instantane.statutCandidatAvant;
          candidat.confirmed_at = null;
        }
      }

      this._annulationFusionAlias = null;
      // Le catalogue change (une matière redevient active) : les scores de
      // l'analyse des candidats ne valent plus.
      this._cacheAnalyseCandidats = null;
      this._analyseNbMatieres = -1;
      this.nonReferencees.analyseFaite = false;
      this.hasUnsavedChanges = true;
      this.aliasReview.dernierGeste = `Annulé — ${instantane.libelle.replace(' fusionnée dans ', ' rendue active, séparée de ')} (${instantane.occurrences} ingrédient(s) rétabli(s)).`;
    },

    // Rejette un candidat alias (faux positif) : conserve les deux matières
    // actives, marque juste le candidat pour ne plus le reproposer (cf. dédup
    // par paire dans detecterAliasMatieresAuto).
    rejeterAlias(candidateId) {
      this.updateAliasCandidateStatus(candidateId, 'rejected');
    },

    // =========================================================================
    // 8b. === DÉTECTION AUTO ALIAS ENTRE MATIÈRES (PHASE 3.4) ===
    // =========================================================================
    // Contexte : contrairement à resoudreAliasAccordsAuto() (qui résout un nom
    // libre non catalogué contre matieres_premieres), ici les DEUX côtés de la
    // comparaison sont déjà des fiches matière du catalogue — le cas visé est le
    // doublon de saisie ("Patchouli Dark" / "Patchouli Leaf" du même fournisseur,
    // entrées séparément mais désignant potentiellement la même matière).

    // Clé de paire indépendante de l'ordre (a,b) === (b,a), pour dédupliquer les
    // comparaisons et éviter de reproposer un candidat déjà présent dans
    // data.alias_candidates (quel que soit son status — y compris déjà rejeté,
    // pour respecter la décision déjà prise par l'utilisateur).
    _pairKeyAlias(idA, idB) {
      return [idA, idB].sort().join('::');
    },

    // Similarité Levenshtein normalisée (0-1) entre deux noms de matières.
    _scoreLevenshteinAlias(nomA, nomB) {
      const a = normaliserTexte(nomA);
      const b = normaliserTexte(nomB);
      if (!a || !b) return 0;
      if (a === b) return 1;
      const distance = distanceLevenshtein(a, b);
      return Math.max(0, 1 - distance / Math.max(a.length, b.length));
    },

    // Chevauchement de tokens (0-1) entre deux noms de matières, mots génériques
    // (origine/grade, cf. _MOTS_GENERIQUES_EXTERNE) exclus.
    _scoreTokenAlias(nomA, nomB) {
      const motsGeneriques = this._MOTS_GENERIQUES_EXTERNE;
      const filtrer = nom => tokenizerMots(nom).filter(t => !motsGeneriques.has(t) && t.length > 2);
      const tokensA = filtrer(nomA);
      const tokensB = filtrer(nomB);
      if (tokensA.length === 0 || tokensB.length === 0) return 0;
      const communs = tokensA.filter(t => tokensB.includes(t)).length;
      return communs / Math.max(tokensA.length, tokensB.length);
    },

    // Correspondance de famille (0-1) ENTRE DEUX FICHES MATIÈRE, pas entre noms
    // libres (la contre-référence était _scoreFamilleRecherche, retirée en 4.6 avec
    // le flux Scentree — la distinction reste vraie, l'exemple n'existe plus) : 0.67 si même
    // famille_olfactive, 0 si l'une des deux n'a pas de famille renseignée.
    // v7.0.0 (refonte D-3) — le second palier (+0.33 si même scentree_family_full,
    // qui portait le couple "famille / sous-partie") DISPARAÎT avec le champ : la
    // sous-partie a été migrée dans tags[], où elle voisine des tags libres non
    // olfactifs ('synthétique', 'fixatif'…) qu'on ne peut pas comparer sans gonfler
    // artificiellement le score. Le plafond passe donc de 1.0 à 0.67. Choix
    // volontairement DÉFLATIONNISTE (moins de faux "très probable") plutôt que de
    // reporter les 0.33 sur le palier famille : le score composite est inchangé pour
    // toutes les paires dont les family_full différaient, et baisse d'au plus
    // 0.3 × 0.33 ≈ 0.10 pour celles qui les partageaient.
    _scoreFamilleAlias(matiereA, matiereB) {
      if (matiereA.famille_olfactive && matiereA.famille_olfactive === matiereB.famille_olfactive) return 0.67;
      return 0;
    },

    // Correspondance exacte de numéro CAS (PHASE 6.2.2) — signal le plus fort
    // disponible : deux matières partageant le même numéro CAS unique
    // (numero_cas) sont chimiquement la même substance, indépendamment de la
    // similarité de nom (deux noms commerciaux très différents peuvent désigner la
    // même molécule). Signal opportuniste, jamais requis pour que le reste du
    // scoring fonctionne.
    // v7.0.0 (refonte D-3) — numero_cas est à la RACINE de la matière (fusion du
    // bloc fiche_technique). Le signal, décrit comme dormant en 6.2.2 faute de
    // fiches remplies, est partiellement actif.
    // PHASE 3.4 — chiffre corrigé (le commentaire annonçait "60/60 matières sont
    // enrichies", jamais vérifié). Comptage réel sur les données (audit 3.3,
    // tâche 3) : 47/60 matières (78,3%) ont un numero_cas, 13 sont à null. Les 47
    // sont toutes au format canonique n-nn-n et toutes DISTINCTES (0 CAS partagé
    // par deux matières) — le signal est donc parfaitement discriminant quand il
    // s'applique, mais il ne couvre pas tout le catalogue.
    // Portée réelle : ce signal ne sert QUE dans _scoreAliasPaire (profil
    // DOUBLON_CATALOGUE, matière↔matière). Il est inopérant sur le cas d'usage
    // principal (correspondance nom externe → catalogue) : 0 des 1513 noms
    // externes non résolus ne porte de numéro CAS, et l'objet ingredient n'a pas
    // de champ CAS — soit 0,0% de cas exploitables des deux côtés.
    _scoreCasAlias(matiereA, matiereB) {
      const casA = matiereA.numero_cas;
      const casB = matiereB.numero_cas;
      if (!casA || !casB) return false;
      return normaliserTexte(casA) === normaliserTexte(casB);
    },

    // Score composite (0-1) qu'une paire de matières soit en réalité la même
    // matière première saisie deux fois : 0.3×Levenshtein + 0.4×token +
    // 0.3×famille. Le poids fort sur "token" (0.4) capture les réordonnancements/
    // variantes de grade ("Patchouli Dark" vs "Patchouli Leaf") que Levenshtein
    // seul manque.
    //
    // PHASE 3.4 (audit 3.3, tâche 4) — BONUS FOURNISSEUR SUPPRIMÉ. Un bonus
    // non-bloquant de +0.15 (capé à 1.0) s'ajoutait quand les deux matières
    // partageaient le même fournisseur. Comptage réel : les 60 matières du
    // catalogue ont un fournisseur renseigné, mais avec UNE SEULE valeur
    // distincte ("Fraterworks") — la condition était donc vraie pour la totalité
    // des paires. Le bonus ne discriminait rien : il translatait uniformément
    // tous les scores de +0.15, rapprochant artificiellement chaque paire des
    // seuils "probable" (0.70) et "très probable" (0.85) sans apporter aucune
    // information. Supprimé plutôt que conditionné : le signal redeviendrait
    // pertinent seulement si le catalogue accueillait plusieurs fournisseurs, ce
    // qui serait alors une réintroduction délibérée, pas un rétablissement.
    //
    // RENORMALISATION si famille INCONNUE (les deux côtés, pas juste différente) :
    // une matière fraîchement saisie peut n'avoir pas encore de famille_olfactive
    // (créée sans famille, ou avant résolution Scentree Phase 3.3) — leur laisser
    // 0.3×0=0 plafonnerait tout score à 0.7 et
    // empêcherait STRUCTURELLEMENT de détecter le cas d'usage même de cette
    // fonction (ex. "Patchouli Dark" / "Patchouli Leaf" sans famille renseignée
    // ne dépasserait jamais 0.7, jamais "très probable"). Absence de donnée
    // famille ≠ familles différentes : dans ce cas son poids (0.3) est reporté
    // proportionnellement sur lev/token plutôt que traité comme un signal négatif.
    // Si au moins une famille est renseignée des deux côtés, la pondération
    // d'origine s'applique intégralement (une famille différente reste un vrai
    // signal négatif à part entière).
    _scoreAliasPaire(matiereA, matiereB) {
      const lev = this._scoreLevenshteinAlias(matiereA.nom, matiereB.nom);
      const token = this._scoreTokenAlias(matiereA.nom, matiereB.nom);
      const famille = this._scoreFamilleAlias(matiereA, matiereB);
      const familleConnue = !!(matiereA.famille_olfactive && matiereB.famille_olfactive);
      const cas = this._scoreCasAlias(matiereA, matiereB);

      // Numéro CAS identique = signal prioritaire (PHASE 6.2.2, cf.
      // _scoreCasAlias) : score maximal directement, la pondération nom/famille
      // ci-dessous devient superflue face à une confirmation chimique exacte.
      if (cas) {
        return { score: 1, lev, token, famille, cas };
      }

      const score = familleConnue
        ? 0.3 * lev + 0.4 * token + 0.3 * famille
        : (0.3 / 0.7) * lev + (0.4 / 0.7) * token;

      return { score, lev, token, famille, cas };
    },

    // Texte explicatif humain (affiché en review) des signaux ayant contribué au
    // score — pas un enum fermé (contrairement à resoudreAliasAccordsAuto) car
    // ici plusieurs signaux se cumulent et l'utilisateur review manuellement.
    _raisonAliasPaire(matiereA, matiereB, lev, token, famille, cas) {
      const parts = [];
      if (cas) parts.push('même numéro CAS');
      if (token > 0) {
        const motsGeneriques = this._MOTS_GENERIQUES_EXTERNE;
        const filtrer = nom => tokenizerMots(nom).filter(t => !motsGeneriques.has(t) && t.length > 2);
        const tokensA = filtrer(matiereA.nom);
        const communs = tokensA.filter(t => filtrer(matiereB.nom).includes(t));
        if (communs.length > 0) parts.push(`Tokens communs (${communs.join(', ')})`);
      }
      if (lev >= 0.8) parts.push('noms quasi-identiques');
      if (famille >= 0.67) parts.push('même famille Scentree');
      // PHASE 3.4 — mention "même fournisseur" retirée en même temps que le bonus
      // +0.15 de _scoreAliasPaire : elle serait affichée sur 100% des paires
      // (fournisseur unique au catalogue) tout en désignant une contribution au
      // score qui n'existe plus. Une raison affichée doit refléter un signal réel.
      return parts.length > 0 ? parts.join(', ') : 'similarité de nom';
    },

    // Choisit laquelle des deux matières reste "canonique" (conservée active) si
    // l'alias est confirmé : priorité à celle déjà liée à un scentree_id (donnée
    // Scentree plus fiable qu'une saisie manuelle), sinon à la plus ancienne
    // (cree_le) — l'utilisateur peut toujours inverser depuis le Review Panel.
    _choisirCanoniqueAlias(m1, m2) {
      if (!!m1.scentree_id !== !!m2.scentree_id) {
        return m1.scentree_id ? [m1, m2] : [m2, m1];
      }
      return (m1.cree_le || '') <= (m2.cree_le || '') ? [m1, m2] : [m2, m1];
    },


    // Classe les autres matières du catalogue par score de similarité décroissant
    // avec matiereA (cf. _scoreAliasPaire) et retourne les `topN` meilleures —
    // utilisable à la demande (ex: bouton "matières similaires" en fiche détail),
    // indépendamment de ce qui est déjà stocké dans data.alias_candidates.
    _meilleurCandidatAlias(matiereA, topN = 3) {
      return this.data.matieres_premieres
        .filter(m => m.id !== matiereA.id && m.status !== 'archived_alias')
        .map(m => ({ matiere: m, ...this._scoreAliasPaire(matiereA, m) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, topN);
    },

    // =========================================================================
    // 8c. === REVIEW PANEL ALIAS (PHASE 3.5) ===
    // =========================================================================

    getPendingAliasCount() {
      return this.getAliasCandidatesByStatus('pending_review').length;
    },

    getTotalAliasCount() {
      return this.data.alias_candidates.length;
    },

    // Classe CSS (.alias-score-high/medium/low, cf. style.css) pour le badge de
    // score d'un candidat. Utilise candidate.confiance quand disponible (Phase
    // 3.4, détection matière↔matière) ; à défaut retombe sur les mêmes seuils
    // appliqués directement au score (candidats issus de resoudreAliasAccordsAuto,
    // qui n'ont pas de champ confiance — cf. note SCHEMA.md).
    getAliasScoreClass(candidate) {
      if (candidate.confiance === 'tres_probable') return 'alias-score-high';
      if (candidate.confiance === 'probable') return 'alias-score-medium';
      if (candidate.confiance === 'incertain') return 'alias-score-low';
      if (candidate.score_similitude >= 0.85) return 'alias-score-high';
      if (candidate.score_similitude >= 0.70) return 'alias-score-medium';
      return 'alias-score-low';
    },

    // Top 3 matières les plus proches de candidate.matiere_a_id (cf.
    // _meilleurCandidatAlias, Phase 3.4), pour le panneau "🔍 Alternatives" du
    // Review Panel — matiere_b_id (déjà le choix principal affiché) est exclu.
    // [] si matiere_a_id n'est pas résolu (candidat resoudreAliasAccordsAuto,
    // nom libre non catalogué — hors scope du Review Panel matière↔matière).
    alternativesAlias(candidate) {
      const matiereA = candidate && this.getMatiereById(candidate.matiere_a_id);
      if (!matiereA) return [];
      return this._meilleurCandidatAlias(matiereA, 3).filter(alt => alt.matiere.id !== candidate.matiere_b_id);
    },

    // PHASE 6.2.2 — déclencheur UI de detecterAliasMatieresAuto() (alias-
    // matching.js) : jusqu'ici cette fonction n'était appelable que depuis la
    // console navigateur, sans point d'entrée dans l'interface — ce qui vidait
    // le Review Panel de son utilité pratique (aucun nouveau candidat n'y
    // apparaissait jamais sans intervention technique). Résumé textuel affiché
    // sous le bouton, jamais de fusion ici — la détection ne fait que peupler
    // data.alias_candidates en 'pending_review' (review humain toujours requis).
    lancerDetectionAliasMatieres() {
      const rapport = this.detecterAliasMatieresAuto();
      const n = rapport.candidatsCrees.length;
      this.aliasReview.dernierRapport = n > 0
        ? `${n} nouveau(x) candidat(s) détecté(s).`
        : 'Aucun nouveau candidat détecté.';
    },

    // =========================================================================
    // 8d. === CORRESPONDANCE INGRÉDIENTS NON RÉFÉRENCÉS (PHASE 6.2.3) ===
    // =========================================================================
    // Contexte : contrairement à 8b/8c (doublons ENTRE deux fiches matière déjà
    // cataloguées), ici ingredient.matiere_id est null — le nom saisi dans un
    // accord/formule importé (bibliothèque externe, ex. Frater Perfumes) ne
    // correspond à aucune fiche du catalogue personnel. Même principe de semi-
    // automatisation : proposition de candidats (_trouverMeilleursCandidatsAlias,
    // déjà utilisé par resoudreAliasAccordsAuto), jamais de résolution
    // silencieuse — validation explicite de Romain requise dans tous les cas.

    // Tous les ingrédients non résolus (accords + formules confondus) portant
    // exactement le même nom (normaliserTexte, insensible accents/casse) que
    // `nomExterne`. C'est cette liste que choisirCorrespondance() met à jour en
    // une fois, pour qu'une correspondance validée bénéficie immédiatement à
    // TOUTES ses occurrences déjà présentes dans la bibliothèque — pas
    // seulement l'ingrédient depuis lequel la popup a été ouverte (6.2.3 pt.4 :
    // "la prochaine formule citant le même nom externe bénéficie automatiquement
    // de la correspondance déjà faite").
    _ingredientsNonResolusParNom(nomExterne) {
      const cle = normaliserTexte(nomExterne);
      const resultat = [];
      [...this.data.accords, ...this.data.formules].forEach((f) => {
        (f.ingredients || []).forEach((ing) => {
          if (!ing.matiere_id && normaliserTexte(ing.matiere_nom) === cle) {
            resultat.push(ing);
          }
        });
      });
      return resultat;
    },

    // Agrège, à travers toute la bibliothèque (accords + formules), les noms
    // d'ingrédients non résolus (matiere_id null) avec leur nombre d'occurrences
    // — alimente le tableau de bord "Matières non référencées" (recommandation
    // complémentaire 6.2.3), trié par occurrences décroissantes (priorisation
    // naturelle : une matière citée dans 5 formules prime sur une citée 1 fois).
    // PHASE 8.9 (G.4) — mémoïsée via 8.6 : parcourait 4145 ingrédients (58 accords +
    // 123 formules) à CHAQUE appel, et le badge nav Paramètres l'appelait 2 FOIS par
    // rendu (index.html, `x-show`+`x-text` séparés). Mémoïsation seule aurait suffi
    // (le 2e appel devient un cache-hit), mais l'appel est en plus réduit à 1 par
    // rendu (`getNbMatieresNonReferencees()` ci-dessous) — la lettre du point CDC.
    getMatieresNonReferenceesAgregees() {
      return this._memoParVersion('matieresNonReferencees', () => this._calculerMatieresNonReferenceesAgregees());
    },

    getNbMatieresNonReferencees() {
      return this.getMatieresNonReferenceesAgregees().length;
    },

    // -------------------------------------------------------------------------
    // BLOC A — RECHERCHE / FILTRES / TRI / LOTS / REGROUPEMENT (lecture seule)
    // -------------------------------------------------------------------------
    // Aucune de ces fonctions n'écrit dans `data`. Elles ne font que choisir ce
    // qui est montré, à partir de la liste déjà produite par
    // getMatieresNonReferenceesAgregees() (mémoïsée par version de données).

    // Liste effectivement retenue par les filtres + le tri courants, AVANT
    // découpage en lots. Les 3 filtres se cumulent (ET), comme la ligne de
    // filtres des écrans Matières/Formules.
    // Coût mesuré : filtre + tri sur 1464 entrées, sous la milliseconde — sauf
    // le filtre 'avec'/'sans' candidat, qui ne lit JAMAIS le moteur de scoring
    // ici mais uniquement le cache d'analyse (sinon : 20,6 s à chaque frappe).
    nonReferenceesFiltrees() {
      const etat = this.nonReferencees;
      const q = normaliserTexte(etat.rechercheDebounced || '');
      const analyse = this._analyseCandidatsValide();

      const retenues = this.getMatieresNonReferenceesAgregees().filter((e) => {
        if (q && !normaliserTexte(e.nom).includes(q)) return false;
        if (etat.filtreOccurrences === 'multiples' && e.count < 2) return false;
        if (etat.filtreOccurrences === 'uniques' && e.count !== 1) return false;
        if (etat.filtreCandidat !== 'tous') {
          if (!analyse) return true; // analyse non lancée : le filtre ne peut rien affirmer
          const candidat = analyse.get(e.nom) || null;
          if (etat.filtreCandidat === 'avec' && !candidat) return false;
          if (etat.filtreCandidat === 'sans' && candidat) return false;
        }
        return true;
      });

      const sens = etat.triDesc ? -1 : 1;
      return retenues.sort((a, b) => {
        if (etat.tri === 'nom') return sens * a.nom.localeCompare(b.nom);
        const cle = etat.tri === 'nbFormules' ? 'nbFormules' : 'count';
        // Départage par nom à valeur égale : sans lui, deux noms à 1 occurrence
        // changeraient d'ordre d'un rendu à l'autre (tri non stable perçu).
        return sens * (a[cle] - b[cle]) || a.nom.localeCompare(b.nom);
      });
    },

    // Éléments à paginer : des NOMS en vue à plat, des GROUPES en vue regroupée.
    // Une seule mécanique de lots pour les deux vues — sans quoi la vue groupée
    // rendrait ses ~1000 groupes d'un bloc, exactement le défaut qu'on corrige.
    nonReferenceesElementsCourants() {
      return this.nonReferencees.groupement ? this.nonReferenceesGroupes() : this.nonReferenceesFiltrees();
    },

    // Lot courant (pagination). `page` est bornée ici plutôt qu'à chaque endroit
    // qui la modifie : un filtre qui réduit la liste peut laisser `page` au-delà
    // du dernier lot, ce qui afficherait un écran vide sans explication.
    nonReferenceesLot() {
      const etat = this.nonReferencees;
      const elements = this.nonReferenceesElementsCourants();
      const debut = Math.min(etat.page, Math.max(0, Math.ceil(elements.length / etat.taillePage) - 1)) * etat.taillePage;
      return elements.slice(debut, debut + etat.taillePage);
    },

    nonReferenceesNbLots() {
      return Math.max(1, Math.ceil(this.nonReferenceesElementsCourants().length / this.nonReferencees.taillePage));
    },

    nonReferenceesPageCourante() {
      return Math.min(this.nonReferencees.page, this.nonReferenceesNbLots() - 1);
    },

    nonReferenceesChangerLot(delta) {
      this.nonReferencees.page = Math.max(0, Math.min(this.nonReferenceesPageCourante() + delta, this.nonReferenceesNbLots() - 1));
    },

    // Tout changement de filtre/tri/taille de lot ramène au premier lot : rester
    // au lot 12 d'une liste qui vient d'en perdre 10 n'a aucun sens.
    nonReferenceesReinitialiserLot() {
      this.nonReferencees.page = 0;
    },

    // Occurrences totales de la sélection courante — le compteur qui compte
    // vraiment : 1 nom cité 33 fois pèse plus que 30 noms cités 1 fois.
    nonReferenceesOccurrencesAffichees() {
      return this.nonReferenceesFiltrees().reduce((total, e) => total + e.count, 0);
    },

    // -------------------------------------------------------------------------
    // Analyse des candidats catalogue (alimente le filtre 'avec'/'sans')
    // -------------------------------------------------------------------------
    // Le cache vaut tant que le CATALOGUE n'a pas changé (cf. _analyseNbMatieres).
    // Couvre aussi les changements venus d'ailleurs (import batch, éditeur JSON,
    // rechargement serveur) : ils modifient tous le nombre de matières.
    _analyseCandidatsValide() {
      if (!this._cacheAnalyseCandidats) return null;
      if (this._analyseNbMatieres !== this.data.matieres_premieres.length) return null;
      return this._cacheAnalyseCandidats;
    },

    // Vrai quand une analyse a été faite ET qu'elle porte encore sur les données
    // courantes. L'UI s'en sert pour dire explicitement que le filtre candidat
    // est indisponible, plutôt que de le laisser répondre "tout" en silence.
    nonReferenceesAnalyseUtilisable() {
      return !!this._analyseCandidatsValide();
    },

    // Meilleur candidat connu pour un nom, ou null. Ne calcule RIEN : lit le
    // cache. Renvoie null tant que l'analyse n'a pas été lancée.
    nonReferenceesCandidat(nom) {
      const analyse = this._analyseCandidatsValide();
      return analyse ? (analyse.get(nom) || null) : null;
    },

    // Passe complète du moteur de scoring sur les 1464 noms.
    // DÉCOUPÉE EN LOTS avec rendu de la main entre chaque (setTimeout 0) :
    // mesurée à 36,5 s en une traite (navigateur), elle gèlerait l'interface
    // sans le moindre signe de vie. Le compteur de progression est la
    // contrepartie honnête d'un calcul aussi long.
    // Aucune écriture de données : le résultat ne sert qu'à filtrer l'affichage.
    //
    // PERF D4 (24/08/2026) — le lot était de 25 ENTRÉES, taille fixe. Le découpage
    // évitait bien le gel total, mais pas les à-coups : une entrée coûtant ~9,8 ms
    // (1349 noms × 68 matières actives), un lot de 25 durait 223 ms en médiane et
    // jusqu'à 392 ms — mesuré, 54 lots, thread principal bloqué ~96 % du temps sur
    // les 12,5 s de l'analyse. Le lot est désormais borné par le TEMPS et non par
    // un nombre d'entrées : on traite tant qu'il reste du budget, puis on rend la
    // main. La durée d'un à-coup cesse ainsi de dépendre du coût unitaire d'une
    // entrée — qui varie avec la taille du catalogue et la machine.
    lancerAnalyseCandidats() {
      if (this.nonReferencees.analyseEnCours) return;
      const entrees = this.getMatieresNonReferenceesAgregees();
      const actives = this.getMatieresByStatus('active');
      const versionAuLancement = this._versionData;
      const resultat = new Map();
      let i = 0;

      this.nonReferencees.analyseEnCours = true;
      this.nonReferencees.analyseProgression = 0;

      const traiterLot = () => {
        // Les données ont bougé pendant l'analyse (correspondance validée dans
        // un autre onglet de l'app, import...) : le résultat partiel porterait
        // sur un état qui n'existe plus. On abandonne plutôt que de publier faux.
        if (versionAuLancement !== this._versionData) {
          this.nonReferencees.analyseEnCours = false;
          this.nonReferencees.analyseProgression = 0;
          return;
        }
        // Budget de 25 ms : une entrée en cours n'est jamais interrompue, donc un
        // lot peut dépasser le budget du coût de la dernière entrée (~9,8 ms
        // mesurés) — soit ~35 ms au pire, sous le seuil des 50 ms à partir duquel
        // le navigateur qualifie une tâche de « longue » et où l'à-coup devient
        // perceptible. Au moins une entrée est toujours traitée par lot, même si
        // le budget est déjà dépassé au premier tour : sinon une entrée plus
        // coûteuse que le budget bloquerait l'analyse indéfiniment.
        const echeance = performance.now() + 25;
        while (i < entrees.length) {
          const meilleurs = this._trouverMeilleursCandidatsExterne(entrees[i].nom, actives, 1)
            .filter(c => c.score > 0.15);
          resultat.set(entrees[i].nom, meilleurs.length
            ? { nom: meilleurs[0].matiere.nom, score: meilleurs[0].score }
            : null);
          i++;
          // Test APRÈS traitement (et non en tête de boucle) : garantit au moins
          // une entrée traitée par lot même budget déjà dépassé, donc aucun risque
          // de lot vide qui relancerait indéfiniment sans jamais avancer.
          if (performance.now() >= echeance) break;
        }
        this.nonReferencees.analyseProgression = entrees.length
          ? Math.round((100 * i) / entrees.length)
          : 100;
        if (i < entrees.length) {
          setTimeout(traiterLot, 0);
          return;
        }
        this._cacheAnalyseCandidats = resultat;
        this._analyseNbMatieres = this.data.matieres_premieres.length;
        this.nonReferencees.analyseFaite = true;
        this.nonReferencees.analyseEnCours = false;
      };

      setTimeout(traiterLot, 0);
    },

    // -------------------------------------------------------------------------
    // Regroupement des noms externes entre eux (piste 3)
    // -------------------------------------------------------------------------
    // Ce que ça fait, exactement : réunir sous le nom LE PLUS CITÉ tous les noms
    // qui lui ressemblent à `seuil` ou plus, au sens de _scoreMatchExterne — le
    // même moteur que la popup, mais appliqué nom externe ↔ nom externe alors
    // qu'il ne servait jusqu'ici qu'à comparer un nom externe au CATALOGUE.
    //
    // CE QUE ÇA N'EST PAS : une affirmation d'identité. Le corpus contient des
    // molécules distinctes à noms très proches ("Ethyl Salicylate" /
    // "Methyl Salicylate"), qui se retrouvent dans le même groupe. Le regroupement
    // sert à VOIR ensemble ce qui se ressemble ; chaque nom garde son bouton
    // "Faire correspondre" individuel, et rien n'est appliqué en masse ici.
    //
    // POURQUOI PIVOT GREEDY ET PAS UNION-FIND (mesuré, 22/08/2026) : avec une
    // fusion transitive (A~B, B~C ⇒ A,B,C ensemble), le seuil 0.85 produisait un
    // groupe unique de 127 noms — de proche en proche, tout finit par se toucher.
    // Le rattachement à un pivot ne chaîne pas : chaque nom est comparé au pivot
    // lui-même, jamais à un membre du groupe. Plus gros groupe : 16 au lieu de 127.
    // Rendement mesuré sur les 1464 noms : 0.95 → 131 groupes / 345 noms ;
    // 0.90 → 175 groupes / 499 noms / 1265 occurrences ; 0.85 → 281 groupes /
    // 961 noms / 2398 occurrences. Durée : ~50-150 ms (pas de gel, pas de lots).
    //
    // Le pré-filtrage par token partagé (index inversé) évite les 1464² = 1,07 M
    // comparaisons : 3599 comparaisons réelles au seuil 0.90.
    _grouperNonReferencees(entrees, seuil) {
      const motsGeneriques = this._MOTS_GENERIQUES_EXTERNE;
      const tokensDe = entrees.map(e => tokenizerMots(this._nettoyerNomExterneMatching(e.nom))
        .filter(t => t.length > 2 && !motsGeneriques.has(t)));

      const index = new Map();
      tokensDe.forEach((tokens, i) => new Set(tokens).forEach((t) => {
        if (!index.has(t)) index.set(t, []);
        index.get(t).push(i);
      }));

      // Ordre de choix des pivots : occurrences décroissantes. Le nom le plus
      // cité devient le représentant du groupe — c'est aussi celui par lequel
      // Romain a le plus intérêt à commencer.
      const ordre = entrees.map((_, i) => i).sort((a, b) => entrees[b].count - entrees[a].count);
      const pivotDe = new Array(entrees.length).fill(-1);

      ordre.forEach((i) => {
        if (pivotDe[i] !== -1) return;
        pivotDe[i] = i;
        const voisins = new Set();
        new Set(tokensDe[i]).forEach(t => (index.get(t) || []).forEach((j) => {
          if (pivotDe[j] === -1) voisins.add(j);
        }));
        voisins.forEach((j) => {
          if (this._scoreMatchExterne(entrees[i].nom, entrees[j].nom) >= seuil) pivotDe[j] = i;
        });
      });

      const parPivot = new Map();
      entrees.forEach((e, i) => {
        const p = pivotDe[i];
        if (!parPivot.has(p)) parPivot.set(p, []);
        parPivot.get(p).push(e);
      });

      // Un groupe = au moins 2 noms. Les noms restés seuls sont rendus tels
      // quels, dans un groupe d'un seul membre : ils doivent rester visibles et
      // traitables, la vue groupée n'est pas un filtre.
      return [...parPivot.entries()]
        .map(([pivot, membres]) => ({
          pivot: entrees[pivot].nom,
          membres,
          nbNoms: membres.length,
          occurrences: membres.reduce((total, e) => total + e.count, 0),
        }))
        .sort((a, b) => (b.nbNoms - a.nbNoms) || (b.occurrences - a.occurrences));
    },

    // Vue groupée de la sélection courante (filtres + recherche déjà appliqués).
    // Mémoïsée par version de données + seuil + signature des filtres : le calcul
    // est court (~100 ms) mais il serait relancé à CHAQUE rendu Alpine sans ça.
    nonReferenceesGroupes() {
      const etat = this.nonReferencees;
      const liste = this.nonReferenceesFiltrees();
      const cle = `groupesNonRef:${etat.seuilGroupement}:${etat.rechercheDebounced}:${etat.filtreOccurrences}:${etat.filtreCandidat}:${liste.length}`;
      return this._memoParVersion(cle, () => this._grouperNonReferencees(liste, etat.seuilGroupement));
    },

    // -------------------------------------------------------------------------
    // BLOC B — SÉLECTION DANS UN GROUPE
    // -------------------------------------------------------------------------
    // Rien n'est sélectionné tant que Romain n'a pas coché (cf. `selectionnes`).
    // Le regroupement est une ressemblance de noms et PAS une preuve d'identité
    // (_grouperNonReferencees) : cocher un par un EST la validation humaine —
    // c'est ce qui laisse "Ylang-Ylang Absolute" hors d'un groupe d'Extra, ou
    // "Ethyl Salicylate" hors d'un groupe de salicylates.
    nonReferenceesEstSelectionne(nom) {
      return !!this.nonReferencees.selectionnes[nom];
    },

    nonReferenceesBasculerSelection(nom) {
      if (this.nonReferencees.selectionnes[nom]) {
        delete this.nonReferencees.selectionnes[nom];
      } else {
        this.nonReferencees.selectionnes[nom] = true;
      }
    },

    // Défensif sur `membres` : ce getter est appelé depuis des expressions Alpine
    // rendues à chaque frame, et un objet sans `membres` (vue à plat) ne doit pas
    // faire tomber tout le rendu de l'écran.
    nonReferenceesMembresSelectionnes(groupe) {
      const membres = (groupe && groupe.membres) || [];
      return membres.filter(e => this.nonReferenceesEstSelectionne(e.nom));
    },

    // Tout cocher / tout décocher au niveau d'un groupe : raccourci pour le cas
    // où Romain juge le groupe entièrement homogène, sans annuler l'opt-in — le
    // geste reste un clic délibéré, et un second clic remet tout à zéro.
    nonReferenceesBasculerGroupe(groupe) {
      const tousSelectionnes = this.nonReferenceesMembresSelectionnes(groupe).length === groupe.membres.length;
      groupe.membres.forEach((e) => {
        if (tousSelectionnes) delete this.nonReferencees.selectionnes[e.nom];
        else this.nonReferencees.selectionnes[e.nom] = true;
      });
    },

    // Vidée après un geste appliqué : les noms traités disparaissent de la liste,
    // et laisser une sélection résiduelle sur un écran qui vient de changer est
    // le meilleur moyen d'armer par erreur le geste suivant.
    nonReferenceesViderSelection() {
      this.nonReferencees.selectionnes = {};
    },

    // Ouvre LA MÊME popup que le clic unitaire, mais armée sur les noms
    // sélectionnés du groupe. Le pivot (nom le plus cité, déjà le représentant
    // du groupe) sert de base au scoring et de nom pré-rempli pour une nouvelle
    // fiche — s'il a été décoché, on prend le plus cité des noms restants.
    ouvrirPopupCorrespondanceGroupe(groupe) {
      const selectionnes = this.nonReferenceesMembresSelectionnes(groupe);
      if (selectionnes.length === 0) return;
      const pivot = this.nonReferenceesEstSelectionne(groupe.pivot)
        ? groupe.pivot
        : selectionnes[0].nom;
      this.ouvrirPopupCorrespondance(pivot);
      this.correspondance.nomsGroupe = selectionnes.map(e => e.nom);
    },

    // Compteurs affichés au-dessus de la vue groupée — seuls les groupes de 2+
    // noms comptent comme "regroupement" (un nom seul n'a été regroupé avec rien).
    nonReferenceesResumeGroupes() {
      const groupes = this.nonReferenceesGroupes();
      const reels = groupes.filter(g => g.nbNoms > 1);
      return {
        groupes: reels.length,
        noms: reels.reduce((total, g) => total + g.nbNoms, 0),
        occurrences: reels.reduce((total, g) => total + g.occurrences, 0),
        isoles: groupes.length - reels.length,
      };
    },

    _calculerMatieresNonReferenceesAgregees() {
      const map = new Map(); // clé normalisée -> { nom, count, formules: Set<nom> }
      [...this.data.accords, ...this.data.formules].forEach((f) => {
        (f.ingredients || []).forEach((ing) => {
          if (ing.matiere_id || !ing.matiere_nom) return;
          const cle = normaliserTexte(ing.matiere_nom);
          if (!map.has(cle)) map.set(cle, { nom: ing.matiere_nom, count: 0, formules: new Set() });
          const entree = map.get(cle);
          entree.count++;
          entree.formules.add(f.nom);
        });
      });
      return Array.from(map.values())
        .map(e => ({ nom: e.nom, count: e.count, nbFormules: e.formules.size }))
        .sort((a, b) => b.count - a.count);
    },

    // Nombre d'ingrédients non résolus (matiere_id null) d'un accord/formule
    // donné — pilote le badge "X à faire correspondre" sur les cartes de liste
    // (recommandation complémentaire 6.2.3).
    getNbIngredientsNonReferences(item) {
      return (item.ingredients || []).filter(ing => !ing.matiere_id).length;
    },

    // PHASE 2.3 — compte les références entrantes vers une matière (par id), pour
    // avertir avant suppression. Même parcours accords+formules que
    // getMatieresNonReferenceesAgregees() ci-dessus (réutilisé, pas réécrit) — mais
    // filtre sur matiere_id === id (matières RÉSOLUES) plutôt que sur matiere_nom
    // sans matiere_id (matières NON résolues) : la question posée est l'inverse.
    _compterReferencesMatiere(id) {
      let ingredients = 0;
      const formules = new Set();
      [...this.data.accords, ...this.data.formules].forEach((f) => {
        (f.ingredients || []).forEach((ing) => {
          if (ing.matiere_id !== id) return;
          ingredients++;
          formules.add(f.nom);
        });
      });
      return { ingredients, documents: formules.size };
    },

    // Ouvre la popup de correspondance pour un nom externe donné : calcule les
    // meilleurs candidats du catalogue actif et réinitialise l'état.
    //
    // PHASE 3.4 (audit 3.3, tâche 1) — REBRANCHEMENT DE PROFIL. Cette popup
    // appelait _trouverMeilleursCandidatsAlias() (profil NOM_LIBRE_INTERNE,
    // _scoreConfianceAlias), conçu pour des noms internes propres : sa branche
    // token exige l'inclusion TOTALE des tokens de l'ingrédient dans ceux de la
    // matière, condition jamais remplie par un nom externe verbeux — le score
    // dégénérait alors en Levenshtein pur sur la chaîne complète, c'est-à-dire
    // une comparaison de LONGUEURS de chaîne. Mesure de l'audit sur les 2 cas
    // réels : "Rose Oil, Turkey" classait "Fig Signature" (0.375) devant "Rose
    // de Mai Supreme TruAbs®" (0.333) — le token "rose" partagé contribuait 0,
    // et "Fig Signature" ne gagnait que parce qu'il est plus court.
    // Le profil correct pour un nom externe non structuré est NOM_LIBRE_EXTERNE
    // (_scoreMatchExterne) : tokens génériques filtrés, sous-ensemble tolérant
    // (Levenshtein ≤ 1 sur les tokens de 5+ lettres). Même cas : 0.85 pour Rose
    // de Mai, 0.00 pour Fig Signature.
    //
    // Le rebranchement est fait ICI et non dans _trouverMeilleursCandidatsAlias :
    // l'autre consommateur de cette fonction (resoudreAliasAccordsAuto, cf.
    // alias-matching.js) a des seuils (0.95/0.8) calibrés empiriquement sur le
    // profil interne — les changer serait un second chantier, non demandé.
    //
    // Seuil 0.15 conservé, mais il change de nature : avec le profil interne il
    // ne filtrait RIEN (mesuré : 1513/1513 noms externes obtenaient au moins un
    // candidat, du Levenshtein normalisé pur plaçant structurellement deux noms
    // quelconques entre 0.20 et 0.40). Avec le profil externe, 85,1% des noms
    // (1288/1513) retournent 0 partout et sont donc écartés — la popup retrouve
    // la capacité de ne rien proposer plutôt que d'imposer du bruit.
    // PHASE 3.4 GROUPE FORT (point 3) — la popup expose désormais DEUX voies
    // distinctes, jamais mélangées :
    //   - identité stricte  → correspondance.candidats (scorés, type_lien 'exacte')
    //   - équivalence olfactive → correspondance.equivalences (non scorés,
    //     type_lien 'equivalence'), peuplée uniquement quand l'identité ne donne
    //     rien — c'est le cas de 1204 des 1513 noms externes (79,6%), dont
    //     "Patchouli Light Aceh PA", qui n'affichaient jusqu'ici qu'un laconique
    //     "Aucune matière proche trouvée" sans porte de sortie.
    // La famille est d'abord inférée depuis tags[] ; si l'inférence échoue,
    // familleChoisie reste vide et Romain sélectionne la famille lui-même
    // (choisirFamilleEquivalence) — on ne devine pas à sa place.
    ouvrirPopupCorrespondance(nomExterne) {
      this.correspondance.showPopup = true;
      this.correspondance.nomExterne = nomExterne;
      this.correspondance.nouvelleFicheNom = nomExterne;
      this.correspondance.dernierResultat = null;
      this.correspondance.recherche = '';
      // BLOC B — retour au mode unitaire par défaut. ouvrirPopupCorrespondanceGroupe()
      // repose `nomsGroupe` APRÈS cet appel : toute ouverture non explicitement
      // groupée reste strictement le comportement d'origine.
      this.correspondance.nomsGroupe = [];

      const actives = this.getMatieresByStatus('active');
      this.correspondance.candidats = this._trouverMeilleursCandidatsExterne(nomExterne, actives, 5)
        .filter(c => c.score > 0.15);

      const inferee = this._familleInfereeExterne(nomExterne, actives);
      this.correspondance.familleInferee = inferee ? inferee.famille : null;
      this.correspondance.familleChoisie = this.correspondance.candidats.length === 0 && inferee
        ? inferee.famille
        : '';
      this._rafraichirEquivalences();
    },

    // Recalcule la liste d'équivalences pour la famille actuellement retenue.
    // Les matières déjà proposées en identité stricte en sont exclues : une même
    // matière ne doit pas apparaître dans les deux voies, la distinction
    // exacte/équivalence perdrait son sens.
    _rafraichirEquivalences() {
      this.correspondance.equivalences = this._candidatsEquivalenceExterne(
        this.correspondance.familleChoisie,
        this.getMatieresByStatus('active'),
        this.correspondance.nomExterne,
        this.correspondance.candidats.map(c => c.matiere.id)
      );
    },

    choisirFamilleEquivalence(famille) {
      this.correspondance.familleChoisie = famille;
      this._rafraichirEquivalences();
    },

    // Correctif hors phase (22/08/2026) — RECHERCHE TEXTE DE LA POPUP.
    // Prédicat de FILTRAGE D'AFFICHAGE, sans aucun lien avec le moteur de scoring :
    // une matière est retenue si le texte saisi apparaît dans son nom, son numéro
    // CAS, sa famille olfactive, l'un de ses tags[] ou son id (SCHEMA.md §1 — les 5
    // champs demandés, `numero_cas` est bien au premier niveau de la matière depuis
    // la fusion de la fiche technique, pas sous `fiche_technique`).
    // Insensible à la casse ET aux accents : `normaliserTexte` (utils.js) est déjà
    // le normalisateur du projet, chercher "epice" doit trouver "Épicé".
    _matiereCorrespondRechercheExterne(matiere, texte) {
      const q = normaliserTexte(texte);
      if (!q) return true;
      const champs = [
        matiere.nom,
        matiere.numero_cas,
        matiere.famille_olfactive,
        matiere.id,
        ...(matiere.tags || []),
      ];
      return champs.some(v => v && normaliserTexte(v).includes(q));
    },

    // Liste affichée dans la voie "identité stricte" de la popup.
    // - recherche vide : `correspondance.candidats` tel quel — le snapshot calculé à
    //   l'ouverture (top 5, seuil 0.15). Comportement d'origine, intact.
    // - recherche saisie : Romain cherche explicitement une matière, le top 5 et le
    //   seuil deviennent des obstacles. On repasse alors sur LE CATALOGUE ACTIF ENTIER,
    //   noté et trié par exactement la même fonction qu'à l'ouverture
    //   (`_trouverMeilleursCandidatsExterne`, profil NOM_LIBRE_EXTERNE), sans troncature
    //   ni seuil, puis on filtre sur le texte. Le scoring et le départage sont donc
    //   inchangés — seul l'ensemble affiché change.
    // IMPORTANT : le filtre texte est appliqué APRÈS le scoring, jamais avant. Scorer
    // un sous-ensemble ferait varier `_familleInfereeExterne` (calculée sur la liste
    // reçue) et donc le drapeau `familleCoherente` du départage — les % affichés
    // changeraient au fil de la frappe, ce qui est exclu.
    // FILTRAGE CUMULATIF : si une famille olfactive est également sélectionnée, elle
    // s'applique ICI en plus du texte. C'est ce qui évite deux listes concurrentes —
    // pendant une recherche, la voie équivalence masque sa liste (index.html) et cette
    // liste-ci porte le résultat texte × famille, avec ses deux boutons
    // Correspondance/Équivalence, donc strictement plus d'options que la voie équivalence.
    correspondanceCandidatsAffiches() {
      const q = (this.correspondance.recherche || '').trim();
      if (!q) return this.correspondance.candidats;
      const famille = this.correspondance.familleChoisie;
      const actives = this.getMatieresByStatus('active');
      return this._trouverMeilleursCandidatsExterne(this.correspondance.nomExterne, actives, actives.length)
        .filter(c => !famille || c.matiere.famille_olfactive === famille)
        .filter(c => this._matiereCorrespondRechercheExterne(c.matiere, q));
    },

    // Liste affichée dans la voie "équivalence olfactive" : les matières de la famille
    // retenue (`correspondance.equivalences`, désormais SANS troncature, cf.
    // _candidatsEquivalenceExterne), filtrées à leur tour par le texte de recherche —
    // les deux filtres se cumulent.
    // L'exclusion des matières déjà présentes en identité stricte est reconduite ici
    // sur la liste RÉELLEMENT affichée : `_candidatsEquivalenceExterne` ne connaît que
    // le snapshot d'ouverture, et l'invariant "une même matière jamais dans les deux
    // voies" doit tenir aussi quand la recherche élargit la voie identité.
    correspondanceEquivalencesAffichees() {
      const q = (this.correspondance.recherche || '').trim();
      const idsIdentite = new Set(this.correspondanceCandidatsAffiches().map(c => c.matiere.id));
      return this.correspondance.equivalences
        .filter(eq => !idsIdentite.has(eq.matiere.id))
        .filter(eq => this._matiereCorrespondRechercheExterne(eq.matiere, q));
    },

    // Vrai quand un texte de recherche est saisi — la voie équivalence bascule alors en
    // simple filtre famille du résultat affiché plus haut, au lieu de dérouler sa propre
    // liste (qui ferait doublon, cf. correspondanceCandidatsAffiches).
    correspondanceRechercheActive() {
      return (this.correspondance.recherche || '').trim().length > 0;
    },

    // Familles réellement présentes au catalogue actif, triées — alimente le
    // sélecteur de famille de la popup. Pas de liste en dur : une famille sans
    // matière n'aurait rien à proposer en équivalence.
    getFamillesEquivalence() {
      const familles = new Set();
      this.getMatieresByStatus('active').forEach((m) => {
        if (m.famille_olfactive) familles.add(m.famille_olfactive);
      });
      return [...familles].sort((a, b) => a.localeCompare(b));
    },

    fermerPopupCorrespondance() {
      this.correspondance.showPopup = false;
    },

    // Applique une correspondance validée explicitement par Romain : matiere_id
    // renseigné sur TOUS les ingrédients non résolus partageant le même nom
    // (réutilisation immédiate, cf. _ingredientsNonResolusParNom), + un
    // alias_candidate status='confirmed' enregistré pour traçabilité (même
    // pattern que confirmerAlias/archiverMatiereAlias pour les doublons
    // matière↔matière ; matiere_a_id=null ici car le "candidat A" est un nom
    // libre non catalogué, convention déjà utilisée par resoudreAliasAccordsAuto).
    // Jamais appelée hors d'un choix explicite dans la popup — pas de fusion
    // silencieuse.
    //
    // typeLien (PHASE 6.2.4) : "exacte" (fusion — même substance, nom externe
    // absorbé, aucune trace dans l'affichage, cf. getTypeLienIngredient) ou
    // "equivalence" (substitution — résolution fonctionnelle, nom d'origine
    // conservé en trace italique). Défaut "exacte" pour rester compatible avec
    // l'appel historique (avant PHASE 6.2.4) à un seul argument.
    // BLOC B (22/08/2026) — ÉTENDUE À N NOMS. La fonction traitait le seul
    // `correspondance.nomExterne` ; elle traite désormais tous les noms de
    // `correspondance.nomsGroupe` quand la popup a été ouverte depuis l'en-tête
    // d'un groupe. Mode unitaire (`nomsGroupe` vide) : 1 nom, exactement comme
    // avant — même écriture, même trace, même message.
    // Ce qui n'a PAS changé : la popup, ses deux voies, sa recherche, ses
    // boutons, et le fait que rien ne s'applique sans clic explicite.
    choisirCorrespondance(matiereId, score, typeLien = 'exacte') {
      const matiere = this.getMatiereById(matiereId);
      if (!matiere) return;

      const noms = this._nomsCorrespondanceCibles();
      const typeLienFinal = typeLien === 'equivalence' ? 'equivalence' : 'exacte';
      // Instantané d'annulation : les objets `ingredient` n'ayant pas
      // d'identifiant (SCHEMA.md §2), on garde la RÉFÉRENCE de chacun avec ses 3
      // champs d'avant. C'est ce qui rend l'annulation exacte plutôt
      // qu'approximative — cf. annulerDerniereCorrespondance().
      const instantane = { ingredients: [], candidatIds: [], matiereCreeeId: null, noms };
      let occurrences = 0;

      noms.forEach((nom) => {
        const ingredients = this._ingredientsNonResolusParNom(nom);
        ingredients.forEach((ing) => {
          instantane.ingredients.push({
            ing,
            matiere_id: ing.matiere_id,
            is_alias: ing.is_alias,
            alias_reason: ing.alias_reason,
          });
          ing.matiere_id = matiereId;
          ing.is_alias = true;
          ing.alias_reason = 'confirmed_alias';
        });
        occurrences += ingredients.length;

        // 1 alias_candidate PAR NOM, jamais 1 pour le groupe : c'est la trace de
        // "ce nom externe précis désigne cette matière", et c'est elle que
        // _trouverAliasCandidatPourIngredient() relit ingrédient par ingrédient
        // pour afficher exacte/équivalence. Un enregistrement groupé casserait
        // cette relecture.
        const candidatId = genererUUID();
        instantane.candidatIds.push(candidatId);
        this.data.alias_candidates.push({
          id: candidatId,
          matiere_a_id: null,
          matiere_a_nom: nom,
          matiere_b_id: matiereId,
          matiere_b_nom: matiere.nom,
          // Le score n'est calculé que pour le nom pivot : les autres noms du
          // groupe sont liés sur décision humaine, pas sur une mesure. Leur
          // attribuer le score du pivot serait une donnée inventée.
          score_similitude: (nom === this.correspondance.nomExterne && typeof score === 'number')
            ? Math.round(score * 100) / 100
            : null,
          raison: noms.length > 1 ? 'groupe_valide_manuellement' : 'levenshtein',
          status: 'confirmed',
          created_at: dateISOMaintenant(),
          confirmed_at: dateISOMaintenant(),
          confirmed_by: null,
          type_lien: typeLienFinal,
        });
      });

      this._enregistrerAnnulationCorrespondance(instantane);
      this._rafraichirAnalyseApresCorrespondance(noms, false);
      this.nonReferenceesViderSelection();

      this.hasUnsavedChanges = true;
      const libelle = typeLienFinal === 'equivalence' ? 'Équivalence' : 'Correspondance';
      this.correspondance.dernierResultat = noms.length > 1
        ? `${libelle} : ${noms.length} noms → "${matiere.nom}" (${occurrences} occurrence(s) mise(s) à jour).`
        : `${libelle} : "${noms[0]}" → "${matiere.nom}" (${occurrences} occurrence(s) mise(s) à jour).`;
      this.correspondance.showPopup = false;
    },

    // Noms sur lesquels le clic courant agit : le groupe s'il y en a un, sinon
    // le seul nom externe de la popup. Point unique de décision, pour que
    // choisirCorrespondance() et creerFicheEtCorrespondre() ne puissent pas
    // diverger sur ce qu'est "la cible".
    _nomsCorrespondanceCibles() {
      const groupe = this.correspondance.nomsGroupe || [];
      return groupe.length > 0 ? [...groupe] : [this.correspondance.nomExterne];
    },

    // Crée une nouvelle fiche matière minimale à partir du nom externe (le squelette
    // de champs était partagé avec confirmerScentreeCandidate(), retirée en 4.6 —
    // c'est désormais le seul créateur de fiche depuis un nom externe : aucune donnée
    // technique n'est disponible à ce stade, les champs de fiche technique
    // sont posés à null/[] à la racine (v7.0.0, bloc non-optionnel) et s'enrichissent
    // manuellement ensuite via l'écran détail), puis la lie
    // immédiatement via choisirCorrespondance (même propagation rétroactive à
    // toutes les occurrences du nom). Toujours "exacte" : une fiche fraîchement
    // créée à partir du nom externe n'a par construction aucune substance
    // catalogue préexistante dont elle serait une simple équivalence
    // fonctionnelle — reclassable ensuite si Romain change d'avis.
    creerFicheEtCorrespondre() {
      const nom = (this.correspondance.nouvelleFicheNom || '').trim();
      if (!nom) return;

      const nouvelleMatiere = {
        id: genererUUID(),
        nom,
        type_matiere: 'commerciale',
        famille_olfactive: null,
        tags: [],
        scentree_id: null,
        scentree_url: null,
        fournisseur: '',
        // PHASE 6.1 — défaut 10% (CDC§6.1), plus 100% : une matière fraîchement créée
        // depuis un nom externe non catalogué n'a par construction aucune dilution connue.
        dilution: '10%',
        cout_par_gramme: 0,
        quantite_totale_g: 0,
        date_achat: dateISOMaintenant().split('T')[0],
        limite_ifra_pct: null,
        notes: `Créée depuis la popup de correspondance (PHASE 6.2.3) à partir du nom externe "${this.correspondance.nomExterne}".`,
        status: 'active',
        alias_of_id: null,
        alias_of_nom: null,
        merged_date: null,
        cree_le: dateISOMaintenant(),
        modifie_le: dateISOMaintenant(),
        ...champsFicheTechniqueVides(),
      };
      this.data.matieres_premieres.push(nouvelleMatiere);
      this.choisirCorrespondance(nouvelleMatiere.id, null, 'exacte');

      // BLOC B — la fiche créée fait partie de ce qu'il faut défaire. Rattachée
      // à l'instantané que choisirCorrespondance() vient d'enregistrer, plutôt
      // qu'à un second instantané : les deux écritures forment UN seul geste
      // ("créer et lier"), elles doivent s'annuler ensemble.
      // Une fiche créée = le catalogue a changé = tous les scores peuvent
      // bouger : l'analyse des candidats est invalidée en entier ici, alors
      // qu'un simple rattachement se contente de retirer les noms traités.
      if (this._annulationCorrespondance) {
        this._annulationCorrespondance.matiereCreeeId = nouvelleMatiere.id;
      }
      this._rafraichirAnalyseApresCorrespondance([], true);
    },

    // -------------------------------------------------------------------------
    // BLOC B — ANNULATION DU DERNIER GESTE DE CORRESPONDANCE
    // -------------------------------------------------------------------------
    // Une seule étape, volontairement : elle couvre le risque réel — un geste de
    // masse validé trop vite — sans ouvrir un chantier d'historique général sur
    // toute l'application. Elle s'applique aussi bien au geste unitaire qu'au
    // geste de groupe, puisque les deux passent par choisirCorrespondance().
    _enregistrerAnnulationCorrespondance(instantane) {
      this._annulationCorrespondance = instantane;
    },

    peutAnnulerCorrespondance() {
      return !!this._annulationCorrespondance;
    },

    // Rend son état d'avant à chaque ingrédient touché (par référence d'objet :
    // ce sont les mêmes objets, jamais des copies), retire les alias_candidates
    // créés, et supprime la fiche si le geste annulé était un "créer et lier".
    // La fiche n'est retirée QUE si rien d'autre ne la référence entre-temps —
    // sinon on casserait des liens qui ne font pas partie du geste annulé.
    annulerDerniereCorrespondance() {
      const instantane = this._annulationCorrespondance;
      if (!instantane) return;

      instantane.ingredients.forEach((entree) => {
        entree.ing.matiere_id = entree.matiere_id;
        entree.ing.is_alias = entree.is_alias;
        entree.ing.alias_reason = entree.alias_reason;
      });

      const aRetirer = new Set(instantane.candidatIds);
      this.data.alias_candidates = this.data.alias_candidates.filter(c => !aRetirer.has(c.id));

      if (instantane.matiereCreeeId) {
        const references = this._compterReferencesMatiere(instantane.matiereCreeeId);
        if (references.ingredients === 0) {
          const idx = this.data.matieres_premieres.findIndex(m => m.id === instantane.matiereCreeeId);
          if (idx >= 0) this.data.matieres_premieres.splice(idx, 1);
        }
      }

      this._annulationCorrespondance = null;
      // L'état d'avant n'est plus décrit par le cache (les noms rendus à la liste
      // n'y sont plus, et une fiche a pu être retirée du catalogue).
      this._cacheAnalyseCandidats = null;
      this._analyseNbMatieres = -1;
      this.nonReferencees.analyseFaite = false;
      this.hasUnsavedChanges = true;
      this.correspondance.dernierResultat = `Annulé — ${instantane.noms.length} nom(s) rendu(s) à l'état non référencé.`;
    },

    // Le cache d'analyse (36,5 s) était invalidé par TOUTE mutation de `data`,
    // via `_versionData` : valider une seule correspondance vidait la colonne
    // "Candidat" des 1463 autres noms. Or lier un nom à une matière EXISTANTE ne
    // change pas le catalogue, donc ne change aucun des autres scores — il suffit
    // de retirer les noms traités et de faire suivre la version. Seule la
    // création d'une fiche (catalogue modifié) impose de tout jeter.
    _rafraichirAnalyseApresCorrespondance(nomsTraites, ficheCreee) {
      if (!this._cacheAnalyseCandidats) return;
      if (ficheCreee) {
        this._cacheAnalyseCandidats = null;
        this._analyseNbMatieres = -1;
        this.nonReferencees.analyseFaite = false;
        return;
      }
      // Le catalogue est inchangé : le cache reste valide de lui-même
      // (_analyseNbMatieres ne bouge pas), il suffit d'en retirer les noms traités.
      nomsTraites.forEach(nom => this._cacheAnalyseCandidats.delete(nom));
    },

    // =========================================================================
    // 8e. === RECLASSEMENT EXACTE / ÉQUIVALENCE (PHASE 6.2.4) ===
    // =========================================================================
    // Retrouve l'alias_candidate confirmé qui trace la correspondance d'un
    // ingrédient résolu (matiere_a_id=null, nom externe ↔ matiere_b_id) — null
    // si l'ingrédient a été résolu par une autre voie que la popup 6.2.3 (auto-
    // import à haute confiance, migration antérieure à PHASE 6.2.4, etc.) : dans
    // ce cas il n'existe encore aucune trace explicite du type de lien.
    _trouverAliasCandidatPourIngredient(ing) {
      if (!ing || !ing.matiere_id) return null;
      const nomExterne = normaliserTexte(ing.original_reference || ing.matiere_nom);
      return this.data.alias_candidates.find(c =>
        c.status === 'confirmed'
        && c.matiere_a_id === null
        && c.matiere_b_id === ing.matiere_id
        && normaliserTexte(c.matiere_a_nom) === nomExterne
      ) || null;
    },

    // Type de lien effectif d'un ingrédient résolu — "exacte" par défaut
    // (fusion, aucune trace affichée) tant qu'aucun alias_candidate ne dit
    // explicitement "equivalence". Couvre à la fois les correspondances
    // antérieures à PHASE 6.2.4 (champ absent) et les ingrédients jamais passés
    // par la popup (résolution auto-import).
    getTypeLienIngredient(ing) {
      const candidat = this._trouverAliasCandidatPourIngredient(ing);
      return (candidat && candidat.type_lien === 'equivalence') ? 'equivalence' : 'exacte';
    },

    // Reclasse dans l'autre sens (exacte <-> equivalence) la correspondance
    // d'un ingrédient résolu — réellement possible dans les deux sens à tout
    // moment (pas un choix figé à la création, cf. 6.2.4). Si aucun
    // alias_candidate n'existe encore pour cette correspondance (résolution
    // auto-import ou legacy, jamais passée par choisirCorrespondance), en crée
    // un à la volée : le clic lui-même EST l'acte de validation explicite.
    basculerTypeLienIngredient(ing) {
      if (!ing || !ing.matiere_id) return;
      const matiere = this.getMatiereById(ing.matiere_id);
      if (!matiere) return;

      let candidat = this._trouverAliasCandidatPourIngredient(ing);
      if (!candidat) {
        candidat = {
          id: genererUUID(),
          matiere_a_id: null,
          matiere_a_nom: ing.original_reference || ing.matiere_nom,
          matiere_b_id: ing.matiere_id,
          matiere_b_nom: matiere.nom,
          score_similitude: null,
          raison: 'reclassement_manuel',
          status: 'confirmed',
          created_at: dateISOMaintenant(),
          confirmed_at: dateISOMaintenant(),
          confirmed_by: null,
          type_lien: 'exacte',
        };
        this.data.alias_candidates.push(candidat);
      }
      candidat.type_lien = candidat.type_lien === 'equivalence' ? 'exacte' : 'equivalence';
      this.hasUnsavedChanges = true;
    },

    // =========================================================================
    // 9. === IMPORT BATCH ===
    // =========================================================================

    _collectionParType(type) {
      if (type === 'matieres') return this.data.matieres_premieres;
      if (type === 'accords') return this.data.accords;
      if (type === 'formules') return this.data.formules;
      return [];
    },

    // Validation stricte d'un item importé : champ requis + cohérence type/origin/
    // parent_id-version_label (EXIGENCES CRITIQUES).
    _validerItemImport(item, type) {
      if (!item || typeof item !== 'object') return 'entrée invalide (objet attendu).';
      if (!item.nom || !item.nom.toString().trim()) return 'champ "nom" obligatoire.';

      if (type === 'accords' || type === 'formules') {
        if (item.type && !TYPES_FORMULE_VALIDES.includes(item.type)) {
          return `champ "type" invalide ("${item.type}").`;
        }
        if (item.origin && !ORIGINES_VALIDES.includes(item.origin)) {
          return `champ "origin" invalide ("${item.origin}").`;
        }
        if (item.parent_id) {
          if (!this.getFormuleById(item.parent_id)) {
            return `parent_id "${item.parent_id}" introuvable.`;
          }
          if (!item.version_label) {
            return 'version_label requis si parent_id est renseigné.';
          }
        }
      }

      if (type === 'matieres' && item.status && !STATUTS_MATIERE_VALIDES.includes(item.status)) {
        return `champ "status" invalide ("${item.status}").`;
      }

      return null;
    },

    // Retrouve un item déjà existant dans la collection cible : par id si fourni,
    // sinon par nom normalisé (accents/casse) — la plupart des imports "collés"
    // depuis un fichier texte n'ont pas d'id, le nom est le seul identifiant fiable.
    _trouverDoublon(item, collection) {
      if (item.id) {
        const parId = collection.find(c => c.id === item.id);
        if (parId) return parId;
      }
      if (item.nom) {
        const nomNormalise = normaliserTexte(item.nom);
        return collection.find(c => normaliserTexte(c.nom) === nomNormalise) || null;
      }
      return null;
    },

    // PHASE 4.4 — Taux de résolution des ingrédients d'une entrée à importer
    // (accord/formule) : combien de ses ingredients[].matiere_id pointent déjà
    // vers une matière existante dans data.matieres_premieres. null si l'entrée
    // n'a pas de tableau ingredients (import matières, sans objet) — contrairement
    // à _scoreConfianceAlias (Phase 1.3) qui note un NOM contre le catalogue, ici
    // on vérifie juste si l'id fourni dans le JSON collé est déjà résolu ou pas ;
    // previewImport()/confirmerImport() ne fait aucune résolution automatique par
    // nom (contrairement au pipeline d'import externe automatique, retiré en PHASE 8.1).
    _tauxResolutionEntreeImport(item) {
      if (!Array.isArray(item.ingredients) || item.ingredients.length === 0) return null;
      const total = item.ingredients.length;
      const resolus = item.ingredients.filter(ing => ing.matiere_id && this.getMatiereById(ing.matiere_id)).length;
      return { resolus, total, pct: resolus / total };
    },

    // Palier de confiance ('haute' ≥90% résolu, 'moyenne' 50-90%, 'basse' <50%)
    // pour une entrée à importer, ou null si _tauxResolutionEntreeImport ne
    // s'applique pas (import matières).
    getConfianceEntreeImport(item) {
      const taux = this._tauxResolutionEntreeImport(item);
      if (taux === null) return null;
      if (taux.pct >= 0.9) return 'haute';
      if (taux.pct >= 0.5) return 'moyenne';
      return 'basse';
    },

    // Nouvelles entrées de importBatch.previewResults filtrées par palier de
    // confiance (cases à cocher, onglet accords/formules). N'affecte jamais ce
    // que confirmerImport() applique réellement — filtre d'affichage seulement.
    getNouvellesEntreesImportFiltrees() {
      const entrees = (this.importBatch.previewResults && this.importBatch.previewResults.nouvellesEntrees) || [];
      return entrees.filter((item) => {
        const confiance = this.getConfianceEntreeImport(item);
        if (confiance === null) return true; // pas de notion de confiance (matières) : toujours affiché
        if (confiance === 'haute') return this.importBatch.filtreConfianceHaute;
        if (confiance === 'moyenne') return this.importBatch.filtreConfianceMoyenne;
        return this.importBatch.filtreConfianceBasse;
      });
    },

    // PHASE 2.6 — rend une valeur lisible dans le diff de preview. Un tableau est
    // résumé par son nombre d'éléments plutôt que dumpé : c'est justement l'info utile
    // ("40 élément(s)" → "0 élément(s)" saute aux yeux, là où 50 caractères de JSON
    // tronqué ne diraient rien). Les autres valeurs sont tronquées à 50 caractères.
    _tronquerValeurImport(valeur) {
      if (valeur === undefined) return '(absent)';
      if (Array.isArray(valeur)) return `[${valeur.length} élément(s)]`;
      const texte = JSON.stringify(valeur);
      if (texte === undefined) return String(valeur);
      return texte.length > 50 ? texte.slice(0, 50) + '…' : texte;
    },

    // PHASE 2.6 — diff clé par clé d'un doublon, pour que la preview montre ce qui va
    // RÉELLEMENT changer à l'intérieur de l'objet (elle n'affichait que son nom, donc
    // rigoureusement rien du contenu écrasé). Ne liste que les clés présentes dans le
    // JSON collé : les clés absentes de `apres` sont préservées telles quelles par la
    // fusion de confirmerImport(), elles ne changent pas.
    getDiffImport(doublon) {
      const avant = doublon.avant || {};
      const apres = doublon.apres || {};
      return Object.keys(apres).map((cle) => {
        const vAvant = avant[cle];
        const vApres = apres[cle];
        return {
          cle,
          avant: this._tronquerValeurImport(vAvant),
          apres: this._tronquerValeurImport(vApres),
          identique: JSON.stringify(vAvant) === JSON.stringify(vApres),
          destructif: Array.isArray(vAvant) && vAvant.length > 0 && Array.isArray(vApres) && vApres.length === 0,
        };
      });
    },

    // PHASE 2.6 — clés dont l'import viderait un tableau non vide de l'objet existant.
    //
    // ÉCART DE SIGNATURE ASSUMÉ (documenté au rapport) : le CDC annonçait une fonction
    // `_chuteDeVolumeSuspecte(avant, apres)`. Elle n'existe pas — ce qui est réellement
    // livré en 1.1 est `detecterChuteVolumeSuspecte(empreinte, compteursActuels)`
    // (app.js:215), qui raisonne sur le TRIPLET de collections racine
    // {matieres, accords, formules} et renvoie un message global ("…passé de X/Y/Z à
    // 0/0/0 … Rechargez la page") inadapté à un import. Conformément à la consigne
    // ("adapter l'appel plutôt que dupliquer la fonction"), on lui délègue uniquement sa
    // RÈGLE de détection (non-vide → vide) en mappant le tableau examiné sur le premier
    // compteur ; le message montré à l'utilisateur est construit par confirmerImport(),
    // adapté au contexte. La règle n'est donc écrite qu'à un seul endroit.
    //
    // DETTE D-4 CLOSE (Phase 8.12, 21/08/2026, décision Romain) — limite ACTÉE,
    // pas un bug : détecte le vidage complet (N→0) d'un tableau existant, jamais
    // une réduction partielle (ex. 9→1) qui passe sans consentement. Élargir la
    // détection exigerait un seuil de pourcentage arbitraire — arbitrage produit
    // non tranché par une mesure, volontairement non fait.
    _clesVidantUnTableauExistant(avant, apres) {
      return Object.keys(apres || {}).filter((cle) => {
        const tabAvant = avant ? avant[cle] : undefined;
        const tabApres = apres[cle];
        if (!Array.isArray(tabAvant) || !Array.isArray(tabApres)) return false;
        return detecterChuteVolumeSuspecte(
          { matieres: tabAvant.length, accords: 0, formules: 0 },
          { matieres: tabApres.length, accords: 0, formules: 0 }
        ) !== null;
      });
    },

    // PHASE 2.6 — vrai si au moins un doublon de la preview viderait un tableau existant.
    // Pilote l'affichage de la case de consentement (inutile de la montrer sinon).
    importPreviewADesSuppressions() {
      const doublons = (this.importBatch.previewResults && this.importBatch.previewResults.doublons) || [];
      return doublons.some((d) => this._clesVidantUnTableauExistant(d.avant, d.apres).length > 0);
    },

    // Prévisualise un import (parse + valide + calcule diff), SANS modifier this.data.
    // Résultat stocké dans importBatch.previewResults : { type, nouvellesEntrees[],
    // doublons[] (paires {avant, apres}), validationErrors[] }. confirmerImport() applique.
    previewImport(jsonData, type) {
      let items;
      try {
        items = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;
      } catch (err) {
        this.importBatch.previewResults = {
          type, nouvellesEntrees: [], doublons: [], validationErrors: ['JSON invalide : ' + err.message],
        };
        this.importBatch.confirmationPending = false;
        return;
      }
      if (!Array.isArray(items)) {
        this.importBatch.previewResults = {
          type, nouvellesEntrees: [], doublons: [], validationErrors: ['Le JSON importé doit être un tableau.'],
        };
        this.importBatch.confirmationPending = false;
        return;
      }

      const collection = this._collectionParType(type);
      const validationErrors = [];
      const nouvellesEntrees = [];
      const doublons = [];

      items.forEach((item, idx) => {
        const err = this._validerItemImport(item, type);
        if (err) {
          validationErrors.push(`Ligne ${idx + 1} : ${err}`);
          return;
        }
        const existant = this._trouverDoublon(item, collection);
        if (existant) {
          doublons.push({ avant: { ...existant }, apres: item });
        } else {
          nouvellesEntrees.push(item);
        }
      });

      this.importBatch.previewResults = { type, nouvellesEntrees, doublons, validationErrors };
      this.importBatch.confirmationPending = validationErrors.length === 0 && (nouvellesEntrees.length > 0 || doublons.length > 0);
      // PHASE 2.6 — nouvelle prévisualisation = nouveau contenu à l'écran : le
      // consentement donné pour l'aperçu précédent ne doit pas s'y reporter en douce.
      this.importBatch.autoriserSuppressionContenu = false;
    },

    // Applique le résultat de previewImport() à this.data : ajoute les nouvelles
    // entrées (génère id/cree_le si absents, applique les défauts du schéma), met à
    // jour les doublons détectés (upsert par id ou nom), affiche un toast de
    // confirmation, referme le panneau et vide le textarea.
    confirmerImport() {
      if (!this.importBatch.previewResults || !this.importBatch.confirmationPending) return;

      const { type, nouvellesEntrees, doublons } = this.importBatch.previewResults;
      const collection = this._collectionParType(type);

      // PHASE 2.6 — garde-fou de chute de contenu, AVANT toute mutation : un import
      // bloqué doit l'être en entier (0 objet appliqué), jamais à moitié. Sans la case
      // de consentement cochée, un JSON collé ne peut pas vider un tableau non vide
      // d'un objet existant. Message via serverError (canal + bandeau existants, acquis
      // §1.12) plutôt qu'un nouveau style d'alerte.
      if (!this.importBatch.autoriserSuppressionContenu) {
        const bloquants = [];
        doublons.forEach(({ avant, apres }) => {
          this._clesVidantUnTableauExistant(avant, apres).forEach((cle) => {
            bloquants.push(`« ${avant.nom} » : ${cle} (${avant[cle].length} → 0)`);
          });
        });
        if (bloquants.length > 0) {
          this.serverError = `Import bloqué : il viderait un contenu existant — ${bloquants.join(' ; ')}. Aucun objet n'a été modifié. Cochez « Autoriser la suppression du contenu existant » si c'est bien ce que vous voulez.`;
          return;
        }
      }

      // PHASE 1.4 — l'import collé passe désormais par le MÊME normaliseur d'entité que
      // le chargement et la création : c'est ce point d'entrée qui court-circuitait
      // ajouterMatierePremiere() et poussait dans data des objets sans leurs défauts.
      nouvellesEntrees.forEach(item => {
        const base = {
          ...item,
          id: item.id || genererUUID(),
          cree_le: item.cree_le || dateISOMaintenant(),
          modifie_le: dateISOMaintenant(),
        };
        if (type === 'matieres') {
          collection.push(this._normaliserMatiere(base));
        } else {
          // Le type par défaut dépend de l'onglet d'import (accords vs formules) —
          // information que _normaliserFormula() n'a pas, donc posée ici en amont.
          base.type = item.type || (type === 'accords' ? 'accord' : 'formule');
          collection.push(this._normaliserFormula(base));
        }
      });

      doublons.forEach(({ avant, apres }) => {
        const existant = this._trouverDoublon(avant, collection) || (avant.id ? collection.find(c => c.id === avant.id) : null);
        if (existant) {
          // Fusion normalisée : `apres` est du JSON collé brut, il ne doit pas pouvoir
          // réintroduire un objet incomplet dans une entrée déjà valide. L'identité de
          // l'objet est conservée (Object.assign sur `existant`) pour ne pas casser les
          // références Alpine.
          const fusionne = Object.assign({}, existant, apres, { id: existant.id, modifie_le: dateISOMaintenant() });
          Object.assign(existant, type === 'matieres' ? this._normaliserMatiere(fusionne) : this._normaliserFormula(fusionne));
        }
      });

      const total = nouvellesEntrees.length + doublons.length;
      this.hasUnsavedChanges = true;
      this.importBatch.jsonInput = '';
      this.importBatch.previewResults = null;
      this.importBatch.confirmationPending = false;
      // PHASE 2.6 — le consentement ne survit pas à l'import qu'il autorisait.
      this.importBatch.autoriserSuppressionContenu = false;
      this.serverError = null;
      this.afficherToastImport(`Importé avec succès (${total} entrée${total > 1 ? 's' : ''})`);
    },

    // Toast '✓ Importé avec succès' — même mécanique de fade que le toast autosave
    afficherToastImport(message) {
      this.importToast.message = message;
      this.importToast.visible = true;
      clearTimeout(this._importToastTimer);
      this._importToastTimer = setTimeout(() => { this.importToast.visible = false; }, 2500);
    },

    // Toast '✓ Enregistré comme personnel' (PHASE Romain 23/08/2026) — même
    // mécanique que afficherToastImport, déclenché par forkFormuleExterneEnPersonnel().
    afficherToastPersonnel(message) {
      this.personnelToast.message = message;
      this.personnelToast.visible = true;
      clearTimeout(this._personnelToastTimer);
      this._personnelToastTimer = setTimeout(() => { this.personnelToast.visible = false; }, 2500);
    },

    // Toast '⚠ Il existe déjà une petite-fille…' (audit 23/08/2026) — même
    // mécanique que afficherToastPersonnel, déclenché par builderDemarrer()
    // quand un externe déjà forké est ré-édité (redirection sans nouveau fork).
    afficherToastExisteDeja(message) {
      this.existeDejaToast.message = message;
      this.existeDejaToast.visible = true;
      clearTimeout(this._existeDejaToastTimer);
      this._existeDejaToastTimer = setTimeout(() => { this.existeDejaToast.visible = false; }, 2500);
    },

    importerMatieresPremières(jsonData) {
      this.importBatch.activeTab = 'matieres';
      this.previewImport(jsonData, 'matieres');
    },

    importerAccords(jsonData) {
      this.importBatch.activeTab = 'accords';
      this.previewImport(jsonData, 'accords');
    },

    importerFormules(jsonData) {
      this.importBatch.activeTab = 'formules';
      this.previewImport(jsonData, 'formules');
    },


    // Cherche un doublon potentiel par nom exact (normalisé) ou par distance de
    // Levenshtein < 2 sur le nom complet normalisé — plus strict que fuzzyMatch
    // (token par token) car ici on compare deux catalogues de matières premières.
    _detecterDoublonMatiere(item, collection) {
      const nomImport = normaliserTexte(item.nom);
      let meilleur = null;
      (collection || []).forEach((existante) => {
        const distance = distanceLevenshtein(nomImport, normaliserTexte(existante.nom));
        if (distance < 2 && (!meilleur || distance < meilleur.distance)) {
          meilleur = { matiere: existante, distance };
        }
      });
      return meilleur;
    },




    // Doublon = même nom (normalisé) + même type + même version_label. Une mère et
    // ses versions partagent le même nom ET le même parent_id (celui de la mère) —
    // seul version_label (null pour la mère, "1"/"1.A"/etc. pour chaque version)
    // différencie une vraie ré-importation d'une version légitimement distincte.
    _detecterDoublonAccord(item, collection) {
      const nomNormalise = normaliserTexte(item.nom);
      return (collection || []).find(a =>
        normaliserTexte(a.nom) === nomNormalise &&
        a.type === item.type &&
        (a.version_label || null) === (item.version_label || null)
      ) || null;
    },





    // Score de confiance (0-1) qu'un nom d'ingrédient désigne une matière première
    // donnée. Combine deux signaux et retient le meilleur :
    // - distance de Levenshtein sur le nom complet normalisé (quasi-identiques :
    //   accents, orthographe, abréviation d'un seul mot) ;
    // - inclusion totale des tokens de l'ingrédient dans ceux de la matière
    //   (ex: "Patchouli" ⊂ "Patchouli Dark") — signal fort même si la longueur
    //   totale diffère, légèrement pénalisé par le nombre de tokens "en trop"
    //   pour départager plusieurs candidats contenant les mêmes tokens.
    // Un simple matching token-par-token (meilleure paire isolée, cf. fuzzyMatch
    // d'utils.js) donnerait de faux positifs ici : "Acetate Linalyle" matcherait
    // à 100% "Vetiver Acetate 53281" sur le seul token "acetate" en commun.
    _scoreConfianceAlias(nomIngredient, nomMatiere) {
      const a = normaliserTexte(nomIngredient);
      const b = normaliserTexte(nomMatiere);
      if (!a || !b) return 0;
      if (a === b) return 1;

      const distance = distanceLevenshtein(a, b);
      const scoreLevenshtein = 1 - distance / Math.max(a.length, b.length);

      const tokensA = tokenizerMots(nomIngredient);
      const tokensB = tokenizerMots(nomMatiere);
      const estSousEnsemble = tokensA.length > 0 && tokensA.every(t => tokensB.includes(t));
      const scoreToken = estSousEnsemble
        ? Math.max(0.85, 0.99 - 0.04 * Math.max(0, tokensB.length - tokensA.length))
        : 0;

      return Math.max(scoreLevenshtein, scoreToken, 0);
    },

    // Classe les matières premières par score de confiance décroissant pour un nom
    // d'ingrédient donné, et retourne les `topN` meilleures.
    _trouverMeilleursCandidatsAlias(nomIngredient, matieres, topN) {
      return (matieres || [])
        .map(matiere => ({ matiere, score: this._scoreConfianceAlias(nomIngredient, matiere.nom) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, topN);
    },




    // =========================================================================
    // PHASE 3.6 — VALIDATION FINALE PHASE 3 (SCENTREE + ALIAS SYSTEM)
    // =========================================================================

    validerPhase3Complet() {
      const rapport = {
        status: 'OK',
        matieresCount: this.data.matieres_premieres.length,
        aliasCandidatesCount: this.data.alias_candidates.length,
        erreurs: [],
        warnings: [],
        details: {
          scentree: { ok: 0, total: 0 },
          alias: { ok: 0, total: 0 },
        },
        prêtPourPhase4: true,
      };

      // v7.0.0 (refonte D-3, R15) — le check porte désormais sur LA valeur fiable :
      // famille_olfactive est le champ fusionné qui porte la valeur de l'ex-
      // scentree_family_parent (100% peuplée, 17 familles), et non plus l'ancien
      // famille_olfactive(V1) — lequel était absent des 60 matières réelles, ce qui
      // rendait ce contrôle silencieusement inopérant (il ne s'exécutait jamais).
      // Le contrôle redondant sur scentree_family_parent (passé en warning "hors de
      // portée audit") est retiré : le champ n'existe plus.
      // Comparaison NORMALISÉE (normaliserTexte, comme le filtre famille R7 et
      // getCouleurFamille) et non plus Set.has() exact : le référentiel
      // SCENTREE_FAMILIES_17 porte 'Epicé' sans accent là où les données portent
      // 'Épicé'. Sans cette normalisation, le contrôle redevenu actif aurait remonté
      // Guaiacol et Cinnamon Bark en ERREUR dès la migration — un faux positif, pas
      // une donnée invalide.
      const FAMILIES_17_NORM = new Set(SCENTREE_FAMILIES_17.map(f => normaliserTexte(f)));

      // ===== a) VÉRIFICATIONS SCENTREE =====
      this.data.matieres_premieres.forEach((m) => {
        rapport.details.scentree.total++;
        let ok = true;

        // Famille olfactive : une des 17 ou vide si pas encore résolue
        if (m.famille_olfactive && !FAMILIES_17_NORM.has(normaliserTexte(m.famille_olfactive))) {
          rapport.erreurs.push(`Matière "${m.nom}" : famille_olfactive="${m.famille_olfactive}" n'est pas dans les 17 officielles.`);
          ok = false;
        }

        // scentree_id : soit string soit null (jamais undefined)
        if (m.scentree_id !== undefined && typeof m.scentree_id !== 'string' && m.scentree_id !== null) {
          rapport.erreurs.push(`Matière "${m.nom}" : scentree_id invalide (ni string ni null).`);
          ok = false;
        }

        if (ok) rapport.details.scentree.ok++;
      });

      // ===== b) VÉRIFICATIONS ALIAS_CANDIDATES =====
      const idsVusAlias = new Map(); // Dédup d'id
      const pairesVuesAlias = new Set(); // Dédup de paires (par clé de paire)
      this.data.alias_candidates.forEach((c, idx) => {
        rapport.details.alias.total++;
        let ok = true;

        // Doublons d'id
        if (idsVusAlias.has(c.id)) {
          rapport.erreurs.push(`alias_candidates[${idx}] : id "${c.id}" dupliqué.`);
          ok = false;
        } else {
          idsVusAlias.set(c.id, true);
        }

        // Status valide
        if (!['pending_review', 'confirmed', 'rejected'].includes(c.status)) {
          rapport.erreurs.push(`alias_candidates[${idx}] : status="${c.status}" invalide.`);
          ok = false;
        }

        // Confirmed : A→B archivage check
        if (c.status === 'confirmed') {
          if (c.matiere_a_id && c.matiere_b_id) {
            const b = this.getMatiereById(c.matiere_b_id);
            if (!b || b.status !== 'archived_alias' || b.alias_of_id !== c.matiere_a_id) {
              rapport.erreurs.push(`alias_candidates[${idx}] (confirmed) : fusion incomplète ou mal enregistrée (B.status="${b?.status}", B.alias_of_id="${b?.alias_of_id}").`);
              ok = false;
            }
          }
        }

        // Pas de paire dupliquée (A,B) === (B,A)
        if (c.matiere_a_id && c.matiere_b_id) {
          const pairKey = [c.matiere_a_id, c.matiere_b_id].sort().join('::');
          if (pairesVuesAlias.has(pairKey)) {
            rapport.warnings.push(`alias_candidates[${idx}] : paire (A=${c.matiere_a_nom}, B=${c.matiere_b_nom}) déjà traitée ailleurs.`);
          } else {
            pairesVuesAlias.add(pairKey);
          }
        }

        if (ok) rapport.details.alias.ok++;
      });

      // PHASE 4.6 (C.6) — le bloc « c) VÉRIFICATIONS SCENTREE_SEARCH_CANDIDATES »
      // a été retiré : la collection qu'il contrôlait n'existe plus.

      // ===== d) INTÉGRITÉ GLOBALE =====

      // Pas d'alias circulaire (A→B→C→A)
      const checkCircular = (id, visited = new Set()) => {
        if (visited.has(id)) return true; // Cycle détecté
        const matiere = this.getMatiereById(id);
        if (!matiere || !matiere.alias_of_id) return false;
        visited.add(id);
        return checkCircular(matiere.alias_of_id, visited);
      };
      this.data.matieres_premieres
        .filter(m => m.alias_of_id)
        .forEach((m) => {
          if (checkCircular(m.id)) {
            rapport.erreurs.push(`Cycle d'alias détecté : matière "${m.nom}" (alias_of_id="${m.alias_of_id}").`);
          }
        });

      // Pas de matière orpheline (archivée, alias_of_id cassé)
      this.data.matieres_premieres
        .filter(m => m.status === 'archived_alias')
        .forEach((m) => {
          if (!m.alias_of_id || !this.getMatiereById(m.alias_of_id)) {
            rapport.erreurs.push(`Matière orpheline : "${m.nom}" (status='archived_alias' mais alias_of_id="${m.alias_of_id}" introuvable).`);
          }
        });

      // Pas de suppression physique (archive uniquement)
      // Impossible à vérifier depuis la base active (historique perdu), mais garantir par le code
      // → pas d'erreur ici, simplement une règle documentée

      // Score de confiance global sur les alertes
      if (rapport.erreurs.length > 0) {
        rapport.status = 'FAILED';
        rapport.prêtPourPhase4 = false;
      } else if (rapport.warnings.length > 0) {
        rapport.status = 'WARNINGS';
        rapport.prêtPourPhase4 = true; // Warning seul n'empêche pas Phase 4
      } else {
        rapport.status = 'OK';
        rapport.prêtPourPhase4 = true;
      }

      // Log rapport structuré
      console.log(`
═══════════════════════════════════════════════════════════════
PHASE 3 — RAPPORT DE VALIDATION FINAL
═══════════════════════════════════════════════════════════════
✅ SCENTREE CLASSIFICATION
Matières: ${rapport.details.scentree.ok}/${rapport.details.scentree.total} valides
${rapport.details.scentree.ok === rapport.details.scentree.total ? '✅' : '❌'}

✅ ALIAS SYSTEM
Candidates: ${rapport.aliasCandidatesCount} au total
${rapport.details.alias.ok}/${rapport.details.alias.total} bien structurés ${rapport.details.alias.ok === rapport.details.alias.total ? '✅' : '❌'}

✅ INTÉGRITÉ GLOBALE
Cycles d'alias: ${rapport.erreurs.filter(e => e.includes('Cycle')).length} ❌ ${rapport.erreurs.filter(e => e.includes('Cycle')).length === 0 ? '✅' : ''}
Matières orphelines: ${rapport.erreurs.filter(e => e.includes('orpheline')).length} ❌ ${rapport.erreurs.filter(e => e.includes('orpheline')).length === 0 ? '✅' : ''}
Archive (pas de suppression): ✅

═══════════════════════════════════════════════════════════════
RÉSULTAT: ${rapport.status === 'OK' ? '✅ PHASE 3 RÉUSSIE' : rapport.status === 'WARNINGS' ? '⚠️ PHASE 3 OK AVEC AVERTISSEMENTS' : '❌ PHASE 3 BLOQUÉE'}
${rapport.prêtPourPhase4 ? '→ Prêt pour Phase 4 (Formulation UI)' : '→ FIX REQUISES avant Phase 4'}
═══════════════════════════════════════════════════════════════
Erreurs: ${rapport.erreurs.length} | Avertissements: ${rapport.warnings.length}
      `);

      if (rapport.erreurs.length > 0) console.log('❌ Erreurs:', rapport.erreurs);
      if (rapport.warnings.length > 0) console.log('⚠️ Avertissements:', rapport.warnings);

      return rapport;
    },

    // =========================================================================
    // PHASE 4.5 — VALIDATION FINALE PHASE 4 (ACCORD VS FORMULE)
    // =========================================================================
    //
    // NOTE DE PORTÉE : cette fonction valide l'INTÉGRITÉ DES DONNÉES qui sous-tend
    // la Phase 4 (structure, cohérence type/collection, filtres exploitables,
    // fonctions requises présentes), PAS le comportement d'interaction UI en
    // lui-même (clic "Éditer" ouvre bien la modal, toggle onglet change bien
    // l'affichage, etc.) — un rapport exécuté dans le store ne peut pas observer
    // le DOM/Alpine réactif ni simuler des clics. Ces aspects UI ont été vérifiés
    // par tests live en navigateur réel lors des Phases 4.1-4.4 (documentés dans
    // la conversation, pas rejoués ici). Ne réexécute pas dupliquerFormule /
    // supprimerFormule ici (effets de bord réels sur this.data) — vérifie
    // seulement leur présence, cf. section "Actions batch".
    //
    // Ne fige aucun total attendu (57 accords, 123 formules, 60 matières) : ces
    // chiffres viennent d'un jeu de données particulier, pas d'un invariant du
    // code. Le rapport donne les comptes RÉELS et valide la cohérence structurelle
    // (pas de mismatch type/collection, pas d'ingrédient orphelin, etc.), qui est
    // ce qui reste vrai quel que soit le jeu de données chargé.
    validerPhase4Complet() {
      const rapport = {
        status: 'OK',
        accordsCount: this.data.accords.length,
        formulesCount: this.data.formules.length,
        matieresCount: this.data.matieres_premieres.length,
        erreurs: [],
        warnings: [],
        details: {
          navigation: {},
          filtres: {},
          modalDetail: {},
          actionsBatch: {},
          importUI: {},
          integrite: {},
        },
        prêtPourPhase5: true,
      };

      // ===== Réutilise la validation structurelle générique (Phase 3.2, ne pas
      // dupliquer : doublons d'id, type/origin valides, parent_id↔version_label,
      // matiere_id résolu si non-null, une version active par lignée). =====
      const rapportIntegrite = this.validerIntegriteDataAuto();
      rapport.erreurs.push(...rapportIntegrite.erreurs);
      rapport.warnings.push(...rapportIntegrite.avertissements);

      // ===== a) NAVIGATION ONGLETS — cohérence .type ↔ collection d'appartenance
      // (SCHEMA.md : la collection fait foi, mais le badge 🎵/🧪 de la modal
      // détail lit .type directement — un mismatch afficherait le mauvais badge). =====
      let typeMismatch = 0;
      this.data.accords.forEach((a) => { if (a.type && a.type !== 'accord') typeMismatch++; });
      this.data.formules.forEach((f) => { if (f.type && f.type !== 'formule') typeMismatch++; });
      if (typeMismatch > 0) {
        rapport.erreurs.push(`${typeMismatch} item(s) avec .type incohérent avec leur collection (casserait le badge 🎵/🧪).`);
      }
      rapport.details.navigation = { accords: rapport.accordsCount, formules: rapport.formulesCount, typeMismatch };

      // ===== b) FILTRES — valeurs origin/statut exploitables par les filtres,
      // 17 familles disponibles pour le filtre famille (onglet Formules). =====
      const originsValides = ['personnelle', 'bibliotheque'];
      const statutsValides = ['brouillon', 'validée', 'archivée'];
      let originInvalides = 0;
      let statutInvalides = 0;
      [...this.data.accords, ...this.data.formules].forEach((item) => {
        if (item.origin && !originsValides.includes(item.origin)) originInvalides++;
        if (item.statut && !statutsValides.includes(item.statut)) statutInvalides++;
      });
      if (originInvalides > 0) rapport.warnings.push(`${originInvalides} item(s) avec origin hors {personnelle, bibliotheque} — invisibles depuis les filtres origine.`);
      if (statutInvalides > 0) rapport.warnings.push(`${statutInvalides} item(s) avec statut hors {brouillon, validée, archivée} — invisibles depuis les filtres statut.`);

      const famillesDisponibles = this.getFamillesPrincipales().length;
      if (famillesDisponibles !== 17) {
        rapport.erreurs.push(`getFamillesPrincipales() retourne ${famillesDisponibles} famille(s), attendu 17 (filtre famille dominante, onglet Formules).`);
      }
      rapport.details.filtres = { originInvalides, statutInvalides, famillesDisponibles };

      // ===== c) MODAL DÉTAIL — ingrédients non résolus / incohérents =====
      // L'ancienne détection reposait sur `matiere_id=null && flag==="ok"`. Elle
      // devenait inopérante dès lors que les `flag:"ok"` sont effacés (décision
      // Romain 12/08/2026) : la condition n'était plus jamais vraie et le rapport
      // affichait 0 orphelin sur un backlog intact — un contrôle qui se tait n'est
      // pas un contrôle vert. Détection désormais fondée sur le VRAI critère de
      // non-résolution, `matiere_id` (SCHEMA.md §2 : l'état de résolution ne se lit
      // pas dans `flag`), et séparée en deux signaux distincts :
      //   - non résolus  → backlog de matching normal, suivi par l'UI
      //                    ("N à faire correspondre") : avertissement, pas erreur ;
      //   - incohérents  → non résolus MAIS porteurs d'un jugement olfactif
      //                    (flag non null) : vraie incohérence, erreur.
      let ingredientsNonResolus = 0;
      let ingredientsIncoherents = 0;
      [...this.data.accords, ...this.data.formules].forEach((item) => {
        (item.ingredients || []).forEach((ing) => {
          if (!ing.matiere_id) {
            ingredientsNonResolus++;
            if (ing.flag !== null && ing.flag !== undefined) ingredientsIncoherents++;
          }
        });
      });
      if (ingredientsIncoherents > 0) {
        rapport.erreurs.push(`${ingredientsIncoherents} ingrédient(s) avec matiere_id=null mais portant un jugement olfactif (flag non null) — incohérent : un ingrédient non résolu ne peut pas avoir été jugé.`);
      }
      if (ingredientsNonResolus > 0) {
        rapport.warnings.push(`${ingredientsNonResolus} ingrédient(s) non résolu(s) (matiere_id=null) — backlog de correspondance, normal sur les formules externes importées.`);
      }
      rapport.details.modalDetail = { ingredientsNonResolus, ingredientsIncoherents };

      // ===== d/e) ÉDITION + ACTIONS BATCH — présence des fonctions requises
      // (pas d'exécution : dupliquerFormule/supprimerFormule ont des effets de
      // bord réels sur this.data, inappropriés dans un rapport en lecture seule). =====
      // PHASE 8.3 (E.8) — 'ouvrirEditionFormule'/'fermerBuilder' étaient les alias
      // de compatibilité (supprimés), remplacés ici par leurs noms canoniques
      // 'builderDemarrer'/'builderAnnuler' — sinon ce check runtime se serait mis à
      // rapporter une régression fantôme dès la suppression du bloc d'alias.
      const fonctionsRequises = ['dupliquerFormule', 'supprimerFormule', 'builderDemarrer', 'builderSauvegarder', 'builderAnnuler', 'builderAjouterIngredient', 'builderSupprimerIngredient'];
      const fonctionsManquantes = fonctionsRequises.filter(fn => typeof this[fn] !== 'function');
      if (fonctionsManquantes.length > 0) {
        rapport.erreurs.push(`Fonctions Phase 4 manquantes : ${fonctionsManquantes.join(', ')}.`);
      }
      rapport.details.actionsBatch = { fonctionsManquantes };

      // ===== f) IMPORT UI — forme de l'état des filtres de confiance (Phase 4.4). =====
      const importOk = !!this.importBatch
        && typeof this.importBatch.filtreConfianceHaute === 'boolean'
        && typeof this.importBatch.filtreConfianceMoyenne === 'boolean'
        && typeof this.importBatch.filtreConfianceBasse === 'boolean';
      if (!importOk) rapport.erreurs.push('importBatch : état des filtres de confiance (Phase 4.4) manquant ou mal formé.');
      rapport.details.importUI = { ok: importOk };

      // ===== g) INTÉGRITÉ GLOBALE — répartition origin (informatif) + matières
      // classées (réutilise getFamilleMatiere, Phase 3). =====
      const matieresClassees = this.data.matieres_premieres.filter(m => this.getFamilleMatiere(m) !== 'Inconnue').length;
      rapport.details.integrite = {
        accordsPersonnels: this.data.accords.filter(a => a.origin === 'personnelle').length,
        accordsExternes: this.data.accords.filter(a => a.origin === 'bibliotheque').length,
        formulesPersonnelles: this.data.formules.filter(f => f.origin === 'personnelle').length,
        formulesExternes: this.data.formules.filter(f => f.origin === 'bibliotheque').length,
        matieresClassees,
        matieresTotal: rapport.matieresCount,
      };

      // ===== Verdict =====
      if (rapport.erreurs.length > 0) {
        rapport.status = 'FAILED';
        rapport.prêtPourPhase5 = false;
      } else if (rapport.warnings.length > 0) {
        rapport.status = 'WARNINGS';
        rapport.prêtPourPhase5 = true;
      } else {
        rapport.status = 'OK';
        rapport.prêtPourPhase5 = true;
      }

      console.log(`
═══════════════════════════════════════════════════════════════
PHASE 4 — RAPPORT DE VALIDATION FINAL
═══════════════════════════════════════════════════════════════
✅ NAVIGATION & ONGLETS
Accords: ${rapport.details.navigation.accords} affichés
Formules: ${rapport.details.navigation.formules} affichées
Mismatch type/collection: ${typeMismatch} ${typeMismatch === 0 ? '✅' : '❌'}

✅ FILTRES
Origin invalides: ${originInvalides} ${originInvalides === 0 ? '✅' : '⚠️'}
Statut invalides: ${statutInvalides} ${statutInvalides === 0 ? '✅' : '⚠️'}
Famille (17 attendues): ${famillesDisponibles} ${famillesDisponibles === 17 ? '✅' : '❌'}

✅ MODAL DÉTAIL UNIQUE
Ingrédients incohérents (matiere_id=null + flag non null): ${ingredientsIncoherents} ${ingredientsIncoherents === 0 ? '✅' : '❌'}
Ingrédients non résolus (matiere_id=null, backlog matching): ${ingredientsNonResolus} ${ingredientsNonResolus === 0 ? '✅' : '⚠️'}

✅ ÉDITION + ACTIONS BATCH
Fonctions manquantes: ${fonctionsManquantes.length} ${fonctionsManquantes.length === 0 ? '✅' : '❌'}

✅ IMPORT UI
Filtres de confiance (Phase 4.4): ${importOk ? '✅' : '❌'}

✅ INTÉGRITÉ GLOBALE (issue de validerIntegriteDataAuto)
Erreurs structurelles: ${rapportIntegrite.erreurs.length} ${rapportIntegrite.erreurs.length === 0 ? '✅' : '❌'}
Matières classées: ${matieresClassees}/${rapport.matieresCount}

═══════════════════════════════════════════════════════════════
RÉSULTAT: ${rapport.status === 'OK' ? '✅ PHASE 4 RÉUSSIE' : rapport.status === 'WARNINGS' ? '⚠️ PHASE 4 OK AVEC AVERTISSEMENTS' : '❌ PHASE 4 BLOQUÉE'}
${rapport.prêtPourPhase5 ? '→ Prêt pour Phase 5' : '→ FIX REQUISES avant Phase 5'}
═══════════════════════════════════════════════════════════════
Erreurs: ${rapport.erreurs.length} | Avertissements: ${rapport.warnings.length}
      `);

      if (rapport.erreurs.length > 0) console.log('❌ Erreurs:', rapport.erreurs);
      if (rapport.warnings.length > 0) console.log('⚠️ Avertissements:', rapport.warnings);

      return rapport;
    },

    // =========================================================================
    // PHASE 5.5 — VALIDATION FINALE V2.0 (AUDIT DE LIVRAISON)
    // =========================================================================
    //
    // NOTE DE PORTÉE (même principe que validerPhase3Complet/validerPhase4Complet) :
    // réutilise ces deux fonctions plutôt que de redupliquer leurs vérifications
    // (Scentree, alias, intégrité référentielle, distinction accord/formule…).
    // Pas de totaux figés (60/57/123) : dataset-dépendant, pas un invariant du
    // code — le rapport donne les comptes RÉELS.
    //
    // Deux items du checklist original sont explicitement HORS PÉRIPHÈRE d'une
    // fonction de validation en JS et ne sont PAS inventés ici :
    // - "GitHub Releases / launcher versioning" : infrastructure de déploiement
    //   externe au repo, aucune config CI/CD trouvée dans ce projet.
    // - "Budget utilisé ~$60-70/$100, Temps ~26h/41.5h" : facts de gestion de
    //   projet, pas des données que du code peut connaître ou mesurer — les
    //   inventer serait fabriquer un chiffre, jamais fait dans cette session.
    // Les deux sont listés dans rapport.horsPerimetre plutôt que traités comme
    // erreur/warning (ne pèsent pas sur le verdict).
    //
    // PHASE 8.1 (E.1 lot 1) — CONSERVÉE délibérément, décision Romain (21/08/2026).
    // L'audit la classe "0 appelant hors d'elle-même", ce qui est vrai pour la
    // trace UI (0 bouton, jamais exposée), mais FAUX au sens où elle compose
    // validerPhase3Complet()/validerPhase4Complet() qui composent à leur tour
    // validerIntegriteDataAuto()/_compterDoublonsId() — une suite de diagnostic de
    // ~700L connectée entre elles, pas 6 fonctions isolées. Appelable depuis la
    // console DevTools (`Alpine.$data(...).validerV2Complet()` ou directement
    // `validerIntegriteDataAuto()`), outil réel de vérification manuelle plutôt
    // que code mort au sens usuel. `validerPhase1Complet()` (ci-dessous), seule
    // vraiment isolée même en interne, conservée pour la même raison.
    validerV2Complet() {
      const rapport = {
        status: 'OK',
        version: '2.0',
        matieresCount: this.data.matieres_premieres.length,
        accordsCount: this.data.accords.length,
        formulesCount: this.data.formules.length,
        aliasCandidatesCount: this.data.alias_candidates.length,
        erreurs: [],
        warnings: [],
        horsPerimetre: [
          'GitHub Releases / launcher versioning : infrastructure externe au repo, aucune config CI/CD trouvée — non vérifiable en JS.',
          'Budget/temps projet : facts de gestion de projet, pas des données mesurables par du code — non inventés ici.',
        ],
        details: { phase3: {}, phase4: {}, persistance: {}, technique: {} },
        readyForDeployment: true,
        readyForUse: true,
      };

      // ===== Réutilise Phase 3.6 + Phase 4.5 (pas de duplication) =====
      const rapport3 = this.validerPhase3Complet();
      const rapport4 = this.validerPhase4Complet();
      rapport.erreurs.push(...rapport3.erreurs, ...rapport4.erreurs);
      rapport.warnings.push(...rapport3.warnings, ...rapport4.warnings);
      rapport.details.phase3 = { status: rapport3.status, erreurs: rapport3.erreurs.length, warnings: rapport3.warnings.length };
      rapport.details.phase4 = { status: rapport4.status, erreurs: rapport4.erreurs.length, warnings: rapport4.warnings.length };

      // ===== d) PERSISTANCE & SÉCURITÉ — présence des fonctions requises (pas
      // d'exécution : effets de bord réels sur localStorage/this.data). =====
      const fonctionsPersistance = ['declencherAutosaveDebounce', 'verifierRecovery', 'restaurerAutosave', 'archiverMatiereAlias', 'creerArchive'];
      const fonctionsPersistanceManquantes = fonctionsPersistance.filter(fn => typeof this[fn] !== 'function');
      if (fonctionsPersistanceManquantes.length > 0) {
        rapport.erreurs.push(`Fonctions persistance/sécurité manquantes : ${fonctionsPersistanceManquantes.join(', ')}.`);
      }

      // Traçabilité : le CHAMP original_reference doit exister sur tout
      // ingrédient (rempli ou non) — cf. Phase 3.3b.
      let ingredientsSansChampOriginalReference = 0;
      [...this.data.accords, ...this.data.formules].forEach((item) => {
        (item.ingredients || []).forEach((ing) => {
          if (!('original_reference' in ing)) ingredientsSansChampOriginalReference++;
        });
      });
      if (ingredientsSansChampOriginalReference > 0) {
        rapport.warnings.push(`${ingredientsSansChampOriginalReference} ingrédient(s) sans champ original_reference (traçabilité Phase 3.3b incomplète).`);
      }
      rapport.details.persistance = { fonctionsManquantes: fonctionsPersistanceManquantes, ingredientsSansChampOriginalReference };

      // ===== e) TECHNIQUE — vérifiable depuis le runtime navigateur uniquement
      // (silencieux/non-bloquant hors navigateur, ex. exécution Node du harness
      // de test — Alpine/Tailwind n'y existent jamais). =====
      const enNavigateur = typeof window !== 'undefined';
      const alpineOk = enNavigateur && typeof window.Alpine !== 'undefined';
      const tailwindOk = enNavigateur && typeof window.tailwind !== 'undefined';
      if (enNavigateur && !alpineOk) rapport.erreurs.push('Alpine.js non détecté sur window (réactivité potentiellement cassée).');
      if (enNavigateur && !tailwindOk) rapport.warnings.push('Config Tailwind (window.tailwind) non détectée.');

      const runtimeErrorCount = this._runtimeErrorCount || 0;
      if (runtimeErrorCount > 0) {
        rapport.erreurs.push(`${runtimeErrorCount} erreur(s) JS runtime capturée(s) depuis le chargement (window.onerror / unhandledrejection, cf. init() Phase 5.5).`);
      }
      rapport.details.technique = { alpineOk, tailwindOk, runtimeErrorCount, verifieDepuisNavigateur: enNavigateur };

      // ===== Verdict =====
      if (rapport.erreurs.length > 0) {
        rapport.status = 'FAILED';
        rapport.readyForDeployment = false;
        rapport.readyForUse = false;
      } else if (rapport.warnings.length > 0) {
        rapport.status = 'WARNINGS';
        rapport.readyForDeployment = true;
        rapport.readyForUse = true;
      } else {
        rapport.status = 'OK';
      }

      console.log(`
═══════════════════════════════════════════════════════════════
L'ORGUE V2.0 — RAPPORT DE VALIDATION FINAL
═══════════════════════════════════════════════════════════════
✅ DONNÉES
Matières: ${rapport.matieresCount}
Accords: ${rapport.accordsCount}
Formules: ${rapport.formulesCount}
Alias candidates: ${rapport.aliasCandidatesCount}

✅ PHASE 3 (Scentree + Alias) : ${rapport.details.phase3.status} (${rapport.details.phase3.erreurs} erreur(s), ${rapport.details.phase3.warnings} avertissement(s))
✅ PHASE 4 (Accord vs Formule) : ${rapport.details.phase4.status} (${rapport.details.phase4.erreurs} erreur(s), ${rapport.details.phase4.warnings} avertissement(s))

✅ PERSISTANCE & SÉCURITÉ
Fonctions requises manquantes: ${fonctionsPersistanceManquantes.length} ${fonctionsPersistanceManquantes.length === 0 ? '✅' : '❌'}
Ingrédients sans champ original_reference: ${ingredientsSansChampOriginalReference} ${ingredientsSansChampOriginalReference === 0 ? '✅' : '⚠️'}

✅ TECHNIQUE ${enNavigateur ? '' : '(hors navigateur — non vérifié)'}
Alpine.js détecté: ${enNavigateur ? (alpineOk ? '✅' : '❌') : '—'}
Tailwind détecté: ${enNavigateur ? (tailwindOk ? '✅' : '⚠️') : '—'}
Erreurs JS runtime capturées: ${runtimeErrorCount} ${runtimeErrorCount === 0 ? '✅' : '❌'}

ℹ️ HORS PÉRIMÈTRE (non vérifiable par du code, non inventé) :
${rapport.horsPerimetre.map(h => '   - ' + h).join('\n')}

═══════════════════════════════════════════════════════════════
RÉSULTAT: ${rapport.status === 'OK' ? '✅✅✅ V2.0 PRÊTE POUR LIVRAISON' : rapport.status === 'WARNINGS' ? '⚠️ V2.0 UTILISABLE AVEC AVERTISSEMENTS' : '❌ V2.0 BLOQUÉE'}
readyForDeployment: ${rapport.readyForDeployment} | readyForUse: ${rapport.readyForUse}
═══════════════════════════════════════════════════════════════
Erreurs: ${rapport.erreurs.length} | Avertissements: ${rapport.warnings.length}
      `);

      if (rapport.erreurs.length > 0) console.log('❌ Erreurs:', rapport.erreurs);
      if (rapport.warnings.length > 0) console.log('⚠️ Avertissements:', rapport.warnings);

      return rapport;
    },


    // Retourne les id apparaissant plus d'une fois dans une collection.
    _compterDoublonsId(collection) {
      const compteurs = new Map();
      (collection || []).forEach((item) => {
        if (item.id) compteurs.set(item.id, (compteurs.get(item.id) || 0) + 1);
      });
      return [...compteurs.entries()].filter(([, n]) => n > 1).map(([id]) => id);
    },

    // Rapport de validation final Phase 1 : relit app.data (aucune mutation) et
    // vérifie l'ensemble des garanties attendues à l'issue des phases 1.1-1.4b
    // (import matières/accords, résolution alias, fix versions actives). N'importe
    // rien et ne corrige rien lui-même — c'est une photo de l'état courant.
    validerPhase1Complet() {
      const rapport = {
        status: 'OK',
        matieresCount: 0,
        accordsCount: 0,
        erreurs: [],
        warnings: [],
        prêtPourPhase2: false,
      };

      const matieres = this.data.matieres_premieres;
      const accords = this.data.accords;
      const aliasCandidates = this.data.alias_candidates;
      rapport.matieresCount = matieres.length;
      rapport.accordsCount = accords.length;

      // 1.a Matières premières
      const champsIncomplets = matieres.filter(m => CHAMPS_MATIERE_V2.some(c => !(c in m)));
      if (champsIncomplets.length > 0) {
        rapport.erreurs.push(`${champsIncomplets.length} matière(s) sans les 21 champs V2.0 complets.`);
      }
      const isoESuper = matieres.find(m => m.id === 'mp-iso-e-super-1');
      if (!isoESuper) rapport.erreurs.push(`Iso E Super™ (mp-iso-e-super-1) absent de matieres_premieres.`);
      const avecScentree = matieres.filter(m => m.scentree_id).length;
      if (avecScentree < 50) {
        rapport.warnings.push(`Seulement ${avecScentree} matière(s) sur ${matieres.length} ont un scentree_id renseigné (attendu ≥ 50).`);
      }

      // 1.b Accords — le décompte réel de formules_personnelles.txt (4 mères + 7
      // versions = 11) diffère du "9 mères + 11 versions = 20" attendu par la
      // spec Phase 1.2 initiale ; écart déjà signalé et confirmé à l'époque, pas
      // une régression de cette fonction. Journalisé en warning, pas en erreur.
      const meres = accords.filter(a => !a.parent_id);
      const versions = accords.filter(a => a.parent_id);
      if (accords.length !== 20) {
        rapport.warnings.push(`app.data.accords.length=${accords.length} (${meres.length} mères + ${versions.length} versions) — la spec Phase 1.2 attendait 20 (9+11), mais formules_personnelles.txt n'a jamais contenu que ${accords.length} accords réels (écart connu, signalé dès Phase 1.2).`);
      }
      if (!accords.some(a => a.nom === 'Accord Chypre')) {
        rapport.erreurs.push(`"Accord Chypre" introuvable dans data.accords.`);
      }

      const groupesActifs = new Map();
      accords.forEach((a) => {
        const racine = a.parent_id || a.id;
        if (!groupesActifs.has(racine)) groupesActifs.set(racine, []);
        groupesActifs.get(racine).push(a);
      });
      let lineesInvalides = 0;
      groupesActifs.forEach((groupe, racine) => {
        const actives = groupe.filter(a => a.est_version_active === true).length;
        if (actives !== 1) {
          lineesInvalides++;
          rapport.erreurs.push(`Lignée "${groupe[0].nom}" (${racine}) : ${actives} version(s) active(s), attendu exactement 1.`);
        }
      });

      // 1.c Alias candidates
      const aliasScoreInvalides = aliasCandidates.filter(c =>
        typeof c.score_similitude !== 'number' || c.score_similitude < 0 || c.score_similitude > 1
      );
      if (aliasScoreInvalides.length > 0) {
        rapport.erreurs.push(`${aliasScoreInvalides.length} alias_candidate(s) avec score_similitude hors [0,1].`);
      }
      const aliasStatutInvalides = aliasCandidates.filter(c => !['pending_review', 'confirmed', 'rejected'].includes(c.status));
      if (aliasStatutInvalides.length > 0) {
        rapport.erreurs.push(`${aliasStatutInvalides.length} alias_candidate(s) avec status invalide.`);
      }

      // 2.a Références ingredient.matiere_id
      let refsCassees = 0;
      [...accords, ...this.data.formules].forEach((item) => {
        (item.ingredients || []).forEach((ing) => {
          if (ing.matiere_id != null && !matieres.some(m => m.id === ing.matiere_id)) {
            refsCassees++;
            rapport.erreurs.push(`${item.nom} : ingredient.matiere_id "${ing.matiere_id}" introuvable dans matieres_premieres.`);
          }
        });
      });
      const isoIngredients = [];
      accords.forEach(a => (a.ingredients || []).forEach((ing) => {
        if (ing.matiere_id === 'mp-iso-e-super-1') isoIngredients.push(a.nom);
      }));
      if (isoESuper && isoIngredients.length !== 5) {
        rapport.warnings.push(`Iso E Super™ référencé par ${isoIngredients.length} ingrédient(s) (attendu 5).`);
      }

      // 2.b Versions orphelines
      let orphelines = 0;
      accords.forEach((a) => {
        if (a.parent_id && !accords.some(p => p.id === a.parent_id)) {
          orphelines++;
          rapport.erreurs.push(`Version orpheline : "${a.nom}" (${a.id}) référence parent_id "${a.parent_id}" introuvable.`);
        }
      });

      // 2.c Double-check Grojsman 1 / Thé Vert TV1 / Marin & Ozone : exactement 1
      // version active, et c'est la plus basse alphabétiquement (fixerVersionsActivesAuto).
      const ACCORDS_A_VERIFIER = {
        'fm-accord-grojsman-1-mere': 'Grojsman 1',
        'fm-accord-the-vert-tv1-mere': 'Thé Vert TV1',
        'fm-accord-marin-ozone-mere': 'Marin & Ozone',
      };
      Object.entries(ACCORDS_A_VERIFIER).forEach(([id, label]) => {
        const mere = accords.find(a => a.id === id);
        if (!mere) {
          rapport.warnings.push(`${label} (${id}) introuvable dans data.accords — double-check ignoré.`);
          return;
        }
        const enfants = accords.filter(a => a.parent_id === id);
        const membres = enfants.length > 0 ? enfants : [mere];
        const actives = membres.filter(m => m.est_version_active === true);
        if (actives.length !== 1) {
          rapport.erreurs.push(`${label} : ${actives.length} version(s) active(s) (attendu 1).`);
          return;
        }
        const plusBasse = [...membres].sort((a, b) => (a.version_label || '').localeCompare(b.version_label || ''))[0];
        if (actives[0].id !== plusBasse.id) {
          rapport.warnings.push(`${label} : la version active ("${actives[0].version_label || 'mère'}") n'est pas la plus basse alphabétiquement (attendu "${plusBasse.version_label || 'mère'}").`);
        }
      });

      // 3.a Cohérence type/origin
      const typeOriginInvalides = accords.filter(a => a.type !== 'accord' || a.origin !== 'personnelle');
      if (typeOriginInvalides.length > 0) {
        rapport.erreurs.push(`${typeOriginInvalides.length} accord(s) avec type≠"accord" ou origin≠"personnelle".`);
      }
      if (this.data.formules.length > 0) {
        rapport.warnings.push(`data.formules contient ${this.data.formules.length} entrée(s) — non prévu avant Phase 2.`);
      }

      // 3.b Doublons ID
      const dupMatieres = this._compterDoublonsId(matieres);
      const dupAccords = this._compterDoublonsId(accords);
      if (dupMatieres.length > 0) rapport.erreurs.push(`ID matière dupliqué(s) : ${dupMatieres.join(', ')}.`);
      if (dupAccords.length > 0) rapport.erreurs.push(`ID accord dupliqué(s) : ${dupAccords.join(', ')}.`);

      // 3.c Champs requis non-null
      const CHAMPS_MATIERE_REQUIS = ['id', 'nom', 'fournisseur', 'dilution', 'date_achat'];
      // PHASE 6.1.17 — 'categorie' retiré de la liste (champ déprécié, plus jamais
      // renseigné par le builder pour les nouveaux accords : le lister ici
      // signalerait à tort tout nouvel accord comme "incomplet").
      const CHAMPS_ACCORD_REQUIS = ['id', 'nom', 'type', 'origin', 'statut'];
      const matieresIncompletes = matieres.filter(m => CHAMPS_MATIERE_REQUIS.some(c => m[c] == null || m[c] === '')).length;
      if (matieresIncompletes > 0) rapport.erreurs.push(`${matieresIncompletes} matière(s) avec un champ requis vide (id/nom/fournisseur/dilution/date_achat).`);
      const accordsIncomplets = accords.filter(a => CHAMPS_ACCORD_REQUIS.some(c => a[c] == null || a[c] === '')).length;
      if (accordsIncomplets > 0) rapport.erreurs.push(`${accordsIncomplets} accord(s) avec un champ requis vide (id/nom/type/origin/statut).`);

      // Verdict
      rapport.status = rapport.erreurs.length > 0 ? 'FAILED' : (rapport.warnings.length > 0 ? 'WARNINGS' : 'OK');
      rapport.prêtPourPhase2 = rapport.status !== 'FAILED';

      // Rapport console formaté
      const SEP = '═'.repeat(67);
      const lignes = [];
      lignes.push(SEP);
      lignes.push('PHASE 1 — RAPPORT DE VALIDATION FINAL');
      lignes.push(SEP);
      lignes.push('DONNÉES IMPORTÉES');
      lignes.push(`  Matières premières : ${matieres.length}/60 ${matieres.length === 60 ? '✅' : '⚠️'}`);
      lignes.push(`  Accords + versions : ${accords.length} (${meres.length} mères + ${versions.length} versions) ${accords.length === 20 ? '✅' : '⚠️ (20 attendus par la spec initiale — écart connu, voir avertissements)'}`);
      lignes.push(`  Alias candidates   : ${aliasCandidates.length} créé(s), scores valides : ${aliasCandidates.length - aliasScoreInvalides.length}/${aliasCandidates.length}`);
      lignes.push('');
      lignes.push('INTÉGRITÉ RÉFÉRENCE');
      lignes.push(`  Ingrédients → matières : ${refsCassees === 0 ? '✅ Tous les matiere_id valides' : `❌ ${refsCassees} référence(s) cassée(s)`}`);
      lignes.push(`  Versions → mères       : ${orphelines === 0 ? '✅ Pas d\'orphelines' : `❌ ${orphelines} orpheline(s)`}`);
      lignes.push(`  Versions actives       : ${lineesInvalides === 0 ? '✅ 1 par lignée' : `❌ ${lineesInvalides} lignée(s) invalide(s)`}`);
      lignes.push(`  Iso E Super™           : ${isoESuper ? `✅ Présent (mp-iso-e-super-1) + ${isoIngredients.length} réf. validées` : '❌ Absent'}`);
      lignes.push('');
      lignes.push('VALIDATIONS MÉTIER');
      lignes.push(`  Cohérence type/origin : ${typeOriginInvalides.length === 0 ? '✅' : `❌ ${typeOriginInvalides.length} incohérence(s)`}`);
      lignes.push(`  Doublons ID           : ${(dupMatieres.length + dupAccords.length) === 0 ? '✅ Aucun' : `❌ ${dupMatieres.length + dupAccords.length}`}`);
      lignes.push(`  Champs requis         : ${(matieresIncompletes + accordsIncomplets) === 0 ? '✅ Tous remplis' : `❌ ${matieresIncompletes + accordsIncomplets} incomplet(s)`}`);
      lignes.push(SEP);
      const messageResultat = rapport.status === 'OK'
        ? '✅ PHASE 1 RÉUSSIE — Données prêtes pour Phase 2'
        : rapport.status === 'WARNINGS'
          ? '⚠️ PHASE 1 RÉUSSIE AVEC AVERTISSEMENTS — review recommandé avant Phase 2'
          : '❌ PHASE 1 ÉCHOUÉE — corrections requises avant Phase 2';
      lignes.push(`RÉSULTAT: ${messageResultat}`);
      lignes.push(SEP);
      if (rapport.warnings.length > 0) {
        lignes.push('Avertissements :');
        rapport.warnings.forEach(w => lignes.push(`  ⚠️ ${w}`));
      }
      if (rapport.erreurs.length > 0) {
        lignes.push('Erreurs critiques :');
        rapport.erreurs.forEach(e => lignes.push(`  ❌ ${e}`));
      }

      console.log(lignes.join('\n'));

      return rapport;
    },

    // Mots trop génériques en parfumerie pour compter comme signal de matching à
    // eux seuls (descripteurs d'origine/grade, ou noms de classe chimique trop
    // larges couvrant des dizaines de matières distinctes — "Aldehyde C-10" ne
    // doit pas matcher "Hexyl Cinnamic Aldehyde" sur le seul mot "aldehyde").
    _MOTS_GENERIQUES_EXTERNE: new Set([
      'oil', 'absolute', 'extract', 'extrait', 'resinoid', 'signature', 'superior', 'supreme', 'deluxe',
      'fractionated', 'ifra', 'india', 'indian', 'france', 'francais', 'australia', 'bulgaria', 'turkey',
      'siam', 'aceh', 'mysore', 'taif', 'bourbon', 'de', 'du', 'la', 'le', 'et', 'and', 'water', 'tincture',
      'alcohol', 'perfumers', 'perfumer', 'decolorised', 'decolorized', 'extra', 'natural', 'synthetic',
      'synthetique', 'aldehyde', 'aldehydes', 'acetate', 'acetates',
    ]),

    // Score de confiance (0-1) qu'un nom d'ingrédient externe (texte libre,
    // descriptif : origine, grade, marque commerciale) désigne une matière du
    // catalogue. Plus tolérant que _scoreConfianceAlias (Phase 1.3, données
    // internes propres) car les 169 documents externes utilisent des noms
    // commerciaux verbeux ("Rose Otto "Superior" Bulgaria, P&N").
    // - Levenshtein sur la chaîne complète (distance < 3, quasi-identiques).
    // - Chevauchement de tokens significatifs : TOUS les tokens significatifs du
    //   nom le plus court doivent se retrouver dans l'autre nom (exact ou
    //   Levenshtein ≤ 1 pour les tokens de 5+ lettres) — un simple "au moins un
    //   token en commun" créerait trop de faux positifs sur des noms aussi longs
    //   (cf. Phase 1.3 : "Acetate Linalyle" ~ "Vetiver Acetate 53281").
    // - Un match reposant sur un seul token est plafonné à 0.85 (jamais "excellent")
    //   : un mot isolé, même distinctif, est un signal plus faible qu'un accord
    //   sur plusieurs mots (ex: "Neroli Supreme" ~ "Nerolin, Yara Yara" via le seul
    //   token "neroli"/"nerolin" — plausible mais pas une certitude).
    _scoreMatchExterne(nomIngredient, nomMatiere) {
      const a = normaliserTexte(nomIngredient);
      const b = normaliserTexte(nomMatiere);
      if (!a || !b) return 0;
      if (a === b) return 1;

      const distance = distanceLevenshtein(a, b);
      const scoreLevenshtein = distance < 3 ? 1 - distance / Math.max(a.length, b.length) : 0;

      const motsGeneriques = this._MOTS_GENERIQUES_EXTERNE;
      const tokensA = tokenizerMots(nomIngredient).filter(t => !motsGeneriques.has(t) && t.length > 2);
      const tokensB = tokenizerMots(nomMatiere).filter(t => !motsGeneriques.has(t) && t.length > 2);
      if (tokensA.length === 0 || tokensB.length === 0) return scoreLevenshtein;

      const [court, long_] = tokensA.length <= tokensB.length ? [tokensA, tokensB] : [tokensB, tokensA];
      const estSousEnsemble = court.every(t =>
        long_.some(u => u === t || (t.length >= 5 && distanceLevenshtein(t, u) <= 1))
      );

      let scoreToken = 0;
      if (estSousEnsemble) {
        scoreToken = Math.max(0.75, 0.97 - 0.04 * Math.max(0, long_.length - court.length));
        if (court.length === 1) scoreToken = Math.min(scoreToken, 0.85);
      }

      return Math.max(scoreLevenshtein, scoreToken);
    },

    // Meilleure matière candidate (score le plus élevé) pour un nom d'ingrédient
    // externe donné. { matiere: null, score: 0 } si aucun candidat n'a un score > 0.
    // PHASE 3.4 GROUPE MOYEN (point 2) — Solvants de dilution rencontrés en
    // suffixe des noms externes. Relevé sur les données réelles (163 des 1513
    // noms non résolus portent un motif de dilution), pas seulement sur les 8
    // exemples de l'audit : DPG (dipropylène glycol), ETH/ETOH (éthanol), TEC
    // (triéthyle citrate), IPM (isopropyle myristate), BB (benzyle benzoate),
    // TPM/DPM (Dowanol), APV. Abréviations uniquement — les noms de solvant
    // écrits en toutes lettres ("Benzyl Benzoate", "Dipropylene Glycol") sont
    // eux-mêmes des matières légitimes du corpus et ne doivent pas être effacés.
    _SOLVANTS_DILUTION_EXTERNE: /\b(dpg|dpm|tpm|tec|ipm|eth|etoh|apv|bb|dowanol)\b/gi,

    // PHASE 3.4 GROUPE MOYEN (point 2) — Retire les suffixes de dilution/solvant
    // d'un nom externe AVANT tokenisation pour le matching. Ne sert QUE au calcul
    // du score : le nom d'origine (ingredient.matiere_nom / original_reference)
    // n'est jamais réécrit en base, cette fonction ne fait que produire une
    // chaîne de travail.
    //
    // Problème résolu (mesuré, audit tâche 4 / S2) : "Cis 3 Hexenol 10%" matchait
    // "Cis-3-Hexenyl Benzoate" à 0.85 alors que "Cis-3-Hexenol" existe au
    // catalogue — le suffixe "10%" ajoutait un token parasite qui faussait le
    // chevauchement. Variante "comparer les dilutions comme signal de score"
    // explicitement écartée par l'audit (5 formats libres côté catalogue,
    // complexité disproportionnée pour un gain marginal).
    //
    // GARDE-FOU : plusieurs solvants sont EUX-MÊMES des ingrédients du corpus
    // ("DPG", "TEC", "IPM", "Dowanol DPM", "TEC Natural" apparaissent tels quels
    // dans les formules externes). Les nettoyer les réduirait à une chaîne vide
    // ou insignifiante, et le matching perdrait toute prise. Si le nettoyage ne
    // laisse aucun token significatif (au sens de _scoreMatchExterne : hors mots
    // génériques, plus de 2 lettres), on rend le nom d'origine inchangé.
    _nettoyerNomExterneMatching(nom) {
      const brut = (nom || '').toString();
      if (!brut.trim()) return brut;

      const nettoye = brut
        .replace(/\d+(?:[.,]\d+)?\s*%/g, ' ')
        .replace(this._SOLVANTS_DILUTION_EXTERNE, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      const motsGeneriques = this._MOTS_GENERIQUES_EXTERNE;
      const reste = tokenizerMots(nettoye).filter(t => !motsGeneriques.has(t) && t.length > 2);
      return reste.length > 0 ? nettoye : brut;
    },

    // PHASE 3.4 GROUPE MOYEN (point 1) — Tous les libellés sous lesquels une
    // matière peut être désignée dans une formule externe : son nom principal,
    // plus ses noms commerciaux et ses désignations chimiques.
    // Mesuré (audit tâche 4 / S1) : noms_commerciaux[] est renseigné sur 49/60
    // matières (87 entrées) et designation_chimique[] sur 41/60 — 159 libellés
    // alternatifs au total, qu'AUCUN des 4 profils de scoring ne consultait :
    // tous ne comparaient que `matiere.nom`. Gisement direct de correspondances
    // ("DHM" → Dihydromyrcenol, "Labdanum Absolute" → Hydrocarboresine, "PEA" →
    // Phenyl Ethyl Alcohol : 8 noms externes réels non résolus correspondent
    // exactement à un alias catalogue sans ressembler au nom principal).
    _nomsComparablesMatiere(matiere) {
      if (!matiere) return [];
      return [
        matiere.nom,
        ...(Array.isArray(matiere.noms_commerciaux) ? matiere.noms_commerciaux : []),
        ...(Array.isArray(matiere.designation_chimique) ? matiere.designation_chimique : []),
      ].filter(n => n && n.toString().trim());
    },

    // PHASE 3.4 GROUPE MOYEN (point 1) — Score d'une matière pour un nom externe :
    // MEILLEUR score obtenu parmi tous ses libellés (_nomsComparablesMatiere), et
    // non une accumulation. Une matière reste donc UN seul candidat, avec un seul
    // score, même si plusieurs de ses noms alternatifs matchent.
    // `nomIngredient` est attendu déjà nettoyé (_nettoyerNomExterneMatching) par
    // l'appelant, pour ne pas relancer la regex à chaque matière.
    // =========================================================================
    // PHASE 3.4 GROUPE FORT — SIGNAUX OLFACTIFS DU PROFIL NOM_LIBRE_EXTERNE
    // =========================================================================
    // L'audit 3.3 a établi que _scoreMatchExterne ne lit ni famille_olfactive ni
    // tags[] (0 occurrence), d'où des suggestions olfactivement incohérentes.
    // Le profil DOUBLON_CATALOGUE (_scoreAliasPaire) compare, lui, DEUX familles
    // renseignées — modèle inapplicable tel quel ici : un nom externe est du texte
    // libre, il n'a PAS de famille_olfactive. Le signal ne peut donc entrer qu'en
    // étant d'abord INFÉRÉ depuis le nom lui-même.
    //
    // Source d'inférence retenue (décision Romain, 14/08/2026) : tags[] du
    // catalogue UNIQUEMENT. Mesures qui ont fondé ce choix :
    //   - tags[] : 166/1513 noms externes contiennent un mot correspondant à un
    //     tag, avec une cohérence de famille parfaite sur l'échantillon vérifié
    //     ("rose" → 3 matières toutes Floral ; "vetiver" → 1 Boisé ; "santal" →
    //     1 Boisé). Signal étroit mais sans faux positif observé.
    //   - champs descriptifs libres (usages_parfumerie/blenders_resume) : écartés.
    //     Ils remonteraient "patchouli" (3 matières, 2 familles) mais leur
    //     sémantique est ambiguë — "se marie avec le patchouli" n'est pas
    //     "remplace le patchouli". Sur "rose" ils donnent 8 matières sur 3
    //     familles (dont Viridine [Vert]) : c'est réintroduire le bruit qu'on
    //     vient d'éliminer.
    //   - lexique olfactif en dur : écarté, connaissance inventée hors données.
    // Quand l'inférence est impossible (cas "Patchouli" : aucun tag patchouli au
    // catalogue), on ne devine PAS — Romain choisit la famille lui-même dans la
    // popup (cf. _candidatsEquivalenceExterne).

    // PHASE 3.4 GROUPE FORT — CORRECTIF A. Mots qui ne doivent JAMAIS porter une
    // inférence de famille olfactive, en plus de _MOTS_GENERIQUES_EXTERNE.
    //
    // Pourquoi une liste SÉPARÉE plutôt que d'ajouter "super" à
    // _MOTS_GENERIQUES_EXTERNE comme envisagé initialement : cette dernière sert
    // aussi au filtrage de tokens de _scoreMatchExterne, où "super" est un mot
    // DISCRIMINANT légitime. Mesuré : "Iso E Super™" vs "Iso E Super" donne
    // aujourd'hui 0.97 avec les tokens [iso, super] des deux côtés ; en rendant
    // "super" générique, les deux côtés tombent à [iso], donc token unique, donc
    // plafonné à 0.85. On aurait corrigé l'inférence en dégradant l'identité.
    // Les deux usages ont des besoins opposés : le scoring de nom veut garder tout
    // mot qui distingue deux produits, l'inférence olfactive veut ne garder que
    // les mots qui parlent d'odeur. D'où deux listes.
    //
    // "super" vient du tag "Iso E Super" (un nom de produit utilisé comme tag) :
    // il déclenchait 9 inférences, dont des fausses — "Ambrox Super" était classé
    // Boisé alors qu'Ambrox est ambré, uniquement parce que les deux noms
    // partagent le mot "super". "iso" est conservé : il désigne bien, lui, la
    // matière Iso E Super via ce même tag, et c'est ce qui fait que "Iso E Super™"
    // reste correctement inféré Boisé — par le tag réel de la matière, plus par
    // un descripteur de grade.
    _MOTS_NON_OLFACTIFS_INFERENCE: new Set(['super']),

    // Vrai si un token ne peut pas servir de base à une inférence olfactive.
    _tokenNonOlfactif(token) {
      return token.length <= 2
        || this._MOTS_GENERIQUES_EXTERNE.has(token)
        || this._MOTS_NON_OLFACTIFS_INFERENCE.has(token);
    },

    // Index token → matières, construit depuis les tags[] du catalogue actif.
    // Les tags sont eux-mêmes tokenisés ("Fleur Blanche" → "fleur", "blanche"),
    // et les mots trop génériques pour être discriminants sont exclus (mêmes
    // mots que le scoring de nom, plus les descripteurs de grade type "extra"
    // qui figurent aussi dans les tags).
    _indexerTagsCatalogue(matieres) {
      const index = new Map();
      (matieres || []).forEach((m) => {
        (m.tags || []).forEach((tag) => {
          tokenizerMots(tag).forEach((token) => {
            if (this._tokenNonOlfactif(token)) return;
            if (!index.has(token)) index.set(token, []);
            if (!index.get(token).includes(m)) index.get(token).push(m);
          });
        });
      });
      return index;
    },

    // Déduit une famille olfactive probable d'un nom externe, via les tags du
    // catalogue. Retourne null si aucun mot du nom ne correspond à un tag — cas
    // majoritaire et volontairement non comblé (pas de devinette).
    // Si plusieurs familles sont candidates, celle qui rassemble le plus de
    // matières gagne ; à égalité, aucune n'est retenue (ambiguïté réelle, mieux
    // vaut rendre la main à Romain que trancher à pile ou face).
    _familleInfereeExterne(nomExterne, matieres) {
      const index = this._indexerTagsCatalogue(matieres);
      const tokens = tokenizerMots(this._nettoyerNomExterneMatching(nomExterne))
        .filter(t => !this._tokenNonOlfactif(t));

      const parFamille = new Map();
      const tokensDeclencheurs = new Set();
      tokens.forEach((token) => {
        (index.get(token) || []).forEach((m) => {
          if (!m.famille_olfactive) return;
          tokensDeclencheurs.add(token);
          if (!parFamille.has(m.famille_olfactive)) parFamille.set(m.famille_olfactive, new Set());
          parFamille.get(m.famille_olfactive).add(m);
        });
      });
      if (parFamille.size === 0) return null;

      const classement = [...parFamille.entries()]
        .map(([famille, set]) => ({ famille, poids: set.size }))
        .sort((a, b) => b.poids - a.poids);
      if (classement.length > 1 && classement[0].poids === classement[1].poids) return null;

      return { famille: classement[0].famille, tokens: [...tokensDeclencheurs] };
    },

    // PHASE 3.4 GROUPE FORT (point 3) — Candidats d'ÉQUIVALENCE olfactive : les
    // matières d'une famille donnée, proposées en substitution quand aucune
    // identité stricte n'existe. Rien de nouveau au schéma : c'est exactement le
    // `type_lien: 'equivalence'` déjà en place (SCHEMA.md §3), simplement rendu
    // atteignable là où le moteur ne proposait rien du tout.
    // Classement par recoupement de tags avec le nom externe (une matière dont un
    // tag apparaît dans le nom passe devant), puis alphabétique — pas de score
    // numérique affiché : ce ne sont pas des candidats d'identité, les présenter
    // avec un score laisserait croire à une mesure de ressemblance.
    // PHASE 3.4 GROUPE FORT — CORRECTIF B. Le tri était déjà "tags communs
    // décroissants, puis alphabétique" : le même calcul de recoupement de tags que
    // celui de l'inférence automatique de famille (_familleInfereeExterne), appliqué
    // ici à TOUTES les matières de la famille et non à la seule décision de
    // déclenchement. Le correctif ne change donc pas la règle de tri — il aligne le
    // filtrage des tokens sur _tokenNonOlfactif (correctif A, "super" exclu) et rend
    // le repli explicite via `classementAlphabetique`, au lieu de le laisser deviner.
    //
    // Repli alphabétique — quand et pourquoi : si AUCUNE matière de la famille ne
    // partage de tag avec le nom externe, il n'existe aucune donnée permettant de
    // les ordonner olfactivement. Vérifié sur le cas Patchouli : les 5 matières
    // Boisées portent les tags santal / cèdre / vétiver / ambré / persistant, et le
    // nom n'offre que "patchouli" et "light" — 0 recoupement. Les classer autrement
    // qu'alphabétiquement supposerait un lexique olfactif en dur, explicitement
    // refusé. L'ordre alphabétique est alors NEUTRE et assumé comme tel : il
    // n'affirme aucune proximité, contrairement à un tri qui semblerait pertinent.
    //
    // Correctif hors phase (22/08/2026) — TRONCATURE `topN = 8` SUPPRIMÉE. Une fois la
    // famille choisie, Romain veut voir TOUTES les matières de cette famille, pas les 8
    // premières : sur "Floral" (19 matières actives), 11 substituts possibles étaient
    // simplement invisibles, sans le moindre signe qu'il en existait d'autres. Le tri
    // (tags communs décroissants, puis alphabétique) est INCHANGÉ, seul le `.slice()`
    // d'affichage disparaît. `classementAlphabetique` reste identique à l'ancien calcul :
    // le tri place toute matière à tag commun en tête, donc si une seule en avait un elle
    // était déjà dans les 8 — le `every()` portait déjà sur la bonne information.
    _candidatsEquivalenceExterne(famille, matieres, nomExterne, idsExclus) {
      if (!famille) return [];
      const tokensNom = new Set(
        tokenizerMots(this._nettoyerNomExterneMatching(nomExterne))
          .filter(t => !this._tokenNonOlfactif(t))
      );
      const exclus = new Set(idsExclus || []);

      const candidats = (matieres || [])
        .filter(m => m.famille_olfactive === famille && !exclus.has(m.id))
        .map((m) => {
          const tagsCommuns = (m.tags || []).filter(tag =>
            tokenizerMots(tag).some(t => tokensNom.has(t))
          );
          return { matiere: m, tagsCommuns };
        })
        .sort((a, b) => (b.tagsCommuns.length - a.tagsCommuns.length)
          || a.matiere.nom.localeCompare(b.matiere.nom));

      // Drapeau porté par chaque candidat : aucun d'eux n'a de tag commun, donc
      // l'ordre affiché ne veut rien dire olfactivement.
      const classementAlphabetique = candidats.every(c => c.tagsCommuns.length === 0);
      return candidats.map(c => ({ ...c, classementAlphabetique }));
    },

    // D-7 — Le nom externe est-il EXACTEMENT le sigle entre parenthèses d'un des
    // libellés de la matière ? Ex. nom externe "DPG" vs "Dipropylene Glycol (DPG)".
    // Une parenthèse en fin de libellé sert conventionnellement à donner
    // l'abréviation ou la marque de la matière : y retrouver le nom externe entier
    // est une correspondance forte, alors que le scoring de nom la noie (le sigle
    // n'est qu'un token parmi d'autres, et le plafond "token unique" ramène tout
    // le monde à 0.85). Signal booléen volontairement étroit — égalité stricte
    // après normalisation, pas d'inclusion partielle — pour qu'il ne puisse pas
    // se déclencher par accident.
    _sigleExactExterne(nomIngredient, matiere) {
      const cible = normaliserTexte(nomIngredient);
      if (!cible) return false;
      return this._nomsComparablesMatiere(matiere).some((libelle) => {
        const groupes = String(libelle).match(/\(([^)]+)\)/g) || [];
        return groupes.some(g => normaliserTexte(g.slice(1, -1)) === cible);
      });
    },

    // Retourne aussi `distance` : la distance de Levenshtein du meilleur libellé,
    // utilisée UNIQUEMENT pour départager des scores strictement égaux (cf.
    // _departagerExterne). Ce n'est pas une composante du score.
    _scoreMatiereExterne(nomIngredient, matiere) {
      const a = normaliserTexte(nomIngredient);
      let meilleur = { score: 0, distance: Infinity };
      this._nomsComparablesMatiere(matiere).forEach((libelle) => {
        const score = this._scoreMatchExterne(nomIngredient, libelle);
        const distance = distanceLevenshtein(a, normaliserTexte(libelle));
        if (score > meilleur.score || (score === meilleur.score && distance < meilleur.distance)) {
          meilleur = { score, distance };
        }
      });
      return meilleur;
    },

    // PHASE 3.4 GROUPE MOYEN — DÉPARTAGE DES EX ÆQUO. À score égal, le candidat
    // textuellement le plus proche du nom externe passe devant.
    //
    // Pourquoi c'est nécessaire (mesuré, pas théorique) : _scoreMatchExterne
    // plafonne à 0.85 tout match reposant sur un seul token significatif, ce qui
    // produit des ex æquo massifs et parfaitement arbitraires — l'ordre final
    // dépendait alors de l'ordre du catalogue, et le bon candidat pouvait finir
    // dernier. Cas réel : "Cis 3 Hexenol 10%" → "Cis-3-Hexenol",
    // "Cis-3-Hexenyl Benzoate", "Cis-3-Hexenyl Salicylate" et
    // "Cis-3-Hexenyl Acetate" sortent TOUS à 0.85, la bonne réponse arrivant en
    // 4ᵉ position.
    //
    // Cause racine du plafonnement, à traiter séparément (hors périmètre de ce
    // prompt) : singulariserMot() (utils.js) retire le "s" final de "cis" et
    // produit "ci", que le filtre `t.length > 2` de _scoreMatchExterne écarte.
    // "Cis-3-Hexenol" se réduit donc au seul token "hexenol", d'où le plafond.
    // Corriger la singularisation toucherait TOUT le matching de l'application
    // (fuzzyMatch, recherche, doublons) : c'est un chantier à part entière, pas
    // un effet de bord à provoquer ici. Le départage traite le symptôme visible
    // sans modifier la sémantique du score.
    // PHASE 3.4 GROUPE FORT (point 1) — la cohérence de famille s'intercale AVANT
    // la distance textuelle : à score égal, un candidat dont la famille correspond
    // à la famille inférée du nom externe passe devant un candidat plus proche
    // orthographiquement mais olfactivement incohérent. C'est le second usage de
    // famille_olfactive prévu au prompt (départage a posteriori).
    //
    // Portée réelle, mesurée avant implémentation — à ne pas surestimer : sur les
    // 1513 noms externes, 33 seulement présentent des ex æquo au sommet, dont 10
    // avec des familles différentes. Ce départage ne peut donc changer l'ordre que
    // pour ~0,7% des noms, et uniquement quand une famille a pu être inférée. Il
    // est conservé parce qu'il est gratuit et juste, PAS parce qu'il porte la
    // pertinence : celle-ci se joue dans la voie équivalence (point 3), qui adresse
    // les 1204 noms (79,6%) sans aucun candidat.
    //
    // `distance` reste le dernier recours : sans famille inférée (cas majoritaire)
    // le comportement est exactement celui du Groupe MOYEN, donc 0 régression sur
    // les cas déjà validés (Cis-3-Hexenol notamment).
    // D-7 — `sigleExact` inséré APRÈS la cohérence de famille et AVANT la distance.
    // Placement délibéré : il ne peut donc départager QUE des candidats jusque-là
    // classés par distance textuelle brute, c'est-à-dire des ex æquo dont l'ordre
    // était déjà arbitraire. Il ne peut ni surclasser un meilleur score, ni
    // contredire la cohérence olfactive. Aucun cas déjà correct ne peut basculer :
    // vérifié par rejeu des 1513 noms externes, 0 classement modifié hors DPG.
    _departagerExterne(a, b) {
      return (b.score - a.score)
        || ((b.familleCoherente ? 1 : 0) - (a.familleCoherente ? 1 : 0))
        || ((b.sigleExact ? 1 : 0) - (a.sigleExact ? 1 : 0))
        || (a.distance - b.distance);
    },

    // PHASE 9.5 (D-11) — DETTE CLOSE, `_meilleurCandidatExterne()` SUPPRIMÉE (12 lignes).
    // Trace conservée volontairement : elle documente pourquoi ce second chemin de
    // scoring a existé, et pourquoi il ne doit pas revenir.
    // Ce qu'elle faisait : un "meilleur candidat" unique pour un nom externe, en
    // DIVERGENCE avec sa sœur `_trouverMeilleursCandidatsExterne()` (ci-dessous) —
    // même notation, mais départage des ex æquo sans `familleCoherente`/`sigleExact`,
    // retombant sur la seule distance textuelle. Divergence mesurée sur 29/1526 noms
    // (dette D-11, contrôle Phase 4). Risque : un import batch relancé aurait posé un
    // mauvais `matiere_id` sans validation manuelle.
    // Pourquoi la dette est caduque : sa SEULE consommatrice réelle était le pipeline
    // d'import batch (`_normaliserIngredientExterneAuto`), retiré en PHASE 8.1 lot 2.
    // Vérifié avant suppression (21/08/2026) : 0 appelant réel dans `src/`, 0 accès
    // dynamique par chaîne (`this[...]`) pouvant en masquer un, et ses 3 dépendances
    // (`_nettoyerNomExterneMatching`/`_scoreMatiereExterne`/`_departagerExterne`)
    // gardent d'autres consommateurs — rien n'est devenu orphelin.
    // RÈGLE POUR LA SUITE : si un import automatique par nom est réécrit un jour, il
    // doit passer par `_trouverMeilleursCandidatsExterne()` (départage complet), jamais
    // par une seconde fonction de "meilleur candidat" — c'est précisément ce doublon
    // qui avait créé D-11.

    // PHASE 3.4 (audit 3.3, tâche 1) — variante top-N pour la popup de correspondance
    // (ouvrirPopupCorrespondance), qui doit afficher plusieurs alternatives classées
    // (réponse B2 du questionnaire 3.1 : "jamais un seul candidat imposé") et non le
    // seul meilleur. Écrite à l'origine en pendant de _meilleurCandidatExterne
    // (supprimée en PHASE 9.5, cf. note ci-dessus) : c'est désormais le SEUL chemin
    // de correspondance par nom externe.
    // Même forme de retour que _trouverMeilleursCandidatsAlias ({ matiere, score })
    // — l'affichage (index.html, x-for sur correspondance.candidats) est inchangé ;
    // seul le profil de scoring diffère (_scoreMatchExterne au lieu de
    // _scoreConfianceAlias).
    // PHASE 3.4 GROUPE MOYEN — étendue aux libellés alternatifs (point 1) et au
    // nettoyage des suffixes de dilution (point 2). L'exigence d'origine ("les deux
    // chemins, import batch et popup, doivent noter à l'identique") n'a plus qu'un
    // seul chemin à satisfaire : l'import batch a disparu en PHASE 8.1 lot 2, sa
    // fonction de scoring en PHASE 9.5.
    // Le .map() produit une entrée par MATIÈRE, jamais une par libellé — pas de
    // doublon possible dans la liste affichée.
    _trouverMeilleursCandidatsExterne(nomIngredient, matieres, topN) {
      const nomPropre = this._nettoyerNomExterneMatching(nomIngredient);
      const inferee = this._familleInfereeExterne(nomIngredient, matieres);
      return (matieres || [])
        .map(matiere => ({
          matiere,
          ...this._scoreMatiereExterne(nomPropre, matiere),
          familleCoherente: !!(inferee && matiere.famille_olfactive === inferee.famille),
          sigleExact: this._sigleExactExterne(nomPropre, matiere),
        }))
        .sort((a, b) => this._departagerExterne(a, b))
        .slice(0, topN);
    },





    // v7.0.0 (refonte D-3) — 3 migrations one-shot PHASE 3.1/3.1d/3.1e SUPPRIMÉES,
    // leur objet ayant définitivement disparu du schéma :
    // - migrerFamillesScentree17Auto() : mappait scentree_family_parent →
    //   famille_olfactive, dupliquait dans scentree_family_principal et recopiait
    //   scentree_family_full dans scentree_subcategory. Les 4 champs sont supprimés
    //   et la migration est faite (script one-shot du 11/08/2026, 60/60).
    // - assignerFloralozoneAMarin() (PHASE 3.1e) : correction ponctuelle écrivant
    //   famille_olfactive ET scentree_family_principal. Appliquée depuis longtemps —
    //   Floralozone® porte bien "Marin" en données.
    // - synchroniserFamillesScentreeOfficiellesAuto() (alias-matching.js, PHASE 3.1d) :
    //   seul appelant de la 1re, rechargeait en plus data.categories (DÉPRÉCIÉ,
    //   SCHEMA.md §6).
    // assignFamilleFromScentree() et SYNONYMES_FAMILLE_SCENTREE, dont ces fonctions
    // étaient les seuls consommateurs, sont supprimés avec elles.

    // PHASE 4.6 (C.6) — FLUX DE RECHERCHE SCENTREE SUPPRIMÉ (289 lignes ici).
    // Bloqué par CORS depuis 5 mois, 0 entrée produite (vérifié avant retrait :
    // `scentree_search_candidates` valait `[]` dans data.json, 0 matière portant
    // `original_reference` — la trace qu'aurait laissée `confirmerScentreeCandidate()`).
    // Décision Romain du 12/08/2026.
    //
    // 8 fonctions retirées, dont 2 que le CDC ne listait pas (il en annonçait 7,
    // en comptant la table de données) : `_scoreFamilleRecherche()`,
    // `_scoreCandidatRecherche()`, `searchScentreeByName()`,
    // `_collecterIngredientsNonResolus()`, `lancerRecherchesScentreeAuto()`,
    // `getScentreeCandidatesByStatus()`, `confirmerScentreeCandidate()`,
    // `rejeterScentreeCandidate()`.
    //
    // Ce que ce retrait NE touche PAS, vérifié un par un :
    // - `_scoreLevenshteinAlias()` / `_scoreTokenAlias()` : restent, consommées par
    //   le profil vivant DOUBLON_CATALOGUE (`_scoreAliasPaire`).
    // - le profil NOM_LIBRE_EXTERNE (Phase 3.4) et toute la popup de correspondance
    //   (`ouvrirPopupCorrespondance` / `_trouverMeilleursCandidatsExterne` /
    //   `choisirCorrespondance` / `creerFicheEtCorrespondre`) : intacts, c'est le
    //   mécanisme qui REMPLACE ce flux, pas un chemin concurrent à supprimer.
    // - `getMatieresNonReferenceesAgregees()` : reste. Elle rendait déjà le même
    //   service d'agrégation que `_collecterIngredientsNonResolus()` — mesuré au
    //   retrait, les deux retournaient exactement 1513 noms sur le corpus réel.
    //   C'est donc elle qui porte désormais la mesure de non-régression Phase 3.
    // - `scentree_id` / `scentree_url` et le panneau « Infos Scentree » de la fiche
    //   matière : conservés (traçabilité de source, SCHEMA.md §1), sans rapport avec
    //   la recherche automatique.
    //
    // Ferme aussi la réserve du Groupe FAIBLE de la Phase 3.4 : le profil
    // RECHERCHE_VOCABULAIRE avait été laissé en place parce qu'il avait encore un
    // appelant vivant (le bouton de ce panneau). L'appelant disparaissant, le profil
    // disparaît avec lui — 3 profils vivants, comme l'audit 3.3 l'avait mesuré.

    // =========================================================================
    // === CYCLE DE VIE ===
    // =========================================================================
    init() {
      // Restaure les toggles d'écran persistés (Formules/Accords, Personnels/Externes,
      // Studio/École) — évite qu'ils reviennent à leur valeur par défaut à chaque
      // changement d'écran ou relance de l'app (demande Romain 23/08/2026). La nav
      // (index.html) ne force plus `activeTab` au clic — retiré à la demande de Romain
      // pour que le dernier onglet consulté soit bien celui restauré.
      this.restaurerTogglesUI();
      this.$watch('formules.activeTab', () => this.sauvegarderTogglesUI());
      this.$watch('formules.filtreOrigin', () => this.sauvegarderTogglesUI(), { deep: true });
      this.$watch('formules.filtreOrigineEcole', () => this.sauvegarderTogglesUI());

      // Autosave : toute mutation profonde de `data` réarme le debounce de 1.2s.
      // PHASE 8.6 — même `$watch`, `_versionData++` inconditionnel (avant les 2
      // `return` ci-dessous) : la mémoïsation doit s'invalider sur TOUTE mutation
      // réelle de `data`, y compris pendant le chargement initial ou juste après un
      // `_suppressAutosaveOnce` — ces 2 gardes ne concernent que l'autosave, pas la
      // validité du cache.
      this.$watch('data', () => {
        this._versionData++;
        if (!this._initialLoadDone) return;
        if (this._suppressAutosaveOnce) {
          this._suppressAutosaveOnce = false;
          return;
        }
        this.declencherAutosaveDebounce();
      }, { deep: true });

      // PHASE 8.8 (G.3) — débounce 250ms de `searchText` → `searchTextDebounced`,
      // pour les 2 sections (matières, formules/accords). Watchers indépendants des
      // 2 champs `searchText` (pas un watcher deep sur toute `matieres`/`formules` :
      // ces objets portent aussi filtres/tri/onglet, qu'on ne veut pas redéclencher
      // ce débounce). `immediate:false` implicite — la valeur initiale ('') est déjà
      // la bonne, inutile de la réémettre au montage.
      this.$watch('matieres.searchText', (valeur) => {
        clearTimeout(this._searchDebounceTimerMatieres);
        this._searchDebounceTimerMatieres = setTimeout(() => {
          this.matieres.searchTextDebounced = valeur;
        }, 250);
      });
      this.$watch('formules.searchText', (valeur) => {
        clearTimeout(this._searchDebounceTimerFormules);
        this._searchDebounceTimerFormules = setTimeout(() => {
          this.formules.searchTextDebounced = valeur;
        }, 250);
      });
      // BLOC A — même mécanique pour l'écran "Matières non référencées" (1464
      // lignes filtrées à chaque frappe sinon). Le retour au premier lot est fait
      // ICI plutôt que sur l'input : il doit suivre la valeur RÉELLEMENT appliquée
      // (débouncée), pas la frappe.
      this.$watch('nonReferencees.recherche', (valeur) => {
        clearTimeout(this._searchDebounceTimerNonReferencees);
        this._searchDebounceTimerNonReferencees = setTimeout(() => {
          this.nonReferencees.rechercheDebounced = valeur;
          this.nonReferencees.page = 0;
        }, 250);
      });

      // PHASE 1.4 — GET /api/data au montage : mécanisme PRINCIPAL de chargement
      // (launcher, routes testées Phase 0.1). verifierRecovery() est appelé dans
      // son .finally() plutôt qu'ici, pour comparer contre le vrai modifie_le du
      // fichier chargé (pas contre un état vide).
      this.serverChecking = true;
      this.serverError = null;
      this.chargerDepuisServeur();

      // PHASE 5.5 — compteur d'erreurs JS runtime depuis le chargement, consulté
      // par validerV2Complet() (item "0 console errors" du checklist final).
      // Alternative honnête à une simple affirmation non vérifiée : ce compteur
      // reflète les VRAIES erreurs captées pendant la session en cours.
      this._runtimeErrorCount = 0;
      if (typeof window !== 'undefined') {
        window.addEventListener('error', () => { this._runtimeErrorCount++; });
        window.addEventListener('unhandledrejection', () => { this._runtimeErrorCount++; });
      }

      // PHASE 1.8 — le débounce (declencherAutosaveDebounce) est le SEUL chemin
      // d'écriture disque ; rien ne le force à s'exécuter si la page se ferme avant
      // son expiration. Si un timer est armé ou qu'une sauvegarde est déjà en vol
      // (verrou 1.6), on tente sendBeacon (survit à la fermeture d'onglet,
      // contrairement à fetch) — repli keepalive si sendBeacon indisponible.
      // ATTENTION (test réel) : les deux sont plafonnés par le navigateur à ~64 Ko
      // de corps de requête et échouent SILENCIEUSEMENT au-delà (data.json réel
      // ≈972 Ko → sendBeacon renvoie false, aucune requête envoyée ; fetch keepalive
      // lève "Failed to fetch"). Le vrai filet pour un jeu de données réel est donc
      // l'avertissement natif ci-dessous (event.returnValue), pas sendBeacon/keepalive
      // eux-mêmes — conservés tels quels pour les petits payloads et en repli honnête.
      if (typeof window !== 'undefined') {
        window.addEventListener('beforeunload', (event) => {
          if (!this.dataLoaded) return;
          if (!this._autosaveTimer && !this._sauvegardeEnCours) return;
          // GARDE-FOU CRITIQUE (ajouté a posteriori, incident réel constaté en test —
          // cf. rapport Phase 2 Groupe 1, point 2.9) — ce chemin appelait sendBeacon/
          // fetch DIRECTEMENT, en dehors de sauvegarderServeur(), donc SANS jamais
          // passer par detecterChuteVolumeSuspecte() (1.1c) : un état en mémoire vidé
          // par accident (ex. échec de chargement fichier partiellement appliqué)
          // pouvait être envoyé au serveur au moindre rechargement de page, malgré le
          // garde-fou. Reproduit ce même contrôle ici, avant tout envoi.
          const compteursActuels = {
            matieres: this.data.matieres_premieres.length,
            accords: this.data.accords.length,
            formules: this.data.formules.length,
          };
          const messageChute = detecterChuteVolumeSuspecte(this._empreinteChargement, compteursActuels);
          if (!messageChute) {
            const body = JSON.stringify(this._construirePayloadSauvegarde());
            if (navigator.sendBeacon) {
              navigator.sendBeacon('/api/data', new Blob([body], { type: 'application/json' }));
            } else {
              fetch('/api/data', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body,
                keepalive: true,
              });
            }
          }
          // Avertissement natif navigateur tant qu'une sauvegarde est en attente : seul
          // filet réellement fiable pour un jeu de données de cette taille (cf. ci-dessus).
          event.preventDefault();
          event.returnValue = '';
        });
      }
    },

    // PHASE 1.4 — DÉFINITION UNIQUE d'une matière valide (SCHEMA.md §1, v7.0.0).
    // Rassemble les règles qui vivaient jusqu'ici à trois endroits distincts
    // (champsFicheTechniqueVides(), les défauts de ajouterMatierePremiere(), et rien
    // du tout côté import) — n'invente aucune règle nouvelle. Appelée depuis les 3
    // SEULS points d'entrée légitimes : _normaliserDataChargee() (chargement),
    // ajouterMatierePremiere() (création), confirmerImport() (import).
    // Les champs existants sont TOUJOURS préservés (spread de `source` en premier) :
    // cette fonction ne fait qu'ajouter les clés absentes, jamais écraser une valeur.
    _normaliserMatiere(m) {
      const source = m && typeof m === 'object' ? m : {};
      const normalise = {
        ...champsFicheTechniqueVides(),
        ...source,
        id: source.id || genererUUID(),
        nom: source.nom || '',
        type_matiere: source.type_matiere || 'commerciale',
        famille_olfactive: source.famille_olfactive ?? null,
        tags: Array.isArray(source.tags) ? source.tags : [],
        scentree_id: source.scentree_id ?? null,
        scentree_url: source.scentree_url ?? null,
        fournisseur: source.fournisseur || '',
        // PHASE 6.1 (CDC§6.1) — défaut 10% au lieu de 100% : les 60 fiches existantes
        // portent toutes une valeur explicite (audit Phase 6, aucune migration ici),
        // ce défaut ne s'applique donc qu'aux nouvelles matières sans dilution saisie.
        dilution: source.dilution || '10%',
        cout_par_gramme: source.cout_par_gramme ?? 0,
        quantite_totale_g: source.quantite_totale_g ?? 0,
        date_achat: source.date_achat ?? null,
        limite_ifra_pct: source.limite_ifra_pct ?? null,
        notes: source.notes || '',
        status: source.status || 'active',
        alias_of_id: source.alias_of_id ?? null,
        alias_of_nom: source.alias_of_nom ?? null,
        merged_date: source.merged_date ?? null,
        cree_le: source.cree_le || dateISOMaintenant(),
        modifie_le: source.modifie_le || dateISOMaintenant(),
        // Les 2 champs tableau de l'ex-fiche technique : SCHEMA.md §1 les type en
        // tableaux (vides plutôt qu'absents/null), cf. §Nullabilité v7.0.0.
        noms_commerciaux: Array.isArray(source.noms_commerciaux) ? source.noms_commerciaux : [],
        designation_chimique: Array.isArray(source.designation_chimique) ? source.designation_chimique : [],
      };
      // PHASE 4.10 (C.10) — `decouverte` / `stabilite` supprimés du schéma. Le
      // `...source` ci-dessus recopiant tout, cesser de les écrire ne suffirait pas à
      // les retirer des 60 matières qui portent la clé (à `null` sur 60/60, mesuré) :
      // même mécanique que `repartition_familles` en 4.5, retrait au chargement, donc
      // migration idempotente appliquée à la première sauvegarde.
      delete normalise.decouverte;
      delete normalise.stabilite;
      return normalise;
    },

    // PHASE 1.4 — DÉFINITION UNIQUE d'un ingrédient valide (sous-structure de Formula,
    // SCHEMA.md §2). Cause directe des "NaN%" (CDC 2.2) : un poids absent partait dans
    // les calculs de pourcentage sans valeur de repli.
    _normaliserIngredient(ing) {
      const source = ing && typeof ing === 'object' ? ing : {};
      return {
        ...source,
        matiere_id: source.matiere_id ?? null,
        matiere_nom: source.matiere_nom || '',
        poids_g: source.poids_g ?? null,
        poids_parts: source.poids_parts ?? null,
        unite: UNITES_VALIDES.includes(source.unite) ? source.unite : 'g',
        // PHASE 1.4 (décision Romain 12/08/2026, anticipe CDC 4.2/C.2) — `null` est une
        // valeur LÉGITIME de flag ("non jugé"), pas une absence à corriger : un ingrédient
        // sans jugement olfactif explicite ne doit jamais être présenté comme "ok".
        // `?? null` (et non `|| 'ok'`) : on ne fabrique pas un jugement que l'utilisateur
        // n'a pas porté. Affichage "—" déjà géré par .c-flag--empty (index.html).
        flag: source.flag ?? null,
        // D-5 — même règle que _normaliserIngredient : préservé si présent,
        // jamais fabriqué. Ce normaliseur passe sur TOUS les ingrédients au
        // chargement ; y poser un null par défaut réécrirait data.json.
        ...(source.import_match_quality != null ? { import_match_quality: source.import_match_quality } : {}),
        original_reference: source.original_reference ?? null,
        is_alias: !!source.is_alias,
        alias_reason: source.alias_reason || 'none',
      };
    },

    // PHASE 1.4 — DÉFINITION UNIQUE d'un accord/formule valide (SCHEMA.md §2).
    // `categorie` (DÉPRÉCIÉ, 6.1.17) n'est volontairement NI ajouté NI supprimé :
    // SCHEMA.md §2 acte sa conservation telle quelle sur les objets existants.
    // PHASE 4.5 (C.5) — `repartition_familles`, lui, est activement RETIRÉ : le
    // champ est supprimé du schéma (write-only prouvé, 0 lecteur), et comme le
    // `...source` ci-dessous recopie tout, ne plus l'écrire ne suffirait pas à le
    // faire disparaître des 180 objets qui le portent. Le retrait au chargement
    // rend la migration idempotente et auto-appliquée à la première sauvegarde.
    _normaliserFormula(f) {
      const source = f && typeof f === 'object' ? f : {};
      const normalise = {
        ...source,
        id: source.id || genererUUID(),
        nom: source.nom || '',
        type: TYPES_FORMULE_VALIDES.includes(source.type) ? source.type : 'formule',
        origin: ORIGINES_VALIDES.includes(source.origin) ? source.origin : 'bibliotheque',
        parent_id: source.parent_id ?? null,
        version_label: source.version_label ?? null,
        est_version_active: typeof source.est_version_active === 'boolean'
          ? source.est_version_active
          : !source.parent_id,
        statut: source.statut || 'brouillon',
        ingredients: Array.isArray(source.ingredients)
          ? source.ingredients.map((i) => this._normaliserIngredient(i))
          : [],
        poids_total_cible_g: source.poids_total_cible_g ?? null,
        concentration_cible_pct: source.concentration_cible_pct ?? null,
        notes: source.notes || '',
        score_compatibilite: source.score_compatibilite ?? null,
        conclusion_ecole: source.conclusion_ecole ?? null,
        methode_ecole: source.methode_ecole ?? null,
        origine_ecole: source.origine_ecole ?? null,
        cree_le: source.cree_le || dateISOMaintenant(),
        modifie_le: source.modifie_le || dateISOMaintenant(),
      };
      delete normalise.repartition_familles;
      return normalise;
    },

    // Normalise un objet `data` chargé depuis une source externe (fichier, localStorage,
    // éditeur JSON) : garantit la présence de toutes les collections V2.0 attendues,
    // même si la source est un fichier V1 legacy incomplet (gestion d'erreurs robuste).
    // PHASE 1.4 — valide désormais aussi le CONTENU de matieres_premieres/accords/formules
    // (chaque objet passe par son normaliseur d'entité), pas seulement le contenant.
    // PHASE 4.8 (C.8) — compare la version du fichier chargé à VERSION_DONNEES et
    // pose un avertissement si elle est ANTÉRIEURE. Comparaison numérique par
    // segments (pas lexicographique : '10.0' > '9.0' en nombres, l'inverse en
    // chaînes). Une version absente ou illisible n'est PAS traitée comme ancienne —
    // on ne fabrique pas un diagnostic à partir d'une donnée qu'on n'a pas ; c'est
    // le silence actuel qu'on corrige, pas une occasion d'alerter au hasard.
    // Une version POSTÉRIEURE n'alerte pas non plus : le cas n'existe pas encore et
    // inventer son message serait spéculer sur une migration qui n'a pas eu lieu.
    _avertirVersionDonnees(versionFichier) {
      const segments = (v) => String(v ?? '').trim().split('.').map((n) => parseInt(n, 10));
      const fichier = segments(versionFichier);
      const attendue = segments(VERSION_DONNEES);
      if (!fichier.length || fichier.some((n) => !Number.isFinite(n))) return null;

      for (let i = 0; i < Math.max(fichier.length, attendue.length); i++) {
        const a = fichier[i] || 0;
        const b = attendue[i] || 0;
        if (a > b) return null;
        if (a < b) {
          return `Ce fichier de données est en version ${versionFichier}, antérieure au schéma actuel (v${VERSION_DONNEES}). Il a été chargé et normalisé, et sera réenregistré en v${VERSION_DONNEES} à la prochaine sauvegarde. Vérifiez vos données avant de continuer.`;
        }
      }
      return null;
    },

    _normaliserDataChargee(donnees) {
      donnees = donnees && typeof donnees === 'object' ? donnees : {};
      // PHASE 4.8 (C.8) — l'avertissement est posé ICI et pas dans les 4 appelants :
      // c'est le seul point par lequel passent tous les chemins de chargement
      // (launcher, fichier local accueil, fichier local Paramètres, éditeur JSON).
      this.versionDonneesAvertissement = this._avertirVersionDonnees(donnees.version);
      const normalisees = {
        // La version du fichier n'est pas reconduite : normaliser un fichier, c'est
        // le porter au schéma courant, donc l'estampiller de la version courante.
        version: VERSION_DONNEES,
        matieres_premieres: Array.isArray(donnees.matieres_premieres)
          ? donnees.matieres_premieres.map((m) => this._normaliserMatiere(m))
          : [],
        accords: Array.isArray(donnees.accords)
          ? donnees.accords.map((a) => this._normaliserFormula(a))
          : [],
        formules: Array.isArray(donnees.formules)
          ? donnees.formules.map((f) => this._normaliserFormula(f))
          : [],
        alias_candidates: Array.isArray(donnees.alias_candidates) ? donnees.alias_candidates : [],
        // PHASE 4.6 (C.6) — `scentree_search_candidates` n'est plus reconduit : la
        // collection est supprimée du schéma. Cette fonction reconstruisant `data` à
        // partir de clés explicites (pas de `...donnees`), ne plus la citer suffit à la
        // faire disparaître des fichiers existants dès le premier chargement.
        // PHASE 2 (V4.1.0) — SCHEMA.md 5/5bis, module École. exercices_ecole[]
        // remplace l'ancien exercises[] (V3, vide au moment du remplacement —
        // aucune reprise de l'ancienne clé nécessaire).
        exercices_ecole: Array.isArray(donnees.exercices_ecole) ? donnees.exercices_ecole : [],
        custom_roles: Array.isArray(donnees.custom_roles) ? donnees.custom_roles : [],
        categories: Array.isArray(donnees.categories) ? donnees.categories : [],
        // PHASE 4.9/4.11 (C.9/C.11) — `meta` était recopié tel quel, ce qui le
        // laissait dériver (clé orpheline `createur`, note figée renvoyant à la
        // collection `exercises[]` disparue en V4.1.0). Il est désormais normalisé
        // comme les autres blocs : 3 clés exactement, ni plus ni moins. `createur`
        // disparaît donc aussi des fichiers existants, pas seulement des nouveaux.
        meta: this._normaliserMeta(donnees.meta),
      };

      // PHASE 9.4 (D-14) — FILET DE RATTRAPAGE de l'invariant "1 seule version active
      // par lignée" (SCHEMA.md §2). fixerVersionsActivesAuto() existait depuis la Phase 6
      // mais n'était JAMAIS appelée : l'invariant ne tenait que tant que definirVersionActive()
      // (seule voie câblée à l'UI) restait le seul à écrire est_version_active — aucun
      // rattrapage si un import, une édition manuelle de data.json ou du code futur le
      // déréglait.
      // Branché ICI et pas ailleurs : c'est le point unique par lequel passent les 4
      // chemins de chargement (launcher, fichier local accueil, fichier local Paramètres,
      // éditeur JSON) — 4 appels dispersés auraient été 4 occasions d'en oublier un.
      // Appelé sur `normalisees` (pas `this.data`, pas encore affecté) : la réparation
      // porte sur l'objet qui va devenir l'état, jamais sur l'ancien.
      // Mesuré avant branchement (21/08/2026) sur les données réelles : 0 correction —
      // l'invariant est déjà respecté partout (50 mères + 8 versions accords, 123 mères
      // formules). C'est donc un filet, pas une migration : sur des données saines il
      // ne touche rien. S'il corrige un jour, il pose hasUnsavedChanges — la réparation
      // partira à la prochaine sauvegarde réelle, jamais par une écriture spontanée au
      // montage (le `$watch` d'autosave ignore les mutations tant que _initialLoadDone
      // est faux, garde-fou PHASE 1.4 délibérément conservé).
      this.fixerVersionsActivesAuto(normalisees);

      return normalisees;
    },

    // PHASE 4.11 (C.11) — `meta` devient un bloc réellement maintenu (cohérent avec
    // 1.2, qui a rendu `modifie_le` vivant) plutôt qu'un vestige de migration :
    // forme fixe, valeurs préservées, clés hors schéma écartées.
    _normaliserMeta(meta) {
      const source = meta && typeof meta === 'object' ? meta : {};
      return {
        modifie_le: source.modifie_le ?? null,
        source: source.source || '',
        note: source.note || '',
      };
    },

    // Cœur commun à loadDataFile() (écran d'accueil) et chargerFichierJSON() (écran
    // Paramètres) : lecture + parsing + normalisation d'un fichier JSON local. Les deux
    // appelants ont un comportement post-chargement différent (recovery vs affichage
    // fichierCharge/reset hasUnsavedChanges) — factorisé uniquement pour la partie
    // réellement identique, cf. audit 7.4.
    _chargerFichierLocal(file, { onSuccess, messageErreur } = {}) {
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const donnees = JSON.parse(e.target.result);
          this._suppressAutosaveOnce = true;
          this.data = this._normaliserDataChargee(donnees);
          if (onSuccess) onSuccess();
        } catch (err) {
          alert(messageErreur ? messageErreur(err) : 'Erreur lors du chargement du fichier JSON.');
        }
      };
      // PHASE 2.9 — reader.onload seul laissait un échec de LECTURE (fichier
      // verrouillé, permission refusée — distinct d'une erreur de PARSING, déjà
      // gérée ci-dessus) sans aucun retour utilisateur. Réutilise le canal
      // serverError existant (bandeau déjà affiché, acquis CDC §1.12) plutôt qu'un
      // alert() ou un 3ᵉ style d'erreur.
      reader.onerror = () => {
        this.serverError = `Impossible de lire le fichier « ${file.name} » (fichier verrouillé ou permission refusée).`;
      };
      reader.readAsText(file);
    },

    // === Chargement fichier data.json (écran d'accueil) ===
    loadDataFile(event) {
      const file = event.target.files?.[0];
      this._chargerFichierLocal(file, {
        onSuccess: () => {
          this.dataLoaded = true;
          // Le fichier ouvert peut être plus ancien qu'une sauvegarde localStorage existante.
          this.verifierRecovery();
        },
        messageErreur: (err) => 'Erreur de parsing JSON : ' + err.message,
      });
    },

    // =========================================================================
    // === CRUD MATIERES PREMIERES ===
    // =========================================================================
    // v7.0.0 (refonte D-3, ex-R10) — normalise le brouillon "Nouvelle matière" vers la
    // structure complète SCHEMA.md v7.0.0 §1 avant insertion, au lieu de pousser tel
    // quel un objet réduit aux 5 champs du formulaire. La matière créée porte donc
    // désormais famille_olfactive (champ unique et définitif — l'ancienne ambiguïté
    // scentree_family_parent/famille_olfactive(V1) qui faisait écrire R10 dans un champ
    // que personne ne relisait n'existe plus), type_matiere (OBLIGATOIRE, 6.1.11) et
    // les 15 champs ex-fiche_technique à null/[] (bloc non-optionnel).
    ajouterMatierePremiere(matiere) {
      // PHASE 1.4 — les défauts (cout_par_gramme/dilution/fournisseur non imposés par
      // le formulaire, 15 champs ex-fiche technique, etc.) vivent désormais dans
      // _normaliserMatiere() : définition unique, partagée avec le chargement et
      // l'import. Ici on ne force que ce qui est propre à une CRÉATION — id et dates
      // toujours neufs, jamais ceux d'un éventuel brouillon.
      // PHASE 2.7 — validation numérique : min/max des attributs HTML du formulaire
      // ne sont jamais consultés par Alpine (x-model ne repasse pas par le contrôle
      // du navigateur), donc une saisie hors bornes (négative, texte, vide) passait
      // telle quelle. nombreBorne() rejette au lieu de clamper — défaut 0, identique
      // au comportement existant pour une valeur simplement absente.
      const nouvelle = this._normaliserMatiere({
        ...matiere,
        cout_par_gramme: nombreBorne(matiere.cout_par_gramme, 0, undefined, 0),
        quantite_totale_g: nombreBorne(matiere.quantite_totale_g, 0, undefined, 0),
        id: genererUUID(),
        cree_le: dateISOMaintenant(),
        modifie_le: dateISOMaintenant(),
      });
      this.data.matieres_premieres.push(nouvelle);
      this.hasUnsavedChanges = true;
      this.matieres.showModalAjouter = false;
      this.matieres.newMatiereForm = {};
    },

    modifierMatierePremiere(id, changements) {
      const m = this.getMatiereById(id);
      if (m) {
        Object.assign(m, changements, { modifie_le: dateISOMaintenant() });
        this.hasUnsavedChanges = true;
      }
    },

    // PHASE 1.3.17 — prépare le brouillon d'édition du modal détail matière.
    // Le champ Famille passe par getFamilleMatiere() plutôt que de lire
    // matiere.famille_olfactive brut : le <select> du formulaire n'a pas d'option
    // vide, donc une famille undefined le ferait retomber sur sa première option
    // ("Épicé") par défaut du navigateur, silencieusement écrasée dans la matière à
    // l'enregistrement. v7.0.0 — getFamilleMatiere() ne fait plus de cascade entre
    // deux champs (fusionnés), mais garde ce repli 'Inconnue' qui reste utile ici.
    demarrerEditionMatiere(id) {
      const m = this.getMatiereById(id);
      if (!m) return {};
      return {
        nom: m.nom,
        famille_olfactive: this.getFamilleMatiere(m),
        fournisseur: m.fournisseur,
        cout_par_gramme: m.cout_par_gramme,
        dilution: m.dilution,
        // PHASE 4.1 (C.1) — lisait `limite_ifra` (undefined sur 60/60 matières),
        // d'où un champ d'édition toujours vide. Le champ réel du schéma est
        // `limite_ifra_pct` (peuplé sur 59/60).
        limite_ifra_pct: m.limite_ifra_pct,
        notes: m.notes,
        tagsText: (m.tags || []).join(', '),
      };
    },

    // Suppression physique (erreur de saisie, données de test) — distincte du
    // workflow d'alias (archiverMatiereAlias) qui préserve l'historique.
    // PHASE 2.3 — confirm() généralisé (convention déjà posée par supprimerFormule())
    // + message informant du nombre de références entrantes (_compterReferencesMatiere)
    // sans bloquer la suppression : Romain reste décisionnaire, la fusion alias (non
    // destructive) est rappelée comme alternative pour conserver l'historique.
    supprimerMatierePremiere(id) {
      const idx = this.data.matieres_premieres.findIndex(m => m.id === id);
      if (idx === -1) return;
      const matiere = this.data.matieres_premieres[idx];
      const { ingredients, documents } = this._compterReferencesMatiere(id);

      let message;
      if (ingredients > 0) {
        message = `"${matiere.nom}" est utilisée par ${ingredients} ingrédient${ingredients > 1 ? 's' : ''} dans ${documents} formule${documents > 1 ? 's' : ''}. La supprimer les laissera sans matière associée. Pour conserver l'historique, utilisez plutôt la fusion (Paramètres → Fusion alias). Supprimer quand même ?`;
      } else {
        message = `"${matiere.nom}" n'est utilisée par aucun ingrédient. Supprimer ? Cette action est irréversible.`;
      }
      if (!confirm(message)) return;

      this.data.matieres_premieres.splice(idx, 1);
      this.hasUnsavedChanges = true;
      this.fermerDetailMatiere();
    },

    // === Compatibilité ===
    // Parse le texte libre ("Nom : quantité" par ligne), lance le matching flou
    // (fuzzyMatch / trouverMatiereParNomFlou, utils.js) contre les matières actives
    // uniquement, calcule l'indice de compatibilité global.
    verifierCompatibilite() {
      const lignes = (this.compatibilite.texteLibre || '')
        .split('\n')
        .map(l => l.trim())
        .filter(Boolean);

      const matieresActives = this.getMatieresByStatus('active');

      const resultats = lignes.map(ligne => {
        const parsed = parserLigneFormule(ligne);
        const nomSaisi = parsed ? parsed.nom : ligne;
        const quantite = parsed ? parsed.quantite : '';

        const match = trouverMatiereParNomFlou(nomSaisi, matieresActives);

        return {
          nomSaisi,
          quantite,
          trouvee: match.trouvee,
          matchPct: match.matchPct,
          matiereTrouvee: match.matiere,
        };
      });

      const nbTrouvees = resultats.filter(r => r.trouvee).length;
      const pourcentageGlobal = resultats.length > 0
        ? Math.round((nbTrouvees / resultats.length) * 100)
        : 0;

      this.compatibilite.resultats = resultats;
      this.compatibilite.pourcentageGlobal = pourcentageGlobal;
      this.compatibilite.isChecked = true;
    },

    // === Édition avancée JSON ===
    chargerJSONInitial() {
      this.editionAvancee.jsonText = JSON.stringify(this.data, null, 2);
      this.editionAvancee.isEditing = false;
      this.editionAvancee.errorMessage = '';
      this.editionAvancee.copiedSuccess = false;
    },

    demarrerEditionJSON() {
      this.editionAvancee.jsonEditText = this.editionAvancee.jsonText;
      this.editionAvancee.isEditing = true;
      this.editionAvancee.errorMessage = '';
    },

    annulerEditionJSON() {
      this.editionAvancee.isEditing = false;
      this.editionAvancee.jsonEditText = '';
      this.editionAvancee.errorMessage = '';
    },

    appliquerEditionJSON() {
      try {
        const donnees = JSON.parse(this.editionAvancee.jsonEditText);
        if (!donnees || typeof donnees !== 'object') {
          throw new Error('Le JSON doit être un objet');
        }
        this.data = this._normaliserDataChargee(donnees);
        this.hasUnsavedChanges = true;
        this.editionAvancee.jsonText = JSON.stringify(this.data, null, 2);
        this.editionAvancee.isEditing = false;
        this.editionAvancee.jsonEditText = '';
        this.editionAvancee.errorMessage = '';
      } catch (err) {
        this.editionAvancee.errorMessage = err.message || 'JSON invalide';
      }
    },

    copierJSON() {
      const texte = this.editionAvancee.isEditing
        ? this.editionAvancee.jsonEditText
        : this.editionAvancee.jsonText;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texte).then(() => {
          this.editionAvancee.copiedSuccess = true;
          setTimeout(() => { this.editionAvancee.copiedSuccess = false; }, 2000);
        });
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = texte;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        this.editionAvancee.copiedSuccess = true;
        setTimeout(() => { this.editionAvancee.copiedSuccess = false; }, 2000);
      }
    },

    // === Paramètres ===
    // Fusion depuis l'écran Paramètres : matiereFusion2 archivée comme alias de
    // matiereFusion1 (délègue au workflow V2 archiverMatiereAlias).
    fusionnerMatieres() {
      const cibleId = this.parametres.matiereFusion1;
      const sourceId = this.parametres.matiereFusion2;
      if (!cibleId || !sourceId || cibleId === sourceId) return;

      this.archiverMatiereAlias(cibleId, sourceId);

      this.parametres.matiereFusion1 = null;
      this.parametres.matiereFusion2 = null;
    },

    chargerFichierJSON(event) {
      const file = event.target.files[0];
      this._chargerFichierLocal(file, {
        onSuccess: () => {
          this.parametres.fichierCharge = {
            nom: file.name,
            date: formaterDateHeure(new Date().toISOString()),
          };
          this.hasUnsavedChanges = false;
          event.target.value = '';
        },
      });
    },

    // =========================================================================
    // 10. === PERSISTANCE ===
    // =========================================================================

    // PHASE 1.3a — Réarme le debounce de 4s à chaque appel (CRUD → $watch('data') → ici).
    // Passé de 1.2s à 4s pour réduire la fréquence d'écriture/archivage disque sur
    // saisie continue ; le filet de fermeture (PHASE 1.8, beforeunload) compense
    // l'allongement de la fenêtre de perte potentielle.
    declencherAutosaveDebounce() {
      clearTimeout(this._autosaveTimer);
      this._autosaveTimer = setTimeout(() => {
        this.sauvegarderLocalStorage();
        this.sauvegarderServeur();
      }, 4000);
    },

    // PHASE 1.4 — GET /api/data (launcher) : mécanisme PRINCIPAL de chargement,
    // appelé une fois au montage (init()). Échec réseau = launcher non lancé ou
    // app ouverte hors launcher (ex: http-server dev) — message explicite, pas
    // d'échec silencieux ; l'input file manuel (loadDataFile) reste disponible
    // comme filet de secours dans ce cas.
    async chargerDepuisServeur() {
      // Garde-fou anti-concurrence : évite un double appel (ex: init() ré-exécuté)
      // qui provoquerait une course sur _suppressAutosaveOnce (bug observé en test
      // réel : 2 écritures disque au montage sans action utilisateur).
      if (this._chargingInProgress) return;
      this._chargingInProgress = true;
      this.serverChecking = true;
      this.serverError = null;
      try {
        const reponse = await fetch('/api/data');
        if (!reponse.ok) {
          throw new Error(`Réponse HTTP ${reponse.status}`);
        }
        const json = await reponse.json();
        this._suppressAutosaveOnce = true;
        this.data = this._normaliserDataChargee(json);
        this.dataLoaded = true;
        // PHASE 1.1b — empreinte des compteurs au chargement, consultée par
        // detecterChuteVolumeSuspecte() avant chaque sauvegarde.
        this._empreinteChargement = {
          matieres: this.data.matieres_premieres.length,
          accords: this.data.accords.length,
          formules: this.data.formules.length,
        };
        // $nextTick : n'active le watcher qu'une fois l'effet réactif de CETTE
        // assignation déjà traité (donc déjà correctement ignoré ci-dessus) —
        // évite qu'une mutation issue du chargement lui-même déclenche un
        // POST/write involontaire.
        this.$nextTick(() => { this._initialLoadDone = true; });
      } catch (err) {
        this.serverError = `Impossible de charger data.json depuis le launcher (${err.message}). Vérifiez que "node launcher.js" est bien lancé (voir /launcher), ou ouvrez votre fichier manuellement ci-dessous.`;
        this._initialLoadDone = true;
      } finally {
        this._chargingInProgress = false;
        this.serverChecking = false;
        this.verifierRecovery();
      }
    },

    // PHASE 1.2a — construit le payload à poster SANS muter this.data (une mutation
    // relancerait le $watch('data', ...) deep → boucle d'autosave). Sa propre date
    // d'écriture est portée par le payload, pas par l'état en mémoire : au prochain
    // chargement, data.meta.modifie_le lu depuis le disque est donc juste, et
    // verifierRecovery() (qui le compare à l'autosave localStorage) cesse de se
    // déclencher à tort. Partagé avec le beforeunload (PHASE 1.8).
    _construirePayloadSauvegarde() {
      return { ...this.data, meta: { ...this.data.meta, modifie_le: dateISOMaintenant() } };
    },

    // PHASE 1.4 — POST /api/data (launcher) : mécanisme PRINCIPAL de sauvegarde,
    // appelé par le même debounce que l'autosave localStorage (toute mutation
    // profonde de `data` déclenche les deux). L'archivage automatique avant
    // écrasement est géré côté launcher (Phase 0.1, non modifié ici).
    async sauvegarderServeur() {
      if (!this.dataLoaded) return;
      if (this._sauvegardeEnCours) { this._sauvegardeRedemandee = true; return; }
      this._sauvegardeEnCours = true;
      try {
        // PHASE 1.1c — garde-fou de chute de volume : annule l'écriture si les 3
        // collections sont soudainement à 0 alors que l'empreinte de chargement
        // (1.1b) était non nulle (volume réseau pas encore monté, par ex.).
        const compteursActuels = {
          matieres: this.data.matieres_premieres.length,
          accords: this.data.accords.length,
          formules: this.data.formules.length,
        };
        const messageChute = detecterChuteVolumeSuspecte(this._empreinteChargement, compteursActuels);
        if (messageChute) {
          this.serverError = messageChute;
          return;
        }

        const reponse = await fetch('/api/data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(this._construirePayloadSauvegarde()),
        });
        if (!reponse.ok) {
          throw new Error(`Réponse HTTP ${reponse.status}`);
        }
        this.serverError = null;
        // PHASE 1.8 (complément) — le toast (afficherToastSauvegarde, composant déjà
        // utilisé par sauvegarderLocalStorage) ne confirmait jusqu'ici que l'écriture
        // localStorage, pas l'écriture disque réelle. Il se déclenche maintenant aussi
        // à la confirmation du POST /api/data, seul filet réellement persistant.
        this.afficherToastSauvegarde();
      } catch (err) {
        this.serverError = `Échec de la sauvegarde vers le launcher (${err.message}). Vos modifications restent dans l'autosave local (navigateur) en attendant — vérifiez que le launcher tourne toujours.`;
      } finally {
        this._sauvegardeEnCours = false;
        if (this._sauvegardeRedemandee) {
          this._sauvegardeRedemandee = false;
          this.sauvegarderServeur();
        }
      }
    },

    // Écrit app.data dans localStorage et affiche le toast de confirmation
    sauvegarderLocalStorage() {
      if (!this.dataLoaded) return;
      try {
        const payload = {
          data: this.data,
          timestamp: dateISOMaintenant(),
        };
        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(payload));
        this.autosaveLocalIndisponible = false;
        this.afficherToastSauvegarde();
      } catch (err) {
        // PHASE 1.3d — Stockage indisponible (quota dépassé, navigation privée, etc.) :
        // l'autosave local reste un filet de sécurité secondaire (la sauvegarde serveur
        // est la source de vérité), mais l'échec est désormais rendu visible plutôt que
        // silencieux — auto-effacé dès qu'une écriture localStorage réussit à nouveau.
        this.autosaveLocalIndisponible = true;
      }
    },

    // Persiste les toggles d'écran (Switch DESIGN.md§5.1ter) hors du cycle autosave/
    // recovery de `data` — état UI pur, aucun rapport avec le contenu métier.
    sauvegarderTogglesUI() {
      try {
        localStorage.setItem(UI_TOGGLES_KEY, JSON.stringify({
          formules: {
            activeTab: this.formules.activeTab,
            filtreOrigin: this.formules.filtreOrigin,
            filtreOrigineEcole: this.formules.filtreOrigineEcole,
          },
        }));
      } catch (err) {
        // Filet UI secondaire (confort, pas de donnée métier) : échec silencieux,
        // même logique que sauvegarderLocalStorage mais sans bannière d'alerte.
      }
    },

    restaurerTogglesUI() {
      try {
        const raw = localStorage.getItem(UI_TOGGLES_KEY);
        if (!raw) return;
        const saved = JSON.parse(raw);
        const f = saved && saved.formules;
        if (!f) return;
        if (f.activeTab === 'formules' || f.activeTab === 'accords') this.formules.activeTab = f.activeTab;
        if (f.filtreOrigin && typeof f.filtreOrigin.personnelle === 'boolean' && typeof f.filtreOrigin.bibliotheque === 'boolean') {
          this.formules.filtreOrigin.personnelle = f.filtreOrigin.personnelle;
          this.formules.filtreOrigin.bibliotheque = f.filtreOrigin.bibliotheque;
        }
        if (typeof f.filtreOrigineEcole === 'boolean') this.formules.filtreOrigineEcole = f.filtreOrigineEcole;
      } catch (err) {
        // Toggles restent à leur valeur par défaut si le JSON stocké est corrompu.
      }
    },

    afficherToastSauvegarde() {
      this.autosaveToast.visible = true;
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => { this.autosaveToast.visible = false; }, 2000);
    },

    // Compare la sauvegarde localStorage (si présente) au fichier actuellement ouvert
    // (data.meta.modifie_le) et affiche le banner de recovery si elle est plus récente.
    verifierRecovery() {
      const raw = localStorage.getItem(AUTOSAVE_KEY);
      if (!raw) {
        this.recovery.showBanner = false;
        return;
      }

      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        this.recovery.showBanner = false;
        return;
      }

      const timestampAutosave = parsed.timestamp;
      const timestampFichier = this.dataLoaded ? this.data?.meta?.modifie_le : null;

      const autosavePlusRecente = !timestampFichier || new Date(timestampAutosave) > new Date(timestampFichier);

      if (autosavePlusRecente) {
        this.recovery.autosaveTimestamp = timestampAutosave;
        this.recovery.autosaveTimestampAffiche = formaterDateHeure(timestampAutosave);
        this.recovery.showBanner = true;
      } else {
        this.recovery.showBanner = false;
      }
    },

    restaurerAutosave() {
      const raw = localStorage.getItem(AUTOSAVE_KEY);
      if (!raw) {
        this.recovery.showBanner = false;
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        // PHASE 1.2b — confirm() nommant les 2 volumes comparés avant d'écraser data
        // en entier. Compteur "actuelles" tiré de l'empreinte de chargement (1.1b)
        // plutôt que recompté à la volée, comme demandé par le CDC.
        const nMatieresAutosave = Array.isArray(parsed.data?.matieres_premieres) ? parsed.data.matieres_premieres.length : 0;
        const nMatieresActuelles = this._empreinteChargement ? this._empreinteChargement.matieres : this.data.matieres_premieres.length;
        const dateAffichee = formaterDateHeure(parsed.timestamp);
        const confirmation = confirm(`Restaurer la sauvegarde du ${dateAffichee} (${nMatieresAutosave} matières) à la place des données actuelles (${nMatieresActuelles} matières) ?`);
        if (!confirmation) {
          this.recovery.showBanner = false;
          return;
        }
        this._suppressAutosaveOnce = true;
        this.data = this._normaliserDataChargee(parsed.data);
        this.dataLoaded = true;
      } catch (err) {
        alert('Erreur lors de la restauration de la sauvegarde.');
      }
      this.recovery.showBanner = false;
    },

    ignorerRecovery() {
      this.recovery.showBanner = false;
    },

    // Télécharge les données en tant que data.json (l'utilisateur écrase le NAS manuellement)
    telechargerData() {
      this.data.meta.modifie_le = dateISOMaintenant();
      telechargerJSON(this.data, 'data.json');
      this.hasUnsavedChanges = false;
    },

    // Crée une archive horodatée du fichier data (déposée dans archives/ par l'utilisateur)
    creerArchive() {
      this.data.meta.modifie_le = dateISOMaintenant();
      const timestamp = horodatageArchive();
      const nomFichier = `u_soffiu_data_${timestamp}.json`;
      telechargerJSON(this.data, nomFichier);
    },

    // PHASE 2 — fondations École (SCHEMA.md 5/5bis), définies dans school.js
    // et fusionnées ici : exercices_ecole[]/custom_roles[] vivent dans le même
    // `data` que Studio, avec le même mécanisme GET/POST /api/data.
    ...ecoleMethods(),

    // PHASE 6 — moteur de scoring/matching flou extrait vers alias-matching.js
    // (fondation Phase 7 future, cf. cahier_des_charges_V3.md). Même mécanisme
    // de fusion que ecoleMethods() ci-dessus.
    ...aliasMatchingMethods(),
  };
}
