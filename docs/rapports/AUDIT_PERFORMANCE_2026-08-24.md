# Audit performance — L'Orgue (2026-08-24)

> **Document vivant.** L'audit initial (§5 et §6) a été mené le matin du 24/08/2026, sans modification de code. Les corrections et les conclusions révisées (§1 à §4) ont été ajoutées le même jour, après traitement. Les chiffres de l'audit initial sont conservés tels quels, y compris ceux qui se sont révélés faux — avec la correction en regard.

## Bilan

| Défaut | Statut | Commit |
|---|---|---|
| **D1** — chargement initial lent | **Corrigé** — `window.load` 3251 → 688 ms | `a66c11f` |
| **D4** — à-coups de l'analyse de candidats | **Corrigé** — 54/54 lots bloquants → 0/227 | `8cad924` |
| **D3** — fiches détail | **Clos sans action** — dissous par la correction de D1 | — |
| **D2** — Builder sur grosse formule | **Clos sans action** — dissous par la correction de D1 | — |

Checkpoints de rollback : `37dc1df` (avant D1), `a66c11f` (avant D4).

## 1. Corrections appliquées

### D1 — chargement initial (`a66c11f`)

**Traité** : la sous-cause « écrans montés via `x-show` » uniquement. Les 3 conteneurs qui concentraient 96 % des nœuds ont été convertis en `<template x-if>` : écran Matières (743 nœuds), écran Accords/Formules (2262), wrapper Paramètres et ses 5 sous-écrans imbriqués (591). Les fiches détail et le Builder n'étaient déjà plus concernés (`x-if` interne, 1 à 3 nœuds au repos).

**Non traité** : la sous-cause « Tailwind Play CDN », écartée par décision de Romain — voir §4.

| Mesure (3 chargements à froid) | Avant | Après |
|---|---|---|
| `window.load` | 3401 / 3220 / 3251 ms (médiane **3251**) | 767 / 645 / 688 ms (médiane **688**) |
| Nœuds DOM au `load` | 3745 | 149 |

**Coût reporté, mesuré et assumé** : les nœuds ne sont plus payés au démarrage mais au premier affichage de l'écran. La bascule vers Accords/Formules monte ses 2262 nœuds à la demande, soit **102 ms** de blocage unique — contre ~2,5 s économisées à chaque démarrage.

Vérification : les 10 écrans plus les fiches et le Builder, avec contrôle des **styles calculés** et pas seulement du markup (les classes d'un écran monté tardivement doivent être générées à la volée par le `MutationObserver` du CDN conservé — aucune classe manquante constatée). Cycles montage/démontage répétés sans fuite de nœuds, liaisons `x-model` intactes après remontage, zéro erreur console, `data.json` inchangé.

### D4 — à-coups de l'analyse de candidats (`8cad924`)

**Cause** : le lot était de **25 entrées, taille fixe**. Une entrée coûtant ~9,8 ms (1349 noms × 68 matières actives), chaque lot durait 115 ms en médiane. Le découpage évitait le gel total mais pas les à-coups.

**Correctif** : le lot est borné par un **budget de 25 ms** — on traite tant qu'il reste du budget, puis on rend la main. La durée d'un à-coup ne dépend donc plus du coût unitaire d'une entrée, qui varie avec la taille du catalogue et la machine. Une entrée en cours n'est jamais interrompue, et au moins une entrée est traitée par lot (sinon une entrée plus coûteuse que le budget bloquerait l'analyse indéfiniment).

Mesuré à armes égales — même session, JIT chaud, même moteur de scoring, en rejouant l'ancien algorithme à côté du nouveau :

| | Avant (lots de 25) | Après (budget 25 ms) |
|---|---|---|
| **Lots au-dessus de 50 ms** | **54 / 54** | **0 / 227** |
| Lot médian | 115,4 ms | **27,3 ms** |
| Lot p95 | 128,5 ms | 30,3 ms |
| Lot max | 151,4 ms | **32,3 ms** |
| Durée totale | 6,5 s | 7,3 s (**+12 %**) |

Le +12 % est la contrepartie assumée : 227 rendus de main au lieu de 54, chacun payant le palier de ~4 ms qu'impose le navigateur aux `setTimeout` imbriqués.

**Résultats inchangés** : comparaison entrée par entrée avec une passe séquentielle non découpée → **0 différence sur 1349**. Le moteur de scoring n'a pas été touché.

**Correction d'une mesure de l'audit initial** : les 27,5 s et les lots de ~450 ms annoncés au §6 étaient une **première exécution à froid**, avant optimisation JIT — non reproductible. À chaud, l'ancien code tourne en 6,5 s avec des lots de 115 ms. Le défaut était réel (54 lots sur 54 au-dessus du seuil), mais son ampleur était surévaluée.

## 2. Défauts clos sans action

### D3 — fiches détail

Remesuré après la correction de D1 :

| Fiche | À l'audit | Après D1 |
|---|---|---|
| Fiche Matière | 150 ms | **0 ms** (aucun longtask) |
| Fiche Formule, 4 ingrédients | 151 ms | **0 ms** |
| Fiche Formule, 55 ingrédients | — | 54 ms |
| Fiche Formule, 66 ingrédients — 1ʳᵉ ouverture | 523 ms | 100 ms |
| Fiche Formule, 66 ingrédients — ouvertures suivantes | — | 56–64 ms |

L'écart entre première ouverture et ouvertures suivantes isole deux coûts que l'audit initial avait confondus : ~40 ms de génération CSS Tailwind, payés une seule fois et amortis ensuite, et ~60 ms de création DOM/Alpine, seule part récurrente et donc seule part qu'un allègement du markup pourrait attaquer.

**Gain réaliste d'une passe D3** : diviser par deux les nœuds par ligne d'ingrédient — déjà agressif — ferait passer le pire cas de ~60 à ~30 ms, sur 1 formule sur 187, pour une action déjà perçue comme instantanée (seuil de perception : 100 ms). En face : Risque Moyen sur un template partagé par les 187 accords et formules, donc revérification visuelle complète obligatoire. **Rapport gain/risque défavorable → clos.**

### D2 — Builder sur grosse formule

Mesuré directement, sans extrapolation et sans mutation de données : `builder.ingredients` est de l'état de composant, **hors de `data`**, donc hors du watcher d'autosave. L'état du Builder a été porté à 66 lignes en mémoire, l'écran monté, puis annulé.

| Builder | À l'audit | Après D1 |
|---|---|---|
| 2 lignes | — | 0 ms (257 nœuds) |
| 12 lignes | — | 0 ms (481 nœuds) |
| **66 lignes** | **2200 ms** | **aucun longtask détecté** (1561 nœuds) |

**Gain attendu d'une passe D2 : nul.** Il n'y a plus rien à récupérer. En face, c'était le défaut le plus risqué de l'audit : la solution la plus efficace (virtualisation) touche la liaison lecture/écriture entre chaque ligne et `builder.ingredients[]`, le tableau qui alimente `builderSauvegarder()`. Une erreur d'indexation y casserait la sauvegarde des ingrédients **silencieusement**. **Intérêt négatif → clos.**

*Précision de mesure* : « aucun longtask détecté » signifie sous le seuil de 50 ms de l'API, pas exactement zéro. Les 66 lignes du test étaient des clones de 12 ingrédients réels — moins variées qu'une vraie grosse formule, mais le coût de rendu par ligne est identique.

## 3. Erreur d'analyse de l'audit initial

**D1 était la cause commune.** D2 et D3 n'étaient pas des défauts autonomes mais des symptômes du même problème : monter des nœuds dans une page qui en portait déjà 3745, avec le `MutationObserver` de Tailwind rescannant à chaque insertion et Alpine portant les effets de tous les écrans simultanément. En traitant la racine, les deux branches sont tombées sans être touchées.

L'audit initial les avait classés comme trois défauts distincts, avec trois causes distinctes et trois solutions distinctes. C'était faux. La leçon méthodologique, pour les prochaines passes : **avant de chiffrer un coût de rendu local, neutraliser d'abord l'état global de la page** — sinon on mesure le contexte et non le composant, et on invente des défauts.

Deux chiffres de l'audit se sont révélés être des artefacts de mesure plutôt que des défauts : les 2,2 s de D2 et les 523 ms de D3 (contexte de page saturée), auxquels s'ajoutent les 27,5 s de D4 (première exécution à froid).

## 4. Ce qui reste ouvert

- **Sous-cause 1 de D1 — retrait du Tailwind Play CDN**, non traitée. Elle suppose de générer le CSS via Tailwind CLI, alors que `package.json` et le README posent « aucune étape de build » comme principe d'architecture (dépendances vendorisées telles quelles dans `src/vendor/`). Arbitrage de Romain : ne pas y toucher pour l'instant. Le warning console `cdn.tailwindcss.com should not be used in production` subsiste donc à chaque chargement. Le montage à la demande (D1) ayant réduit la page à 149 nœuds au démarrage, ce moteur a beaucoup moins à mâcher qu'avant — il est désamorcé, pas retiré.
- **Écrans jamais audités** : les 4 formulaires de méthode École (Jean Carles, Simplifiée, Articulation Horizontale, Construction par Fonctions) au-delà du dashboard, l'écran Compatibilité, l'écran Import.
- **Dette de test** : aucune formule `personnelle` ne dépasse 12 ingrédients, et ouvrir une formule `bibliotheque` dans le Builder déclenche le fork qui écrit dans `data.json`. Contournée ici en gonflant `builder.ingredients` en mémoire, mais toute mesure future du Builder sur grosse formule se heurtera au même obstacle.

## 5. Méthodologie et limites

- **Navigateur de mesure** : Chromium (pane intégré à l'outil), pas Firefox. Firefox est la cible officielle du logiciel — les millisecondes brutes ne sont donc pas garanties identiques, mais les causes identifiées (nombre de nœuds créés, JIT CSS au runtime, coût unitaire du scoring) sont indépendantes du moteur.
- **Le pane navigateur est resté hors-composition (« hidden ») pendant toute la session** (confirmé : `document.hidden === true`, captures d'écran impossibles). Conséquence : `requestAnimationFrame` ne se déclenche pas en tab masqué, donc les mesures de « paint settle » par double-rAF ont été abandonnées au profit de `performance.now()` autour d'appels synchrones et de `PerformanceObserver({entryTypes:['longtask']})` — deux techniques que le mode arrière-plan n'affecte pas (le temps d'exécution JS réel n'est pas ralenti, seul le déclenchement différé des timers l'est). **Aucune capture visuelle n'a pu être produite** : tous les constats reposent sur des chiffres et sur les styles calculés, jamais sur une inspection visuelle du rendu. Une relecture visuelle par Romain reste souhaitable.
- **Seuils de référence** : <100 ms = perçu instantané, 100–300 ms = perceptible mais acceptable, 300 ms–1 s = gênant, >1 s = interruption de flux. Un « longtask » navigateur est par définition ≥50 ms de blocage du thread principal.
- **Effet de bord détecté et corrigé pendant l'audit initial** : ouvrir le Builder sur une formule `bibliotheque` (`builderDemarrer('fm-nefs-641163')`) a déclenché le fork silencieux vers une copie personnelle (`forkFormuleExterneEnPersonnel`) — comportement normal du logiciel, mais non voulu dans un audit sans modification. L'autosave a persisté ce fork (124 formules au lieu de 123). Détecté par comparaison avec l'archive automatique du launcher (`archive/data_24-08-2026_11-47-11.json`) et corrigé immédiatement : `data.json` restauré, vérifié champ par champ. Toutes les mesures ultérieures ont été faites sur formules `personnelle` ou en mémoire, et `data.json` est resté intact.

## 6. Mesures de l'audit initial (état du 24/08 au matin, avant corrections)

Conservées comme trace. Les lignes marquées ⚠️ se sont révélées être des artefacts de mesure — voir §3.

| Écran / Action | Métrique mesurée | Valeur | Seuil franchi |
|---|---|---|---|
| Chargement initial (mesure 1) | `window.load` | 3090 ms | **O** |
| Chargement initial (mesure 2) | `window.load` | 4850 ms | **O** |
| Chargement initial | Dernière requête réseau terminée (fonts) | 818–861 ms | — |
| Chargement initial | Écart réseau-fini → `load` (donc 100 % CPU) | 2325–3989 ms | **O** |
| Chargement initial | `DOMContentLoaded` | 765–813 ms | Non |
| Chargement initial | fetch + `JSON.parse()` de `data.json` (1,12 Mo) | 86 ms | Non |
| Chargement initial | `_normaliserDataChargee()` (69 matières + 187 accords/formules) | 14,6 ms | Non |
| Console (tous écrans) | Warning répété à chaque chargement | `cdn.tailwindcss.com…` | **O** |
| Console (tous écrans testés) | Erreurs JS | 0 | Non |
| Accueil Matières (68/69) | `matieresFiltrees()` | 1,5–2,7 ms | Non |
| Accueil Formules (123) | `formulesUniquementFiltrées()` | 3,2 ms | Non |
| Accueil Accords (64) | `accordsFiltrés()` | 0,3–1 ms | Non |
| Formules/Accords (187 items) | `_calculerRepartitionFamillesParId()`, passe froide | 4,4 ms total (mémoïsé ensuite) | Non |
| ⚠️ Fiche Matière | Longtask montage | 150 ms | *artefact — 0 ms après D1* |
| ⚠️ Fiche Formule, 4 ingrédients | Longtask montage | 151 ms | *artefact — 0 ms après D1* |
| ⚠️ Fiche Formule, 66 ingrédients | Longtask montage | 523 ms / +1997 nœuds | *artefact — 56–64 ms après D1* |
| ⚠️ **Builder, 66 ingrédients** | Longtasks cumulés au montage | **2200 ms / +3191 nœuds** | *artefact — non détectable après D1* |
| Builder | `builderCalculerRepartitionFamilles()` (66 ingr.) | 1,77 ms/appel | Non |
| Non référencées | `getMatieresNonReferenceesAgregees()` (1349 entrées) | 0,2 ms (mémoïsé) | Non |
| Non référencées | `nonReferenceesFiltrees()` | 3,2–3,9 ms | Non |
| Non référencées | Pagination | 50 items/page (pas 1464) | Non — déjà bien fait |
| ⚠️ **Non référencées — analyse candidats** | Durée totale | **27,5 s** | *exécution à froid — 6,5 s à chaud* |
| ⚠️ Non référencées — analyse candidats | Longtask par lot | ~400–500 ms, max 906 ms | *à froid — 115 ms médian à chaud* |
| École (dashboard) | Rendu dashboard + historique | Pas de longtask notable | Non |

## 7. Ce qui était déjà bien optimisé (ne pas re-toucher sans raison)

Plusieurs endroits du code portent des commentaires de passes de perf antérieures, et les mesures les confirment efficaces : mémoïsation par version de données (`_memoParVersion`) sur `getMatieresNonReferenceesAgregees()` et `nonReferenceesGroupes()`, debounce 250 ms sur les champs de recherche, pagination 50/page sur l'écran Non référencées, index inversé pour le groupement par similarité de noms (évite 1464² comparaisons). Ces éléments n'ont jamais figuré dans la liste des défauts : ils fonctionnent comme prévu, mesuré à l'appui.

## 8. Piste identifiée, non traitée

L'analyse de candidats reste à 7,3 s. La masse de calcul est dans `_scoreMatiereExterne`, qui reconstruit les libellés comparables et re-normalise/re-tokenise le nom de **chaque matière** pour **chacun des 1349 noms**, alors que cette part ne dépend que de la matière — soit ~68 valeurs recalculées 1349 fois. Les mémoïser ramènerait vraisemblablement l'analyse bien en dessous de la seconde.

Non fait : cela touche le moteur de scoring **partagé** avec la popup de correspondance et le regroupement (Risque Moyen), et un cache mal clé changerait les candidats proposés à l'utilisateur — un défaut silencieux et bien plus grave qu'une lenteur. Candidat sérieux pour une passe dédiée.
