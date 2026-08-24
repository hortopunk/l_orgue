# Audit performance — L'Orgue (2026-08-24)

Audit en lecture/mesure uniquement. **0 modification de code appliquée.** Logiciel lancé en conditions réelles via le launcher (`node launcher/launcher.js`, port 3847), mesures prises avec les API navigateur (Navigation Timing, Resource Timing, `PerformanceObserver` longtask, appels directs des fonctions Alpine exposées) et le Console tab.

## Méthodologie et limites (à lire avant les chiffres)

- **Navigateur de mesure** : Chromium (pane intégré à l'outil d'audit), pas Firefox. Firefox est la cible officielle du logiciel (cf. contexte projet) — les millisecondes brutes ne sont donc pas garanties identiques sur Firefox, mais les *causes* identifiées (volumétrie, nombre de nœuds DOM créés, JIT CSS au runtime) sont indépendantes du moteur et resteront valables.
- **Le pane navigateur est resté hors-composition ("hidden") pendant une bonne partie de la session** (confirmé : `document.hidden === true`, captures d'écran impossibles — "the page is not compositing frames"). Conséquence pratique : `requestAnimationFrame` ne se déclenche jamais en tab masqué (throttling navigateur), donc les mesures de "paint settle" par double-rAF ont été abandonnées au profit de `performance.now()` autour d'appels synchrones + `PerformanceObserver({entryTypes:['longtask']})` — ces deux techniques ne sont **pas** affectées par le mode arrière-plan (le temps d'exécution JS réel n'est pas ralenti, seul le *déclenchement différé* de rAF/timers l'est). Aucune capture d'écran visuelle n'a donc pu être produite pour ce rapport ; tous les constats reposent sur des chiffres, pas sur une inspection visuelle du rendu.
- **Périmètre couvert en profondeur** : chargement initial, Accueil Matières, Accueil Formules/Accords, Fiche Matière, Fiche Formule (petite et grosse), Builder (édition, petite et grosse formule), écran Matières non référencées (agrégation, filtres, groupement, analyse de candidats). **Non couvert en détail** (hors budget de cette passe) : les 4 formulaires de méthode École (Jean Carles, Simplifiée, Articulation Horizontale, Construction par Fonctions) au-delà du dashboard, l'écran Compatibilité, l'écran Import. À auditer séparément si Romain le souhaite.
- Le chargement initial a été mesuré deux fois (reload complet) pour vérifier la reproductibilité — les deux mesures sont cohérentes (voir §1).
- **Effet de bord détecté et corrigé en cours d'audit** : ouvrir le Builder sur une formule d'origine "bibliothèque" (`builderDemarrer('fm-nefs-641163')`, mesure du D2) a déclenché le comportement applicatif existant de fork silencieux vers une copie personnelle (`forkFormuleExterneEnPersonnel`, cf. app.js ~L2175) — comportement normal du logiciel en usage réel, mais non souhaité dans le cadre d'un audit "0 modification". L'autosave du launcher a persisté ce fork sur `data/data.json` (124 formules au lieu de 123). Détecté par comparaison avec l'archive automatique du launcher (`archive/data_24-08-2026_11-47-11.json`, prise juste avant cette écriture) et **corrigé immédiatement** : `data/data.json` restauré depuis cette archive, formule forkée supprimée, `data.json` revenu à son état exact d'avant l'audit (123 formules, vérifié champ par champ). Aucune autre partie des données n'a été affectée (matières, accords, exercices École, alias identiques bit à bit).

## 1. Tableau des mesures

| Écran / Action | Métrique mesurée | Valeur | Seuil franchi |
|---|---|---|---|
| Chargement initial (mesure 1) | `window.load` (Navigation Timing) | 3090 ms | **O** (>1s) |
| Chargement initial (mesure 2, reload) | `window.load` | 4850 ms | **O** (>1s) |
| Chargement initial | Dernière requête réseau terminée (fonts) | 818–861 ms | — |
| Chargement initial | Écart réseau-fini → `load` (donc 100% CPU) | 2325–3989 ms | **O** |
| Chargement initial | `DOMContentLoaded` | 765–813 ms | Non |
| Chargement initial | fetch + `JSON.parse()` de `data.json` (1,12 Mo) | 86 ms | Non |
| Chargement initial | `_normaliserDataChargee()` (69 matières + 187 accords/formules) | 14,6 ms | Non |
| Chargement initial | Nœuds DOM juste après `load` (1 seul écran visible) | 1604 | Info |
| Console (tous écrans) | Warning répété à chaque chargement | `cdn.tailwindcss.com should not be used in production` | **O** (signal officiel Tailwind) |
| Console (tous écrans testés) | Erreurs JS | 0 | Non |
| Accueil Matières (68/69) | `matieresFiltrees()` (recherche texte) | 1,5–2,7 ms | Non |
| Accueil Formules (123 formules) | `formulesUniquementFiltrées()` | 3,2 ms | Non |
| Accueil Accords (64 accords) | `accordsFiltrés()` | 0,3–1 ms | Non |
| Accueil Formules/Accords (187 items) | `_calculerRepartitionFamillesParId()` passe froide sur tous les items | 4,4 ms total (mémoïsé ensuite, 0 ms) | Non |
| Fiche Matière (détail) | Montage (`x-if`) : nœuds DOM ajoutés / longtask | +146 nœuds / 150 ms | Limite (~150ms, seuil perceptible) |
| Fiche Formule détail, 4 ingrédients | Longtask montage+démontage | 151 ms | Limite |
| Fiche Formule détail, 66 ingrédients ("NEFS 641163") | Longtask montage | 523 ms / +1997 nœuds DOM | **O** (>500ms) |
| Builder (édition), 4 ingrédients | (non isolé séparément — coût comparable fiche détail) | — | — |
| **Builder (édition), 66 ingrédients** | **Longtasks cumulés au montage** | **1696 + 113 + 391 = 2200 ms / +3191 nœuds DOM** | **O (sévère, >2s)** |
| Builder | `builderCalculerRepartitionFamilles()` seule (66 ingrédients) | 1,77 ms/appel | Non (n'explique pas le coût ci-dessus) |
| Builder | Autocomplete ingrédient (`builderIngredientsAutocomplete()`) | O(69), négligeable | Non |
| Non référencées (agrégation) | `getMatieresNonReferenceesAgregees()` (1349 entrées, 4145 ingrédients scannés) | 0,2 ms (mémoïsé) | Non |
| Non référencées | `nonReferenceesFiltrees()` (texte + filtre candidat) | 3,2–3,9 ms | Non |
| Non référencées | Pagination | 50 items/page rendus (pas 1464) | Non — bonne pratique déjà en place |
| **Non référencées — "Analyser les candidats"** | **Durée totale (1349 entrées × 69 matières actives, scoring flou)** | **27,5 s** (mesuré en conditions réelles) | **O** |
| Non référencées — Analyse candidats | Longtasks par lot (54 lots de 25 entrées, `setTimeout(0)` entre lots) | ~400–500 ms/lot, max 906 ms | **O** (chaque lot dépasse largement le seuil de fluidité ~50-100ms) |
| École (dashboard) | Rendu dashboard + historique (3 exercices) | Rapide, pas de longtask notable | Non |

*Seuils de référence utilisés : <100ms = perçu instantané, 100–300ms = perceptible mais acceptable, 300ms–1s = gênant, >1s = interruption de flux ; un "longtask" navigateur est par définition ≥50ms de blocage du thread principal.*

## 2. Liste des défauts identifiés

- **D1 — Chargement initial lent (2,3 à 4,0 s de travail CPU pur, sans aucune activité réseau)**
- **D2 — Builder : gel de ~2,2 s à l'ouverture d'une formule à 66 ingrédients**
- **D3 — Fiches détail (Matière/Formule) : coût d'ouverture qui grossit avec le nombre d'ingrédients, jusqu'à 523 ms**
- **D4 — "Analyser les candidats" (Non référencées) : à-coups de ~450 ms toutes les 450 ms pendant 27,5 s**

Aucun défaut structurel trouvé sur : Accueil Matières, Accueil Formules/Accords, l'agrégation et les filtres de l'écran Non référencées, le calcul de répartition des familles pris isolément, l'École (dashboard). Ces zones portent déjà de nombreuses traces de passes d'optimisation antérieures (mémoïsation par version de données, debounce 250ms, pagination, index inversé pour le groupement) — confirmées efficaces par mesure directe.

## 3. Détail par défaut — cause, solutions, risque de régression

Classés par risque de régression **croissant** (de la correction la plus sûre à la plus large).

### D4 — Analyse candidats (Non référencées) : à-coups de ~450 ms par lot — Risque **Faible**

**Cause précise (mesurée)** : `lancerAnalyseCandidats()` (app.js) traite les 1349 entrées par lots de 25 (`setTimeout(0)` entre lots, pour ne pas geler l'interface en une seule fois — déjà un correctif documenté dans le code, mesuré à 36,5 s en bloc avant chunking). Mais **chaque lot de 25 est lui-même une tâche synchrone de 400 à 906 ms** (`PerformanceObserver` longtask confirmé), soit 8 à 18× le seuil de fluidité perceptible. Le découpage évite le gel total, mais ne le rend pas fluide : pendant les 27,5 s de l'opération, l'utilisateur ressent un à-coup net environ deux fois par seconde s'il essaie d'interagir ailleurs (scroll, clic).

**Solution(s) possibles** :
- Réduire la taille du lot (ex. 5 au lieu de 25) : le total prendra un peu plus longtemps (overhead de plus de `setTimeout`) mais chaque à-coup individuel passera sous ~100 ms, imperceptible. Changement isolé à une constante dans une seule fonction.
- Alternative plus ambitieuse : déplacer le scoring dans un Web Worker (aucun gel du tout, même par à-coups) — plus de travail, mais même périmètre (1 fonction, 1 écran), 0 changement de données.

**Risque** : Faible — isolé à une seule fonction, un seul écran (Non référencées), 0 changement de structure de données ni de logique métier partagée. Aucune autre partie de l'app ne dépend du minutage interne du chunking.

### D3 — Fiches détail Matière/Formule : coût croissant avec le nombre d'ingrédients — Risque **Moyen**

**Cause précise (mesurée)** : le montage (`x-if`) de la fiche détail crée un nœud DOM (avec ses directives Alpine à compiler) pour chaque champ affiché ; pour une Formule, cela inclut une ligne complète par ingrédient. Mesuré : 151 ms pour 4 ingrédients (coût fixe de la fiche) vs 523 ms pour 66 ingrédients (+1997 nœuds DOM) — soit environ 6 ms de coût marginal par ingrédient en plus d'un socle fixe ~150 ms. Ce n'est pas la volumétrie globale (69/123/64) qui est en cause, mais la taille *individuelle* de certaines formules réelles (jusqu'à 66 ingrédients).

**Solution(s) possibles** :
- Alléger le markup par ligne d'ingrédient dans la fiche détail (moins de wrappers, factoriser des classes Tailwind répétées) — gain mécanique sur le nombre de nœuds créés.
- Différer/étaler le rendu des lignes au-delà d'un certain seuil (ex. au-delà de 20 ingrédients, rendre le reste après un `setTimeout(0)`), même logique que D4.

**Risque** : Moyen — le template de fiche détail est un composant partagé par **tous** les accords et formules (pas juste un écran isolé), donc toute modification de son markup doit être revérifiée sur plusieurs formules de tailles différentes pour ne rien casser visuellement. Reste en lecture seule (pas de logique d'écriture touchée), donc pas de risque sur la sauvegarde des données.

### D2 — Builder : ~2,2 s de gel à l'ouverture d'une grosse formule — Risque **Moyen à Élevé**

**Cause précise (mesurée)** : ouvrir l'édition (`builderDemarrer()`) de la formule à 66 ingrédients ajoute 3191 nœuds DOM en trois longtasks consécutifs (1696 ms + 113 ms + 391 ms = 2,2 s). Le calcul métier lui-même (`builderCalculerRepartitionFamilles()`) ne coûte que 1,77 ms/appel — **la cause n'est pas le calcul, c'est la création + compilation Alpine de ~48 nœuds DOM par ligne d'ingrédient** (champ autocomplete, champ poids/parts, sélecteur d'unité, 3 boutons de flag, bouton supprimer, badges alias/qualité d'import), soit ~3200 nœuds à instancier et rendre réactifs d'un coup pour une formule à 66 lignes. C'est le pire temps de gel mesuré sur l'ensemble de l'audit.

**Solution(s) possibles** :
- Alléger le markup par ligne (même logique que D3, mais plus impactant ici car le Builder a plus d'éléments interactifs par ligne que la fiche lecture seule).
- Rendu progressif : monter d'abord les N premières lignes, puis le reste par lots (`setTimeout`/`requestIdleCallback`), à l'image de D4 — complexifie l'état du Builder pendant le montage.
- Virtualisation de la liste (ne rendre que les lignes visibles à l'écran, ex. 15-20 sur 66) — gain maximal mais nécessite de réécrire la façon dont les lignes sont itérées et liées aux données (`x-model` par ligne).

**Risque** : Moyen si la solution reste un allègement de markup pur (composant Builder partagé par tous les accords/formules en création ET édition, donc à revérifier largement, mais sans toucher aux données ni à la sauvegarde). **Élevé** si la solution retenue est la virtualisation : elle touche directement la façon dont chaque ligne est liée en lecture/écriture à `builder.ingredients[]` — tableau qui alimente ensuite `builderSauvegarder()` (persistance réelle des formules). Une erreur d'indexation lors d'un rendu virtualisé (lignes visibles ≠ lignes réelles du tableau) casserait silencieusement la sauvegarde des ingrédients — composant partagé, logique métier de sauvegarde en jeu.

### D1 — Chargement initial : 2,3 à 4,0 s de travail CPU pur après la fin du réseau — Risque **Élevé**

**Cause précise (mesurée + inspection du code)** : la dernière requête réseau (polices) se termine à 818–861 ms, mais `window.load` ne se déclenche qu'à 3090–4850 ms selon la mesure — soit 2,3 à 4,0 secondes de travail 100% CPU sans la moindre activité réseau pendant ce temps. Deux causes concrètes identifiées dans le code, cohérentes avec cet écart :
1. `src/vendor/tailwind.js` (407 Ko, Tailwind Play CDN) est chargé **sans `defer`**, en tête de page — bloquant le parsing du reste du HTML — et exécute un moteur de compilation CSS **au runtime dans le navigateur** (confirmé par le warning console reproductible à chaque chargement : *"cdn.tailwindcss.com should not be used in production"*). Ce moteur utilise un `MutationObserver` qui réagit à chaque insertion de nœud DOM par Alpine (69 matières + toutes les sections d'écran) pour régénérer les classes CSS manquantes.
2. Les scripts applicatifs déférés totalisent ~510 Ko non minifiés (`app.js` 328 Ko, `school.js` 101 Ko, `alias-matching.js` 27 Ko, `alpine.min.js` 54 Ko) à parser/exécuter à chaque chargement, plus le montage réactif Alpine initial de **toutes** les sections d'écran (Matières, Formules, École, Paramètres, etc. utilisent `x-show`, pas `x-if` — confirmé : le contenu "Matières premières (68)" reste présent dans l'arbre DOM même quand l'écran actif est "Paramètres"), donc le premier rendu compile les directives de bien plus que le seul écran visible.

**Solution(s) possibles** (risque croissant à l'intérieur même de ce défaut) :
- Minifier `app.js`/`school.js`/`alias-matching.js` (aucun changement de comportement, juste la taille du fichier servi) — geste isolé, faible risque en soi, mais n'agit que sur une fraction du problème (le parsing/download, pas le JIT Tailwind ni le montage x-show).
- Pré-compiler Tailwind en feuille CSS statique (build step une fois, via Tailwind CLI) au lieu du Play CDN — supprime le `MutationObserver` runtime et le warning console. Nécessite de vérifier qu'aucune classe utilitaire n'est perdue (les classes générées dynamiquement dans des chaînes JS, ex. `':style'` avec couleurs calculées, ne sont pas concernées ici car ce sont des styles inline, pas des classes Tailwind).
- Restructurer les écrans principaux en `x-if`/`<template>` au lieu de `x-show` pour ne monter que l'écran actif — gain potentiellement le plus large sur le temps de premier rendu, mais touche la structure de navigation partagée par **tous** les écrans de l'application (bannières de restauration, sous-navigation Paramètres, transitions entre écrans) : c'est le changement qui a la plus grande surface de test et le plus fort risque de régression visible partout si une transition d'écran est cassée.

**Risque** : Élevé dans son ensemble — même la solution la plus prudente (retrait du Tailwind Play CDN) change la façon dont **tout** le CSS de l'application est produit, ce qui a un rayon d'effet global (tous les écrans, tout le temps) et nécessite une revérification visuelle complète de l'application avant d'être déployé avec confiance. La solution `x-if` pousse ce risque plus loin encore en touchant la logique de navigation elle-même.

## Note de méthode : ce qui est déjà bien optimisé (ne pas re-toucher sans raison)

Plusieurs endroits du code portent des commentaires de passes de perf antérieures, et les mesures de cet audit les confirment efficaces à ce jour : mémoïsation par version de données (`_memoParVersion`) sur `getMatieresNonReferenceesAgregees()` et `nonReferenceesGroupes()`, debounce 250 ms sur les champs de recherche, pagination 50/page sur l'écran Non référencées (au lieu de rendre 1464 lignes), index inversé pour le groupement par similarité de noms (évite 1464² comparaisons). Ces éléments ne figurent pas dans la liste des défauts : ils fonctionnent comme prévu, mesuré à l'appui.
