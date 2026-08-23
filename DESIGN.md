# DESIGN.md — L'Orgue
Version fichier : v6.11.1 (19/08/2026 — Phase_5_post-Bloc_7,retouches_Romain_série_4(patch) :
**§5.1ter_amendée** — nouveau_**cas_D_"double-actif_par_défaut"**(3e_variante_Switch,table_+
paragraphe_dédié) : état_initial=les_2_options_actives,clic=option_cliquée_devient/reste_active
ET_l'autre_devient_inactive(jamais_elle-même),0_retour_au_double-actif_par_clic. PERSONNELS/
EXTERNES_**migré_du_cas_A_au_cas_D**(ancien_"neutre_par_désélection_des_2"_abandonné). Nouvelle
classe_`.c-ligne-filtre-encadre`(components.css)_documentée_implicitement_par_l'application :
fond_des_encadrés_tri/boutons/recherche_de_la_ligne_de_filtres_haute(Matières+Formules)_ramené
à_100%_opaque(`#1F1329`,couleur_déjà_en_place_via_`.c-input`,0_nouveau_token). En-tête_Formules
recorrigé(§5,invalide_le_choix_"2_compteurs+2_boutons_état_neutre"_du_rapport_de_Phase 5) :
Switch_+_compteur_actif_+_bouton_de_création_actif_sur_UNE_ligne,mécanique_répliquée_de_STUDIO/
ÉCOLE(pas_de_gestion_d'état_neutre_séparée). Vérifié_déjà_conforme,0_changement : les_3_span
nom_de_version(§5.7)_étaient_déjà_t1(14px/400_Libre_Baskerville)_—_mesuré_en_direct,la_migration
citée_par_le_prompt_correctif_était_déjà_faite_avant_cette_série. ACCOMPAGNE_DU_CODE — index.html,
components.css(`.c-ligne-filtre-encadre`+fond_`.c-input--line`),js/app.js(`filtreOrigin`_défaut).
Historique : v6.11.0 (19/08/2026 — Phase_5_post-Bloc_7,retouches_Romain_série_3 :
**§8.9_stabilisée** — la_bascule_générale_vers_`--gradient-card-mauve`(v6.10.0)_est_ANNULÉE,
retour_au_plat_`#1F1329`_pour_panneaux/modales/champs(le_dégradé_reste_réservé_aux_cartes_§5.2
et_au_fond_de_page_§6.1) ; `bg-mauve`_reste_supprimée_définitivement. **Nouvelle_exception_actée**:
`<select>`_fermé=**fond_transparent**(laisse_voir_le_gradient_de_page,même_régime_que_les
boutons_§5.1),liste_ouverte=**opaque_#1F1329**(popup_natif,doit_masquer_le_texte_sous_lui).
ACCOMPAGNE_DU_CODE — uniformisation_des_2_lignes_de_filtres(Matières+Formules):tous_les
contrôles_à_40px/`rounded-full`(tri,Origine,Studio-École,Statut,Intensité,recherche),
Intensité_odorante_passe_du_couple_chip-group/tag-chip_au_toggle_pill,`.c-input--line`
remplace_`--grown`/`--formule` ; en-tête_Formules_unifié_sur_l'aligné_Matières(Switch+compteurs+
boutons_de_création_sur_UNE_ligne_en_tête,2_en-têtes_de_panneau_supprimés) ; "+N_autres"_replacé
en_fin_de_groupe_Tags.
Historique : v6.10.0 (19/08/2026 — bascule_générale_vers_`--gradient-card-mauve`,**annulée_en_v6.11.0** ;
`bg-mauve`_supprimée_de_l'app[token_Tailwind_retiré,17_usages_migrés] — CETTE_partie_est_conservée ;
retouches_UI_annexes:FLECHE+NOM_Matières_aligné_sur_Formules,recherche_t1_14px/400+padding_calé_sur
le_rayon_du_pill,centrage_vertical_des_lignes_de_filtres_via_labels_en_position_absolue.)
Historique : v6.9.0 (19/08/2026 — Phase_5_Bloc_7,point_5.18 : **§5.1_passe_de_CIBLE_à_ÉTAT_RÉEL** — les_3_familles_actées_à_l'Étape_0bis(documentation_seule,0_occurrence_dans_le_code)_sont_implémentées : `btn-action-majeure`(19_porteurs)·`btn-action-standard`(58)·`btn-action-mineure`(1,§8.4) ; `.c-btn-primary`+`bg-gris-mauve`+`--on-ivoire`_SUPPRIMÉES_comme_annoncé. 2_non-migrations_motivées_par_§5.1ter(sélecteur_d'état_persistant=Switch,jamais_une_famille) : `.params-subnav`(→§7_Navigation)_et_3_boutons_à_`.is-active`(→chantier_Switch,bloqué_par_l'écart_5.17). ACCOMPAGNE_DU_CODE — components.css§1bis,style.css(exclusion_du_lift_global),index.html(78_boutons).)
Historique : v6.8.0 (19/08/2026 — Phase_5_Bloc_5,point_5.15 : **§5.9_créée**(Liens_hypertexte) — `.scentree-link`_recoloré_ivoire(était_`var(--color-success)`,collision_sémantique_non_intentionnelle_corrigée)+hover_soulignement_réactivé(classe_Tailwind_`underline`_posée_en_dur_neutralisait_`:hover`,retirée_du_markup). ACCOMPAGNE_DU_CODE — style.css`.scentree-link`+`.scentree-link:hover`,index.html_2_porteurs(fiche_matière+fiche_technique).) · v6.7.0 (18/08/2026 — Phase_5 : §7_nav_romaine_repasse_en_variante_STANDARD(12px/400,décision_Romain — remplace_le_12px/600_de_5.3,taille_inchangée,seule_la_graisse_bouge_§3.2bis). ACCOMPAGNE_DU_CODE — style.css`.nav-items span`,5_usages_impactés(accueil+reste_du_logiciel).) · v6.6.0 (18/08/2026 — Phase_5 points_libres_suite : §5.7_provisoire_LEVÉ(nom_version→t1_confirmé,3_porteurs_migrés) · §2_complétée(`--color-error`_documenté,séparation_sémantique_Fruité/erreur,5.8) · `famille:{...}`_tailwind.config_SUPPRIMÉ(4e_exemplaire_17_couleurs,17_usages_migrés_vers_`error`,0_consommateur_résiduel_re-vérifié) · École§8.1_compteur_Historique(N)_ajouté_titre_page(5.5). ACCOMPAGNE_DU_CODE — clôture_décisions_Romain_18/08/2026_sur_les_3_restes_signalés_par_l'audit_de_conformité.) · v6.5.0 (18/08/2026 — Phase_5 points_libres : **§8.1_complétée** — couleurs_de_méthode_École_et_ordre_de_grille_2×2_actés(5.9,décision_Romain_12/08/2026 : paire_chaude_jaune+rouge_aux_2_méthodes_Karen_Gilbert_en_colonne_droite,bleu+vert_aux_2_créateurs_uniques_en_colonne_gauche ; collision_hexadécimale_avec_Marin/Fruité/success_ASSUMÉE). ACCOMPAGNE_DU_CODE — 5.3(nav_11px/400→12px/600)+5.5(compteurs)+5.8(tokens_morts)+5.9_appliqués.) · v6.4.0 (18/08/2026 — Phase_5_Bloc_3bis_5.17 : **§3.4_texte_courant_complétée** — rattachement_du_**texte_de_champ_de_saisie_à_t2**(trou_comblé:13px_hérité_de_body,hors_nomenclature,équidistant_t2/t1 — arbitrage_Romain), 2_cas_déclarés_**hors_nomenclature_assumé**(`<option>`_natif · glyphes_de_tri_↑/↓), table_des_porteurs_t3_bold_complétée(`.c-badge-conclusion`,`.alias-score-*`). ACCOMPAGNE_DU_CODE — 7_écarts_de_texte_courant_du_Bloc_1_corrigés_dans_public/css/.) · v6.3.1 (17/08/2026 — Phase_5_Bloc_3_point_D : §5.3_réécrite(2_mécaniques_de_chip_DISTINCTES_actées_5.10.1 — Toggle_famille=opacité_0.35→1_sur_fond_coloré · chip_tag=fond+bordure_sur_contour_neutre ; critère_de_rattachement:taxonomie_fermée_avec_couleur_officielle_vs_collection_libre ; l'ancienne_règle_groupée_`.fam-chip, .tag-chip`_était_factuellement_inexacte). DOCUMENTATION_SEULE — 0_changement_de_code_associé) · v6.3.0 (17/08/2026 — Phase_5_Bloc_2_point_5.4 : **§5.1ter_créée**(Switch=pilule_segmentée,mécanique_MESURÉE_dans_le_DOM,3_cas_de_comportement,règle"état_neutre=propriété_du_contexte_pas_du_composant",variante_"gros"=taille_seule) ; renvoi_Toggle_pill_§5.1_repointé_vers_§5.1ter(le_renvoi"sera_créée_Phase_5_Bloc_2"_est_honoré_et_devient_caduc). DOCUMENTATION_D'EXISTANT — 0_reconception,0_modification_de_comportement) · v6.2.2 (17/08/2026 — Phase_5_Étape_0bis_passe_3 : corrections_en-tête/pied_page_alignés_sur_corps_du_document,renvoi_Switch_cassé_corrigé,version_bumpée_de_v6.2.0→v6.2.2) · v6.2.0 (17/08/2026 — Phase_5_Étape_0bis_passe_2 : §3.2bis_créée(système_4_variantes_standard/bold/italic/bold_italic,applicable_H0-H4_ET_t1-t3,taille_fixe_par_niveau) ; migrations_de_graisse_H2/H3/H4→_bold, t3→t3_bold(changement_de_valeur_de_base:t3_standard=10px/400) ; 6_migrations_composants: chips→t2_bold(§2/§5.3), `.ratio-bar`→4px(§5.1bis/§8.3), nom_méthode_École→H2_bold(§8.1), Renommer→btn-action-mineure(§8.4), nav_romaine→btn-action-standard(§7). DOCUMENTATION_SEULE — 0_implémentation_public/) · v6.1.0 (17/08/2026 — Phase_5_Étape_0bis_passe_1, CDC_v6.6.6+ : §3.3 réécrite(hiérarchie_H0-H4), §3.4_créée(texte_courant_t1-t3), §5.1_réécrite(3_familles_boutons,abandon_Sceau/Souligné), §5.1bis_créée(arrondis_4_valeurs_canoniques) ; répercussions §5.2/§5.3/§5.8/§10/§11) · v6.0.2 (12/08/2026 — §2: libellés "Cuiré Pyrogené"/"Sous Bois" alignés sur le code, divergence détectée lors migration matiere_premiere)
MAJ:19/08/2026(Phase_5_post-Bloc_7_série_4,patch:§5.1ter_amendée[cas_D_double-actif_par_défaut,PERSONNELS/EXTERNES_migré],fond_100%_ligne_filtres,en-tête_Formules_recorrigé,§5.7_déjà_conforme) · MAJ_antérieure:19/08/2026(Phase_5_post-Bloc_7_série_3:§8.9_stabilisée[retour_au_plat_#1F1329,bascule_gradient_ANNULÉE]+exception_`<select>`_transparent,lignes_de_filtres_uniformisées_40px,en-tête_Formules_unifié) · MAJ_antérieure:19/08/2026(Phase_5_post-Bloc_7:bascule_gradient[annulée_depuis]+`bg-mauve`_supprimée) · MAJ_antérieure:19/08/2026(Phase_5_Bloc_7,5.18:§5.1_devient_l'état_réel[3_familles_implémentées,78_boutons,`.c-btn-primary`/`bg-gris-mauve`supprimées]) · MAJ_antérieure:19/08/2026(Phase_5_Bloc_5,5.15:§5.9_créée[liens_hypertexte,recoloré_ivoire+hover_réactivé]) · MAJ_antérieure:18/08/2026(Phase_5:§7_nav_romaine→standard_400) · MAJ_antérieure:18/08/2026(Phase_5_points_libres_suite:§5.7_levé+`--color-error`+famille_tailwind_retiré+École_compteur) · MAJ_antérieure:18/08/2026(Phase_5_points_libres:§8.1_couleurs_méthode_École+ordre_grille_5.9) · MAJ_antérieure:18/08/2026(Phase_5_Bloc_3bis_5.17:§3.4_texte_de_saisie→t2,2_cas_hors_nomenclature_assumés,porteurs_t3_bold_complétés) · MAJ_antérieure:17/08/2026(Phase_5_Bloc_3_point_D,§5.3_2_mécaniques_de_chip) · Status:Production_Ready · Plateforme:Desktop_1440px+ · Brand:Boudoir_Art_Nouveau,luxe_intimiste

---

## 0. MÉTAPHORE FONDATRICE
Cahier_de_composition_posé_table_pénombre.
mauve=table+pièce+cahier(fond_partout_y_compris_cartes,dark_intégral_Phase_6.1_Bloc_A,0_surface_claire) · ivoire=texte/bordures_fines/accents/signature_uniquement(jamais_fond_carte/formulaire) · cartes_distinguées_par=bordure_discrète(rgba(245,234,224,0.1))+ombre(jamais_contraste_fond) · accueil=mauve_intégral_sobre(esprit_Fueguia)
RÈGLE: mauve_dégradé=seule_couleur_fond(page+carte). hésitation_plat_vs_dégradé→toujours_dégradé(`.bg-ambiance`/`.bg-accueil`/`--gradient-card-mauve`).

---

## 1. PALETTE

### 1.1 Fondamentale (mauve+ivoire uniquement)
```css
:root {
  --color-bg-void: #140B1C;           /* mauve_le_plus_profond */
  --color-bg-primary: #1F1329;        /* fond_page+cartes/blocs_mauve */
  --color-text-primary: #F5EAE0;      /* ivoire,texte_sur_mauve_partout */
  --color-border-default: rgba(245, 234, 224, 0.18);
  --color-ivoire: #F5EAE0;            /* fixe,texte/accents/bordures_uniquement,jamais_fond */
  --gradient-card-mauve: linear-gradient(155deg, #2A1826 0%, #1F1329 45%, #170D20 100%);
}
```
supprimées_définitivement: Rouge_Cuivré(#CC2E0A) · Ambré(#E08A1E) — toute_ref_antérieure=obsolète
fond_ivoire_supprimé(Phase_6.1_Bloc_A): avant=cartes_fond_ivoire_plein+texte_mauve · maintenant=dark_intégral,`--color-ivoire`_jamais_background · `--color-text-on-ivoire`/`--color-border-ivoire`=supprimées(sans_objet)

### 1.2 Accent contextuel (jamais fixe)
| Contexte | Accent |
|---|---|
| Matières Premières | couleur_famille_olfactive(§2) |
| Formules/Accords | blend_HSL_top3_familles_pondéré(§1.3) |
| Navigation/structure | neutre(mauve/ivoire) |
| Boutons méthode École | couleur_assignée_méthode(§8.1) |

### 1.3 Blend HSL (Formules/Accords)
```
pour_chaque_famille(hex,poids): h,s,l=rgb_to_hsl(hex)
x+=cos(h×2π)×poids ; y+=sin(h×2π)×poids ; s_total+=s×poids ; l_total+=l×poids
h_moyen=atan2(y,x)/(2π)_mod_1 ; s_moyen=s_total/poids_total ; l_moyen=l_total/poids_total
accent=hsl_to_rgb(h_moyen,s_moyen,l_moyen)
```
raison_HSL_pas_RGB: moyenne_RGB_linéaire→teintes_ternes/brunes_si_sources_éloignées_cercle_chromatique. HSL=vif,testé/comparé,retenu_définitif.
**status: non_implémenté_code — à_faire_Phase_1.2/1.3**

---

## 2. FAMILLES OLFACTIVES — 17 couleurs officielles finales
liste_définitive(remplace_toute_liste_antérieure_13_ou_intermédiaire):

| Famille | Hex |
|---|---|
| Animal | `#61412B` |
| Musqué | `#82766C` |
| Cuiré Pyrogené | `#5A3B30` |
| Sous Bois | `#556B2F` |
| Boisé | `#6B5238` |
| Épicé | `#D2691E` |
| Ambré Balsamique | `#DAA520` |
| Floral | `#FFB6C1` |
| Aromatique | `#3482CB` |
| Vert | `#8CAF17` |
| Hespéridé | `#FFD700` |
| Aldéhydé | `#C0C0C0` |
| Fruité | `#BA2328` |
| Beurré Butyrique | `#F4A460` |
| Soufré | `#5A6616` |
| Marin | `#4169E1` |
| Solvants | `#696969` |

contraste_WCAG: plusieurs_familles(Musqué,Aromatique,Floral,Ambré_Balsamique,Hespéridé,Aldéhydé,Beurré_Butyrique,Vert...)_hors_seuil_AA(4.5:1)_texte_ivoire. **décision_assumée_Romain: fidélité_couleur>conformité_stricte** — documenté,pas_un_oubli(Phase_1.4/5.4).

usage: chips_famille(`.c-fam-chip`,**mécanique_détaillée_§5.3** — distincte_de_celle_des_chips_tag,décision_5.10.1)=fond_couleur_pleine_opacité0.35_repos/opacité1_sélectionné,texte_toujours_ivoire(jamais_mauve),**typo=t2_bold(12px/600,§3.4 — migré_de_11px/600_mesuré_par_l'audit,taille_11→12px,graisse_inchangée)** · bordure_gauche_carte_matière=couleur_pleine_3px · point/pastille_famille=couleur_pleine_~8-9px · pastille_formule/accord=blend_HSL(§1.3)

**Source_unique_couleur_matière(décision_R9,11/08/2026,SCHEMA.md§1_v7.0.0)**: table_ci-dessus=SEULE_source_couleur_matière_première—0_champ`couleur`_stocké_niveau_donnée(ancien_champ_V1-V5_supprimé,pouvait_diverger_palette_officielle). Couleur_calculée_100%_affichage(`getCouleurFamille(famille_olfactive)`,app.js)_depuis_cette_table,jamais_override_individuel_matière_par_matière.

**`--color-error`(séparation_sémantique_5.8,18/08/2026,décision_Romain)**: token_dédié_(`style.css`,bloc_États,aux_côtés_de_`--color-focus`/`--color-success`)+entrée_Tailwind_`error`(index.html`tailwind.config`) pour les usages qui EMPRUNTAIENT la couleur olfactive Fruité par coïncidence de teinte (badges de compte, blocs d'erreur de validation, bouton supprimer — 18 usages migrés). **Alias visuel exact de Fruité pour l'instant**(`#BA2328`,0_changement_visuel) : séparation_purement_sémantique,pas_une_recoloration — une_teinte_dédiée_pourra_être_définie_plus_tard_si_besoin(§10),rien_ne_l'impose_ici. **Conséquence**: le_bloc_`famille:{...}`(17_entrées)_de_`tailwind.config`_n'avait_plus_aucun_consommateur_une_fois_cette_migration_faite(re-vérifié)_et_a_été_SUPPRIMÉ — passage_de_4_à_3_exemplaires_de_la_table_des_17_couleurs(normative_§2_ci-dessus·exécutable_`SCENTREE_COULEURS`_app.js·`design-tokens.css`_déjà_retiré_Bloc_3).

---

## 2bis. RÈGLES D'APPLICATION — Où/Quand utiliser chaque couleur

**Principe directeur**: palette fermée, 0 hex en dur en dehors de §1.1 et §2. Toute couleur appliquée = variable CSS (`--color-*`, `--gradient-*`) ou classe Tailwind officielle. **Ne JAMAIS créer un token couleur en dehors d'une révision DESIGN.md formelle.**

### 2bis.1 Fonds (background)
| Contexte | Couleur | Variable | Interdits |
|---|---|---|---|
| **Page + cartes** | Mauve dégradé ou plat #1F1329 | `--gradient-card-mauve` (cartes) / `--color-bg-primary` (zones secondaires) | ❌ Ivoire jamais (Phase 6.1 Bloc A retiré), hex arbitrary (#2D1B3D, #453052 obsolètes) |
| **Panneaux/modales/champs** | Plat #1F1329 | `--color-bg-primary` | ❌ Gradient propre interdit (réservé aux cartes §5.2 + fond page §6.1) |
| **`<select>` fermé** | Transparent | `background: transparent` | ✅ Laisse voir gradient de page (DESIGN.md v6.11.0) |
| **`<select>` ouvert (popup)** | Mauve opaque #1F1329 | `--color-bg-primary` (100% opacity) | ✅ Masquer texte dessous — fonctionnel |

### 2bis.2 Textes (color)
| Usage | Couleur | Variable | Règle |
|---|---|---|---|
| **Tout texte standard** | Ivoire | `--color-text-primary` (#F5EAE0) | ✅ Toujours, aucune exception sur le corps |
| **Texte accent (famille olfactive)** | Couleur famille §2 | Dynamique via `getCouleurFamille(famille)` | ✅ Calculé 100% affichage, jamais override matière-par-matière |
| **Bouton couleur (École)** | Couleur méthode §8.1 | Défini par porteur | ✅ Limité à 4 contextes École, ensemble fermé |
| **État erreur/succès** | Défini §2 + `--color-error` | Token dédié | ✅ Ne pas emprunter Fruité par "coïncidence de teinte" |

### 2bis.3 Bordures
| Contexte | Couleur | Variable |
|---|---|---|
| **Défaut (cartes, champs)** | Ivoire 18% opacité | `rgba(245,234,224,0.18)` |
| **Accent familial (gauche carte)** | Couleur famille | `[couleur famille §2]` dynamique |

### 2bis.4 Gradient page (fond ambiance)
| Page | Gradient | Défini en |
|---|---|---|
| **Défaut (Matière/Formule/École/etc)** | Radial 4 foyers + linear | §6.1 |
| **Accueil** | Radial 1 foyer + linear | §6.2 |
| ❌ **Jamais**: gradient-card-mauve sur fond page | Interdit — utiliser §6.1/6.2 | Fonctionnel, pas décoratif |

### 2bis.5 Placeholders texte (`::placeholder`)
| Contexte | Couleur | Variable |
|---|---|---|
| **Champs `.c-input`** | Ivoire 35% opacité | `rgba(245,234,224,0.35)` |
| ❌ **Jamais**: gris natif navigateur (9ca3af) | Interdit — toujours styliser | Champs orphelins sans `.c-input` = problème à corriger |

### 2bis.6 Interdits absolus (trame de contrôle)
- ❌ Créer couleur hex en dur sans passer par DESIGN.md révision formelle (ex: `#9ca3af`, `#2D1B3D`, `#453052`)
- ❌ Token Tailwind parallèle (ex: `mauve-clair`, `gris-mauve`, `bg-mauve` ne sont jamais rédéfinis)
- ❌ Surcharger `--color-*` au niveau CSS sans documenter ici
- ❌ Ivoire comme fond (Phase 6.1 — **définitivement retiré**)
- ❌ Couleur "par coïncidence" : Fruité pour erreur non-intentionnelle (utiliser `--color-error` à la place)
- ❌ Placeholder en gris natif : ajouter classe `.c-input` pour hériter du style ivoire 35%

### 2bis.7 Processus : ajouter/modifier une couleur
1. **Audit**: justifier l'usage → document Slack ou issue
2. **Design**: proposer teinte + variable → révision DESIGN.md formelle
3. **Implémentation**: créer `--color-*` en CSS + documenter ici (§2bis)
4. **Vérification**: lancer audit grep pour confirmer 0 hex orpheline
```bash
grep -r "#[0-9A-Fa-f]\{6\}" src/ --exclude-dir=vendor
```

---

## 3. TYPOGRAPHIES
*(inchangé,validé)*

### 3.1 Import
```html
<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;600;700&family=Libre+Baskerville:wght@400;700&display=swap" rel="stylesheet">
```

### 3.2 Stack
```css
--font-display: 'EB Garamond', Georgia, serif;
--font-body: 'Libre Baskerville', Georgia, serif;
```

### 3.2bis Système de variantes — s'applique à H0-H4 ET t1-t3
*(section_créée_Phase_5_Étape_0bis,passe_2)* — **chaque_niveau(H0,H1,H2,H3,H4,t1,t2,t3)_existe_en_4_déclinaisons_systématiques**:

| Variante | Graisse | Style |
|---|---|---|
| `[niveau]`(standard) | 400 | normal |
| `[niveau]_bold` | 600 | normal |
| `[niveau]_italic` | 400 | italic |
| `[niveau]_bold_italic` | 600 | italic |

**RÈGLE_FIXE**: la_taille_px_**ne_varie_JAMAIS**_entre_les_4_variantes_d'un_même_niveau — seuls_poids+style_changent. standard=**toujours_400** · bold=**toujours_600**. 0_graisse_700_dans_la_charte.
variantes_sans_porteur_réel_actuel = **"disponible,non_utilisée_à_ce_jour"** — documentées,jamais_supprimées(charte_utilisable_pour_contenu_futur).

### 3.3 Hiérarchie des titres — H0 à H4
*(réécrite_Phase_5_Étape_0bis_passe_1 — remplace_ancienne_§3.3 "Usage par élément" : 24-34px_H1 / gras_700_nom_élément = obsolètes · passe_2: graisse_fixe→variantes_§3.2bis)*

Nomenclature_fermée_H0→H4,toutes_`--font-display`(EB_Garamond),**taille_fixe_par_niveau**,graisse/style_par_variante(§3.2bis).

| Niveau | Taille(fixe,4_variantes) | Usage | Migration |
|---|---|---|---|
| H0 | 144px | titre_hero,page_Accueil_uniquement(`.h1-accueil`) | entre_dans_la_nomenclature — n'est_plus_un_cas_à_part_hors_charte |
| H1 | 42px | titre_de_page | fusion_`h2.mb-0`+`h2`_nu(doublon_de_classe_trouvé_par_l'audit,éliminé) → 1_seul_sélecteur |
| H2 | 22px | nom_élément_individuel(carte_matière/formule/accord/méthode_École,§8.1) | depuis_`h4.c-card-nom`(600_mesuré) → **H2_bold** |
| H3 | 20px | titre_de_bloc | fusion_2_variantes_auditées(`h3`+font-bold=700 · `h3`_nu=600),disparité_résolue_sur_600 → **H3_bold** |
| H4 | 18px | titre_de_section_de_fiche | depuis_`h4`_existant,700→600 → **H4_bold** |

**variantes_par_niveau — porteur_réel_actuel**:

| Niveau | standard(400) | _bold(600) | _italic(400_it) | _bold_italic(600_it) |
|---|---|---|---|---|
| H0 144px | **hero_Accueil**(`.h1-accueil`) — 0_migration | disponible,non_utilisée | disponible,non_utilisée | disponible,non_utilisée |
| H1 42px | **titre_de_page** — 0_migration | disponible,non_utilisée | disponible,non_utilisée | disponible,non_utilisée |
| H2 22px | disponible,non_utilisée | **nom_élément_individuel**(migré) | disponible,non_utilisée | disponible,non_utilisée |
| H3 20px | disponible,non_utilisée | **titre_de_bloc**(migré) | disponible,non_utilisée | disponible,non_utilisée |
| H4 18px | disponible,non_utilisée | **titre_de_section_de_fiche**(migré) | disponible,non_utilisée | disponible,non_utilisée |

**migration_de_graisse(passe_2)**: sous_v6.1.0_H2/H3/H4=600_**fixe**(0_variante_400_disponible) — sous_§3.2bis_le_600_devient_une_**variante_explicite**. H0/H1_conservent_leur_usage_en_standard(400),0_migration. H2/H3/H4_migrent_vers_`_bold`. Les_standards_400_de_H2/H3/H4_**n'ont_aujourd'hui_aucun_porteur_réel**_mais_existent_comme_option.
**H4 700→600 = décision_Romain_actée,pas_un_oubli**: la_règle_"grossir_jamais_réduire"(CDC_5.2)_porte_sur_la_taille,pas_sur_la_graisse.

règle_correction_conservée(CDC_5.2): 0_réduction_du_texte_de_détail — toujours_grossir_le_titre_sous-dimensionné.
règle_harmonisation: même_bloc→tailles_éléments_liés_identiques(ex:14px_labels_répartition+champ_notes) — 0_disparité_sans_raison

### 3.4 Texte courant — t1/t2/t3
*(section_créée_Phase_5_Étape_0bis_passe_1 · passe_2: 4_variantes_§3.2bis,changement_de_valeur_de_base_t3)* — 3_rôles_seulement,**indépendants_de_tout_composant_bouton**(§5.1: chaque_famille_de_bouton_spécifie_son_propre_texte). `--font-body`(Libre_Baskerville),**taille_fixe_par_niveau**.

```
t1 — texte principal   : 14px → données, valeurs, notes affichées
t2 — texte secondaire  : 12px → labels, données de moindre priorité
t3 — texte tertiaire   : 10px → badges, états, étiquettes courtes
```

**variantes_par_niveau — porteur_réel_actuel**:

| Niveau | standard(400) | _bold(600) | _italic(400_it) | _bold_italic(600_it) |
|---|---|---|---|---|
| t1 14px | **données/valeurs/notes_affichées** — 0_migration | disponible,non_utilisée | disponible,non_utilisée | disponible,non_utilisée |
| t2 12px | **labels/données_secondaires**+**texte_de_champ_de_saisie**(`.c-input`,`input`/`textarea`/`select`,migrés_Bloc_3bis) | **chips_famille/tag**(`.fam-chip`,`.tag-chip`,migrés,§5.3) | disponible,non_utilisée | disponible,non_utilisée |
| t3 10px | disponible,non_utilisée | **badge_statut**(`.c-badge-status`)+**flags_qualitatifs**(§5.8)+**badge_de_conclusion**(`.c-badge-conclusion`)+**badge_de_score_alias**(`.alias-score-*`) | disponible,non_utilisée | disponible,non_utilisée |

**⚠_t3 change_de_valeur_de_base(passe_2)**: sous_v6.1.0_"t3"_désignait_10px/**600** — sous_§3.2bis_**t3_standard=10px/400**(nouvelle_variante,**sans_porteur_actuel**),et_tout_ce_qui_était_10px/600_MIGRE_vers_**t3_bold**: `.c-badge-status`(**470_occurrences**)+flag_vide_fusionné(§5.8). t1/t2_conservent_leur_valeur_de_base(400),0_migration.

couleur: **toujours_ivoire`#F5EAE0`**,0_exception.
correction_conservée(passe_1): badge_statut(`.c-badge-status`,470_occ.)_était_blanc_pur`rgb(255,255,255)` — écart_§10_trouvé_par_l'audit,résorbé_par_le_passage_à_t3 → **correction_ivoire_maintenue,seul_le_nom_de_variante_change(t3→t3_bold)**.
t3_bold_absorbe_l'ancien_rôle_du_flag_vide(ex_9px/400,sous_la_borne_11px_signalée_en_écart) — remonté_à_10px/600_par_la_fusion(§5.8).

**texte_de_champ_de_saisie=t2(12px/400)** *(rattachement_créé_Bloc_3bis_5.17,arbitrage_Romain_18/08/2026)* — **comble_un_trou**: le_texte_saisi_dans_`input`/`textarea`/`select`_n'était_rattaché_à_AUCUN_des_3_niveaux,il_héritait_13px_de_`body`(PHASE_1.2.3),valeur_hors_nomenclature_et_**à_égale_distance_de_t2(12)_et_t1(14)** — la_proximité_de_taille_ne_pouvait_donc_pas_trancher_seule. Retenu_t2_au_titre_de_"données_de_moindre_priorité":la_valeur_saisie_est_secondaire_devant_la_donnée_affichée(t1). Porteurs:`.c-input`(components.css)+`input,textarea,select`(style.css,champs_sans_`.c-input`). **Exception_conservée**:`.c-input.c-titre-element`(champ_d'édition_en_place,§3.3/Bloc_1)_reste_à_22px — c'est_un_TITRE_en_cours_d'édition,pas_du_texte_de_saisie_ordinaire.
**hors_nomenclature_assumé**(2_cas,non_rattachés): `<option>`_des_`select`(rendu_natif_par_le_navigateur,hérite_du_`select`,non_stylable_de_façon_fiable) · **glyphes_de_direction_de_tri**(`↑`/`↓`_du_bouton_de_tri,2_nœuds)=indicateurs_graphiques,pas_du_texte_courant. Décision_actée_pour_éviter_qu'un_futur_audit_les_re-signale_comme_écarts.

---

## 4. SPACING SYSTEM
*(inchangé)*
```
4px(xs) 8px(sm) 12px(md) 16px(lg) 24px(xl) 32px(2xl) 48px(3xl) 64px(4xl)
```
marges_extérieures_écran(horizontal_uniquement,règle_unique,arbitrage_Romain_23/08/2026) : ancienne_règle_"48-56px_horizontal_recommandé"_ABANDONNÉE(floue,sans_token)—**passage_transitoire_par_2_valeurs_nommées(marge-opti_56/marge-confort_64,testé_en_conditions_réelles)_puis_RECONSOLIDÉ_en_1_seule_valeur**(distinction_par_écran_jugée_inutile_à_l'usage,arbitrage_Romain).
**marge-ecran**=152px·token=`var(--marge-ecran)`·usage=défaut_unique_toutes_pages/écrans(Accueil_Matière+Accueil_Formule+École+fiches_détail+Paramètres+modales/overlays`.c-modal-overlay`+overlays_plein_écran_Builder/Review_Alias/Correspondance)·appliquée_au_conteneur_racine(`<main>`,padding-left/padding-right,0_impact_vertical).

---

## 5. COMPOSANTS DE BASE

### 5.1 Boutons — 3 familles
*(réécrite_intégralement_Phase_5_Étape_0bis)*
**Ancienne_règle_"2_formats_stricts(Sceau/Souligné)"=ABANDONNÉE**: audit_exhaustif(17_écrans+7_modales)_a_mesuré_**8+_formats_réels_contre_2_documentés**. Nomenclature_actée=3_familles+2_mécaniques_hors-famille_documentées_séparément.

**btn-action-standard** — action_de_premier_niveau. Reprend_le_rôle_de_l'ancien_"Sceau"_ET_de_`.c-btn-secondary`,fusionnés: c'est_le_souligné_qui_devient_l'action_de_premier_niveau.
```css
.btn-action-standard {
  padding: 4px 0; background: transparent; border: none;
  border-bottom: 1.5px solid rgba(245,234,224,0.45);
  font-family: 'Libre Baskerville'; font-size: 12px; font-weight: 600;
  letter-spacing: 0.6px; text-transform: uppercase; color: #F5EAE0;
}
.btn-action-standard:hover { border-bottom-color: #F5EAE0; }
```
ivoire_pur_en_toute_circonstance · hover=**seule_la_bordure_s'intensifie**,0_changement_de_couleur_de_texte(itération_intermédiaire_abandonnée) · remplace_l'usage_actuel_de_`c-btn-secondary`.

**btn-action-mineure** — version_réduite/discrète. Remplace_le_doublon_trouvé_par_l'audit(`.btn-secondary`_legacy_style.css_ET_`.c-btn-secondary shrink-0`_components.css,quasi-identiques_à_0.05_d'opacité_de_texte_près) → fusion_en_1_seule_classe.
```css
.btn-action-mineure {
  padding: 3px 0; background: transparent; border: none;
  border-bottom: 1px solid rgba(245,234,224,0.3);
  font-family: 'Libre Baskerville'; font-size: 11px; font-weight: 600;
  letter-spacing: 0.5px; text-transform: uppercase; color: rgba(245,234,224,0.65);
}
.btn-action-mineure:hover { border-bottom-color: rgba(245,234,224,0.65); color: #F5EAE0; }
```
11px_délibérément_sous_le_standard(12px) — cohérent_avec_son_rôle_discret,**décision_actée**.

**btn-action-majeure** — remplace_l'ancien_"Sceau"(`.c-btn-primary`)_ET_le_bouton_à_fond_plein_orphelin(`bg-gris-mauve`,1_occurrence_S16),tous_deux_supprimés. Mécanique_**toggle_pill_exacte,PAS_un_cadre_à_fond_plein**.
```css
.btn-action-majeure {
  display: inline-flex; align-items: center; height: 45.5px; padding: 5px;
  border-radius: 22.75px; border: 1.75px solid rgba(245,234,224,0.25);
  background: transparent; font-family: 'Libre Baskerville'; position: relative;
}
.btn-action-majeure .track-label {
  display: inline-flex; align-items: center; justify-content: center;
  height: 100%; padding: 0 24px; border-radius: 18px;
  font-size: 12px; font-weight: 600; letter-spacing: 0.6px; text-transform: uppercase;
  color: #F5EAE0; background: transparent; transition: background 400ms ease-out;
}
.btn-action-majeure:hover .track-label { background: rgba(245,234,224,0.15); }
```
géométrie: piste_externe_45.5px_haut · bordure_1.75px · padding_interne_5px → **pavé_intérieur_résultant_32px_haut**.
fond_pavé_hover=ivoire_opacité_**0.15**(valeur_exacte_du_toggle_pill_actif) · **0_couleur_d'accent_contextuel** — décision_actée_pour_éliminer_le_cas_non-géré_des_pages_sans_famille_olfactive(Paramètres/Import/JSON/Correspondances/Compatibilité) → identique_sur_toute_l'app.

**Toggle pill** — mécanique_Switch,**documentée_en_propre_à_§5.1ter**(section_créée_Phase_5_Bloc_2_point_5.4;le_renvoi_"non_encore_documentée/sera_créée"_est_caduc). Rappel: le_Switch_est_une_mécanique_**hors_des_3_familles_ci-dessus**,il_n'en_constitue_pas_une_4e. Texte_aligné_sur_**12px/600**(était_10px/400,taille_orpheline_non_rattachée_à_la_charte,corrigée) — §5.1ter_trace_l'écart_d'implémentation_restant_sur_ce_point.

**Famille "fond coloré au repos"**(ex_`bg-famille-fruite/20`,`bg-ivoire/10`): conservée_telle_quelle,texte_**12px/400**_inchangé. usage_à_définir_ultérieurement_par_Romain — **non_tranché_ici**.

**Règle_de_spécification_du_texte(actée)**: le_texte_de_chaque_famille_de_bouton_est_spécifié_DANS_sa_propre_fiche(ci-dessus),**PAS_renvoyé_vers_une_classe_de_texte_courant_générique**(§3.4_t1/t2/t3) — permet_des_tailles_différentes_par_bouton_sans_complexifier_le_texte_courant.

**ÉTAT D'IMPLÉMENTATION — `[IMPLÉMENTÉ 19/08/2026]`** *(Phase_5_Bloc_7,point_5.18 — cette_section_décrivait_une_CIBLE_depuis_l'Étape_0bis(documentation_seule) ; elle_décrit_désormais_le_code_réel)* :
- **`btn-action-majeure`** — 19_porteurs : les_18_ex-`.c-btn-primary`(+variante_`--on-ivoire`_supprimée)+le_bouton_à_fond_plein_orphelin_`bg-gris-mauve`(écran_Import). Les_2_classes_que_cette_section_annonçait_supprimées_le_sont_effectivement.
- **`btn-action-standard`** — 58_porteurs,tous_ex-`.c-btn-secondary`. 3_overrides_inline_`color:#F5EAE0`_retirés_au_passage(redondants:la_famille_EST_ivoire_pur).
- **`btn-action-mineure`** — 1_porteur : le_"Renommer"_du_titre_d'exercice(§8.4,rattachement_explicite). Le_`.btn-secondary`_legacy_de_style.css_que_l'audit_désignait_comme_sa_cible_s'est_révélé_être_**une_sous-navigation**(`.params-subnav`,6_boutons,5_portant_`.active`_pour_marquer_l'écran_courant) — donc_§7_Navigation,pas_une_famille_de_bouton : **non_migré,volontairement**.
- **`.c-btn-secondary`_survit_pour_3_boutons_seulement** — Conclusion_d'exercice(Valide/À_retravailler/Abandonné)+Type_à_créer(Accord/Formule). Ce_sont_des_**sélecteurs_d'état_persistants**(ils_portent_`.is-active`),que_§5.1ter_rattache_au_Switch_et_interdit_explicitement_de_rattacher_aux_3_familles. Leur_migration=chantier_Switch,qui_porte_en_plus_l'écart_typo_encore_ouvert_en_5.17(10px/400_vs_12px/600_acté) — **hors_périmètre_5.18**.

**3_précisions_d'implémentation**(non_traitées_par_les_fiches_CSS_ci-dessus,tracées_dans_components.css) : `font-family`=`var(--font-body)`_au_lieu_du_littéral(même_valeur,idiome_du_fichier) · `cursor:pointer`_repris_des_classes_remplacées(les_`<button>`_natifs_ont_`cursor:default`) · `transition`_sur_standard/mineure_dérivée_de_§9/§7.1(250ms)_et_reprise_des_classes_remplacées. **Effet_de_bord_traité** : `button:not(.btn-primary){transform:translateY(-2px)}`(style.css)_appliquait_un_lift+ombre_à_TOUS_les_boutons — les_3_familles_en_sont_exclues,pour_le_motif_déjà_écrit_dans_ce_bloc_à_l'origine(leur_hover_est_spécifié_ici_de_façon_exhaustive,un_2e_effet_serait_incohérent).

**Limite_mesurée_de_la_géométrie_`btn-action-majeure`** : le_"pavé_intérieur_résultant_32px"_annoncé_ci-dessus_suppose_que_la_bordure_1.75px_soit_rendue_exactement. Mesure_réelle(Chrome,dpr_1) : la_bordure_est_arrondie_à_**1px**_au_rendu → pavé_**33.5px**_au_lieu_de_32px. Hauteur_de_piste(45.5px),arrondi(22.75px)_et_typo(12px/600)_sont_eux_exacts. Constat,pas_correctif : changer_les_valeurs_actées_relèverait_d'un_arbitrage.

### 5.1bis Arrondis — 4 valeurs canoniques
*(section_créée_Phase_5_Étape_0bis)* — référence_courte(même_esprit_que_§2_familles_olfactives). Résultat_d'une_fusion_actée_de_6_valeurs_mesurées_par_l'audit.

| Valeur | Usage | Origine |
|---|---|---|
| `4px` | badges/étiquettes_ponctuelles(haut_volume),**barres_de_répartition**(`.ratio-bar`,§8.3) | fusion_3px(flag_qualitatif)+4px(badges_Tailwind) — même_rôle_fonctionnel,1_seule_valeur_retenue · **passe_2**: `.ratio-bar`(3px_mesuré,hors_canon)_rejoint_4px |
| `6px` | cartes,modales,cadres_englobants(groupes_de_filtre_type_"Intensité_odorante") | fusion_6px(cartes)+8px(modales) — 0_distinction_fonctionnelle_ne_justifiait_l'écart,cadres_englobants_alignés_dans_le_même_geste |
| `12px` | boutons,chips,badges_de_statut | inchangé — double_exact_de_6px |
| `pill`(9999px/50%) | filtres,toggles,points_d'état,`btn-action-majeure` | inchangé,rupture_de_nature(capsule) — jamais_fusionné_avec_les_valeurs_ci-dessus |

**principe_directeur_6/12(pas_une_coïncidence)**: *le_contenant_est_toujours_la_moitié_du_contenu_qu'il_héberge* — carte(6px)⊃bouton/chip/badge_statut(12px).
valeurs_mortes_auditées(14px_`.card`,14px_`.formule-card`,12px_calc_`.formule-card__fond-mauve`,6px_`.input`_orpheline,4px_`.badge-famille`/`.scentree-badge`_orphelins,18px_`--radius-pill`_jamais_rendu,3px_`.c-badge-conclusion`_invisible,6px_`.c-toast`): **volontairement_non_documentées_ici** — nettoyage=Bloc_3_d'exécution(code),hors_périmètre_de_ce_document.

### 5.1ter Switch — pilule segmentée
*(section_créée_Phase_5_Bloc_2_point_5.4 — comble_le_manque_signalé_par_§5.1"Toggle_pill". **DOCUMENTATION_D'EXISTANT**: la_mécanique_décrite_ici_est_celle_**mesurée_dans_le_DOM**(styles_calculés,3_porteurs_réels_existants),PAS_une_mécanique_reconçue. 0_modification_de_comportement_par_cette_section.)*

**Nature**: mécanique_**hors_des_3_familles_de_boutons_§5.1** — un_Switch_n'est_pas_une_action,c'est_un_**sélecteur_d'état_persistant**_affichant_en_permanence_l'intégralité_de_ses_options. Ne_jamais_le_rattacher_à_`btn-action-standard/mineure/majeure`,ne_jamais_créer_de_4e_famille_pour_lui. Référence_visuelle_de_l'app=**STUDIO/ÉCOLE**(écran_Accords/Formules).

**Anatomie(valeurs_mesurées)** — 2_niveaux: 1_piste_englobante + N_segments_frères.
```css
/* piste — capsule englobante, transparente, ne porte aucun état */
.switch { display: inline-flex; align-items: center; gap: 4px; padding: 4px;
  border: 1px solid rgba(245,234,224,0.15); border-radius: 9999px; background: transparent; }
/* segment — 1 option ; l'état vit ICI, jamais sur la piste */
.switch-segment { padding: 4px 12px; border-radius: 9999px; cursor: pointer;
  font-family: 'Libre Baskerville'; font-size: 12px; font-weight: 600; /* §5.1, valeur actée */
  letter-spacing: 1px; text-transform: uppercase; }
.switch-segment[aria-pressed="false"] { background: transparent; color: rgba(245,234,224,0.5); }
.switch-segment[aria-pressed="true"]  { background: rgba(245,234,224,0.15); color: #F5EAE0; }
```
géométrie_mesurée: piste_**35px**_haut(bordure_1px+padding_4px)→segment_**25px**_haut · arrondi_`pill`_sur_les_DEUX_niveaux(§5.1bis,capsule_dans_capsule) · piste_**toujours_transparente**(0_fond,0_ombre).
**états=2_seulement,différenciés_par_fond+opacité_de_texte,JAMAIS_par_la_forme**: inactif=fond_transparent+ivoire_**0.5** · actif=fond_ivoire_**0.15**+ivoire_**pleine_opacité**. `rgba(245,234,224,0.15)`=**exactement_la_même_valeur**_que_le_hover_de_`btn-action-majeure`(§5.1) — cohérence_voulue,1_seule_valeur_d'"état_appuyé"_dans_toute_la_charte.
**0_variation_de_taille,de_graisse_ni_de_forme_entre_actif_et_inactif** — un_segment_actif_ne_grossit_pas,ne_s'épaissit_pas,ne_change_pas_d'arrondi(§10:"forme_qui_grandit"=interdit).

**écart_typo_tracé(mesuré_vs_acté)**: les_porteurs_réels_rendent_aujourd'hui_**10px/400**(utilitaire_`text-[10px]`_Tailwind,`tracking-widest`=1px). §5.1_a_acté_le_passage_à_**12px/600**(taille_orpheline_10px_rattachée_à_la_charte). Valeur_de_référence=**12px/600**;l'implémentation_reste_à_faire — **écart_documenté,pas_résorbé_ici**(5.4=documentation_seule).

**Comportement — 3_cas,1_seul_composant.** Le_comportement_dérive_du_**nombre_d'options**_et_du_**contexte_produit**,jamais_d'une_variante_visuelle:

| Cas | Options | Clic_sur_option_inactive | Clic_sur_option_active | Exemple_réel |
|---|---|---|---|---|
| **A — N_indépendantes** | N≥2,togglables_séparément | active_cette_option_en_plus | **désactive_cette_option** | filtre_Statut(BROUILLON/VALIDÉE/ARCHIVÉE) |
| **B — bascule_simple** | 2,exclusives | bascule_sur_elle,désactive_l'autre | **selon_contexte**(cf_cas_C) | STUDIO/ÉCOLE |
| **C — état_neutre** | — | — | — | cf_ci-dessous |
| **D — double-actif_par_défaut** | 2,exclusives_après_1er_clic | **elle_devient/reste_active_ET_l'autre_devient_inactive** | **identique**(cliquer_l'actif_ne_fait_rien_de_différent_—_elle_était_déjà_seule_active) | PERSONNELS/EXTERNES(19/08/2026) |

**cas_A_—_N_options_togglables_indépendamment**: chaque_segment_porte_son_propre_booléen,plusieurs_actifs_simultanément_possibles. **"tout_désélectionné"=état_neutre_"tout_afficher"**,pas_"rien_afficher" — c'est_la_convention_de_filtrage_de_l'app(objet_de_filtre_vide⇒0_filtre_appliqué),identique_à_celle_des_filtres_familles/tags. Conséquence_visuelle_assumée: **au_repos_les_N_segments_sont_tous_inactifs**(gris_0.5)_alors_que_la_liste_affiche_tout — l'état_neutre_ne_se_signale_par_aucun_segment_allumé.
**cas_B_—_2_options,bascule_simple**: clic_sur_l'une_ou_l'autre_bascule_directement. 0_animation_de_curseur_glissant,0_piste_qui_se_déplace — seul_le_fond_du_segment_change.
**cas_C_—_état_neutre_atteignable_ou_non=propriété_du_CONTEXTE,PAS_du_composant**. Deux_Switch_2-options_visuellement_**identiques**_peuvent_avoir_des_contextes_opposés:
- **STUDIO/ÉCOLE=neutre_JAMAIS_atteignable**,par_**contrainte_fonctionnelle**: les_2_côtés_partitionnent_la_collection(`origine_ecole`_renseigné_ou_absent),un_état_"ni_l'un_ni_l'autre"_n'aurait_aucun_sens_métier. Un_côté_est_donc_toujours_actif.
**RÈGLE_NON_NÉGOCIABLE**: **0_différence_visuelle_entre_les_deux_cas**. Un_Switch_dont_le_neutre_est_inatteignable_ne_reçoit_ni_marquage,ni_bordure,ni_couleur,ni_curseur_distinct. La_contrainte_vit_dans_la_logique,jamais_dans_la_forme — le_lecteur_ne_doit_pas_pouvoir_deviner_le_cas_en_regardant_le_composant.
**cas_D_—_double-actif_par_défaut(3e_variante,actée_19/08/2026,Romain)**: état_**initial**=**les_2_options_actives_simultanément**(et_non_"aucune",contrairement_au_neutre_du_cas_A — ici_le_repos_EST_le_double-actif,pas_son_absence). Clic_sur_une_option=**elle_devient/reste_active_ET_L'AUTRE_devient_inactive**(jamais_l'option_cliquée_elle-même_qui_se_désactive,contrairement_au_cas_A). **0_retour_possible_au_double-actif_par_clic**_une_fois_qu'un_1er_clic_a_eu_lieu — à_la_différence_du_cas_C(reclic_sur_l'actif→neutre),ici_le_"neutre"(double-actif)_n'est_atteignable_qu'au_chargement,jamais_en_reclic. Distinct_du_cas_A(permutation_indépendante,neutre="rien_forcé")_et_des_cas_B/C(bascule_stricte_ou_neutre_par_reclic).

**porteurs_réels_au_moment_de_la_rédaction(3,tous_écran_Accords/Formules)**: STUDIO/ÉCOLE(cas_B+C_non-neutre) · PERSONNELS/EXTERNES(**cas_D**,double-actif_par_défaut — **migré_du_cas_A_le_19/08/2026**,Romain : l'ancien_"neutre_atteignable_par_désélection_des_2"_est_abandonné,remplacé_par_"double-actif_au_repos,exclusif_dès_le_1er_clic,jamais_de_retour_arrière") · BROUILLON/VALIDÉE/ARCHIVÉE(cas_A_à_3_options).
**4e_porteur_ajouté_par_le_point_5.6_du_même_bloc**: **FORMULES ACCORDS**(cas_B_+_cas_C_neutre_**atteignable**,variante_"gros") — jusque-là_rendu_par_2_boutons_`c-btn-primary`_distincts,hors_mécanique_Switch. Sélection_**exclusive**(clic_sur_l'inactif_bascule_et_désactive_l'autre)+**reclic_sur_l'actif→neutre="tout_afficher"**(les_2_listes_s'affichent). Paire_de_contraste_directe_avec_STUDIO/ÉCOLE: **même_cas_B,même_apparence_exacte,neutre_atteignable_pour_l'un_et_pas_pour_l'autre** — illustration_vivante_de_la_règle_du_cas_C.

**variante_"gros"**: **taille_uniquement** — **0_variation_de_graisse,0_variation_de_contraste,0_variation_d'arrondi**. Les_2_états_actif/inactif_gardent_exactement_les_valeurs_ci-dessus(§10).

| | Switch_standard | Switch_"gros" |
|---|---|---|
| segment_`padding` | `4px 12px` | `8px 24px`(doubles_exacts,§4_spacing) |
| segment_`font-size` | 10px_rendu(**12px**_valeur_de_référence_§5.1) | **14px**(=t1,§3.4) |
| tout_le_reste(graisse,couleurs,arrondi,bordure,piste) | — | **identique,0_dérogation** |

Une_variante_"gros"_reste_le_même_composant,pas_un_second_composant. **0_3e_taille** — 2_tailles_de_Switch_et_pas_plus.

### 5.2 Cartes — toujours mauve dégradé, jamais plat/ivoire
```css
.card {
  background: var(--gradient-card-mauve);
  color: #F5EAE0;
  border: 1px solid rgba(245, 234, 224, 0.1);
  border-radius: 6px; /* §5.1bis — ex "4-8px", fusion cartes(6px)+modales(8px) */
  padding: 16-32px selon densité;
  box-shadow: 0 8-20px 22-50px rgba(0,0,0,0.35-0.4);
}
```
principe_non-négociable(révisé_Phase_6.1_Bloc_A): carte(matière/formule/exercice)=fond_mauve_dégradé+texte_ivoire,même_nature_que_fond_page,détachée_par=bordure_discrète+ombre(jamais_contraste_fond). 0_carte_ivoire_restante.
blocs_mauve_secondaires(répartition,notes,échantillons,arborescence): distincts_cartes_par_traitement_plus_léger(0_dégradé_propre,0_ombre) — juste `border:1px_solid_rgba(245,234,224,0.18)`+`border-radius:6px`_sur_fond_page
bordure_gauche_colorée(cartes_matières): `border-left:3px_solid_[couleur_famille]`

### 5.3 Chips de filtre — familles ET tags, 2 mécaniques DISTINCTES
*(réécrite_Phase_5_Bloc_3_point_D,décision_5.10.1_actée_17/08/2026 — l'ancienne_rédaction_groupait_`.fam-chip, .tag-chip`_dans_UNE_seule_règle_à_opacité_partagée:**factuellement_inexact**,les_2_composants_ont_toujours_eu_des_mécaniques_d'état_différentes_dans_le_code)*

**socle_commun(identique_sur_les_2)**: `padding:6px 13px` · `border-radius:12px`(valeur_canonique_chips,§5.1bis) · **t2_bold(12px/600,§3.4)** · `letter-spacing:0.3px` · `text-transform:uppercase` · multi-sélection · même_cadre_de_regroupement(`border:1px_solid_rgba(245,234,224,0.18)`,`border-radius:6px`,`padding:10px`).
**tout_le_reste_diverge,et_c'est_VOULU.**

**Toggle famille** — `.c-fam-chip`,mécanique_**opacité_sur_fond_coloré**:
```css
.c-fam-chip { background: [couleur famille §2]; color: #F5EAE0; border: 1px solid transparent; opacity: 0.35; }
.c-fam-chip.is-selected { opacity: 1; }
```
repos=couleur_de_la_famille_à_**0.35** · sélectionné=**même_couleur_à_1**. La_couleur_est_l'identité_de_la_famille(§2),elle_est_donc_présente_dès_le_repos:seule_son_**intensité**_porte_l'état.

**Chip tag** — `.c-tag-chip`,mécanique_**fond+bordure_sur_contour_neutre**:
```css
.c-tag-chip { background: transparent; color: rgba(245,234,224,0.65); border: 1px solid rgba(245,234,224,0.25); }
.c-tag-chip.is-selected { background: rgba(245,234,224,0.18); color: #F5EAE0; border-color: rgba(245,234,224,0.6); }
```
repos=**contour_seul,0_fond** · sélectionné=fond_ivoire_0.18+texte_ivoire_plein+bordure_renforcée. **0_opacité_manipulée**.

**POURQUOI_2_MÉCANIQUES — décision_actée_5.10.1,ce_n'est_PAS_une_dette**:
| | Familles olfactives | Tags |
|---|---|---|
| nature | **taxonomie_fermée,17_valeurs**(§2) | **collection_libre,non_bornée**(saisie_utilisateur,SCHEMA.md§1) |
| couleur_propre | **oui**,1_hex_officiel_par_famille(§2) | **non**,et_il_ne_peut_pas_y_en_avoir(ensemble_ouvert⇒0_palette_assignable) |
| ce_que_l'état_module | l'**intensité**_d'une_couleur_déjà_porteuse_de_sens | la**présence**_d'un_fond,faute_de_couleur_à_intensifier |

La_mécanique_famille_est_**inapplicable**_aux_tags:sans_couleur_assignée,une_variation_d'opacité_ferait_varier_du_gris_sur_gris,illisible. La_mécanique_tag_appliquée_aux_familles_**détruirait**_l'information_couleur_au_repos. **Les_2_sont_donc_conservées_telles_quelles — 0_convergence_à_planifier,0_dette_ouverte.**
**garde-fou**: toute_nouvelle_famille_de_chip_doit_se_rattacher_à_l'une_des_2_selon_ce_critère(**la_valeur_a-t-elle_une_couleur_officielle_dans_un_ensemble_fermé?**),jamais_en_inventer_une_3e.

**migration_typo(Phase_5_Étape_0bis_passe_2,inchangée)**: chips_mesurées_**11px/600**_par_l'audit_original → **t2_bold(12px/600)**. taille_11→12px(grossissement,conforme_CDC_5.2) · graisse_600_inchangée · valeur_historique_11px=tracée_ici,0_porteur_restant.

### 5.4 Bouton de tri — icône+texte, 2 zones cliquables
cadre_unique(style_bouton),0_séparation_interne: zone_icône(~38px,remplit_case)→clic=bascule_croissant/décroissant · zone_texte(critère_actif)→clic=menu_déroulant(`position:absolute`_superposé,0_déplacement_layout)

### 5.5 Grain de texture (signature visuelle)
```svg
<filter id="grain">
  <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="3" stitchTiles="stitch" result="noise"/>
  <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.14 0"/>
</filter>
```
appliqué: `position:absolute;inset:0`_fond_page_uniquement(jamais_cartes)

### 5.6 Fiche identité matière (mini-carte)
```
[point couleur famille] Nom de la matière (H2_bold — EB Garamond 22px/600, §3.3)
─────────────────────────────────────
Famille          | Sous-famille
[valeur]         | [valeur]
─────────────────────────────────────
Notes (italique, discret) — description olfactive courte
```
grille_2col(Famille/Sous-famille) · fond=mauve_légèrement_plus_clair(`rgba(245,234,224,0.03)`_surimpression)+bordure_fine

### 5.7 Arborescence versions (mère/versions/sous-versions)
format_registre: 1_ligne/version,alinéas_progressifs_profondeur,0_fil_filiation_graphique
```css
.rg-row { padding: 9px 0; }
.rg-row.current { background: rgba(245,234,224,0.1); }
.lvl0 { padding-left: 20px; } /* mère */
.lvl1 { padding-left: 48px; } /* version */
.lvl2 { padding-left: 76px; } /* sous-version */
```
nom_version=**t1(14px/400,§3.4 — migré_de_"EB_Garamond_gras_ivoire"_orpheline_passe_1)** *(CONFIRMÉ_ET_APPLIQUÉ,18/08/2026,décision_Romain — l'ancien_⚠_PROVISOIRE_est_levé. 3_porteurs_migrés:nom_d'exercice_historique(index.html)+2_libellés_du_registre_de_versions"Mère"/`version_label`(même_fichier),tous_`text-sm_text-ivoire`)* · date=Libre_Baskerville_discret(`rgba(245,234,224,0.4)`) · point_vert(`#4CAF50`,~6px)=indicateur_permanent_version_travail(indépendant_version_consultée) · ligne_consultée=fond_éclairci(`rgba(245,234,224,0.1)`)

### 5.8 Flags qualitatifs (Ok/Trop fort/Trop faible/vide)
```css
.flag { width: 64px; padding: 4px 0; border-radius: 4px; text-align: center; font-size: 10px; font-weight: 600; text-transform: uppercase; } /* radius: §5.1bis(ex_3px) · typo: t3_bold §3.4(ex_9px/700) */
.flag-ok { background: #4CAF50; color: #0D2B0F; }
.flag-fort { background: #E53935; color: #3D0A08; }
.flag-faible { background: #FFD54F; color: #3D2F00; }
.flag-empty { background: rgba(31,19,41,0.06); color: rgba(31,19,41,0.35); }
```
toutes_largeurs_identiques · état_vide=explicite(tiret,pas_absence_silencieuse)
typo=**t3_bold(10px/600,§3.4)**_sur_les_4_flags: le_flag_vide_perd_sa_graisse_400_propre(ex_9px/400,sous_la_borne_11px_signalée_en_écart)_absorbée_par_t3_bold · arrondi=4px(§5.1bis,ex_3px)

### 5.9 Liens hypertexte
*(section_créée_Phase_5_Bloc_5,point_5.15 — audit_5.10:seulement_2_liens_dans_toute_l'app,tous_deux_`.scentree-link`)*
```css
.scentree-link {
  color: var(--color-text-primary); /* ivoire #F5EAE0 */
  text-decoration: none;
}
.scentree-link:hover { text-decoration: underline; }
```
2_porteurs(fiche_matière_"Voir_fiche_Scentree"·fiche_technique_"Voir_la_fiche_sécurité") · couleur=**ivoire_fixe**(§1.1,accent_de_texte_standard,PAS_un_accent_contextuel_ni_un_état) · hover=soulignement_seul,0_changement_de_couleur(même_logique_que_btn-action-standard_§5.1,bordure/soulignement_porte_seul_le_feedback) · repos=0_soulignement.
**2_écarts_corrigés_5.15** : (1)_couleur_recolorée_ivoire,était_`var(--color-success)`(#4CAF50) — collision_sémantique_non_intentionnelle(un_lien_n'est_pas_un_état_de_succès,contrairement_aux_collisions_École_§8.1_qui_sont_assumées) ; (2)_hover_réactivé — classe_Tailwind_`underline`_posée_en_dur_sur_les_2_`<a>`_forçait_le_soulignement_permanent_et_neutralisait_`.scentree-link:hover`(même_spécificité_0,1,0,injectée_après_style.css),retirée_du_markup.

---

## 6. FOND DE PAGE — GRADIENT D'AMBIANCE

### 6.1 Principe: lumière bougie, toute la page
```css
background:
  radial-gradient(ellipse 900px 500px at 12% -5%, rgba(163,79,54,0.4) 0%, transparent 60%),
  radial-gradient(ellipse 700px 500px at 88% 30%, rgba(97,44,38,0.3) 0%, transparent 55%),
  radial-gradient(ellipse 800px 600px at 20% 75%, rgba(139,66,74,0.28) 0%, transparent 55%),
  radial-gradient(ellipse 700px 500px at 90% 100%, rgba(97,44,38,0.35) 0%, transparent 55%),
  linear-gradient(155deg, #2A1826 0%, #1F1329 45%, #170D20 100%);
background-color: #1F1329;
```
rationale: éclairage_physique_pièce(jamais_radial_centré_générique) · pages_longues=foyers_répartis_hauteurs_variées

### 6.2 Accueil — variante sobre
```css
background:
  radial-gradient(ellipse 1000px 600px at 50% 30%, rgba(163,79,54,0.3) 0%, transparent 65%),
  linear-gradient(180deg, #221730 0%, #1A0F24 100%);
```
1_foyer_centré_doux · contenu_minimal: eyebrow+titre_H1+phrase_courte_italique+nav_romaine

---

## 7. NAVIGATION — CHIFFRES ROMAINS
base_typographique=**t2_standard**(§3.4: Libre_Baskerville,**12px/400**,uppercase) — décision_Romain(18/08/2026): la_nav_repasse_en_variante_STANDARD(§3.2bis: standard=400,taille_INCHANGÉE=12px — seule_la_graisse_bouge_entre_variantes,jamais_la_taille). Remplace_l'étape_intermédiaire_5.3(12px/600,empruntée_à_`btn-action-standard`_comme_simple_point_de_départ,pas_la_cible_finale) — elle-même_venue_remplacer_la_fourchette_floue_"10-11px"(dernière_fourchette_non-fixe_du_document,éliminée_passe_2). S'applique_aux_5_usages_de_`.nav-items`_dans_l'app(header_dès_l'accueil_+_reste_du_logiciel),règle_CSS_partagée_unique.
```css
.nav-items span { /* typo = t2 standard, §3.4 */
  font-size: 12px; font-weight: 400; text-transform: uppercase;
  letter-spacing: 1px; color: rgba(245,234,224,0.5);
}
.nav-items span.active { color: #F5EAE0; border-bottom: 0.75px solid #F5EAE0; padding-bottom: 3px; }
```
**nuance_conservée**: la_mécanique_d'état_actif_de_la_nav_reste_une_**variation_propre_à_la_nav**,indépendante_du_niveau_typographique_de_base — repos=ivoire_opacité_0.5_**sans_soulignement** · actif=ivoire_pleine_opacité+`border-bottom:0.75px_solid_#F5EAE0`+`padding-bottom:3px`(≠_le_souligné_1.5px_`rgba(245,234,224,0.45)`_permanent_de_`btn-action-standard`,dont_la_nav_ne_partage_plus_que_la_taille) · `letter-spacing:1px`_propre_à_la_nav(≠_0.6px_de_§5.1).
format: `i. matières`,`ii. formules`,`iii. école` · commutateur_Studio/École=Header_dès_Phase_1.1(même_désactivé)
fil_ariane_secondaire_École: `École · [Nom méthode]`,discret,avant_entête_exercice

---

## 8. MODULE ÉCOLE

### 8.1 Dashboard École
1. bibliothèque_4_méthodes,grille_2×2,cartes(mauve_dégradé,§5.2)+bordure_gauche_colorée_méthode
   - carte: nom_méthode(**H2_bold=22px/600**,§3.3 — ex_"EB_Garamond_gras"_sans_taille_chiffrée,rattaché_au_même_niveau_que_nom_de_formule/carte:_c'est_un_nom_d'élément_individuel)_1_ligne + nom_parfumeur_dessous(italique,discret,0_tiret) + description_objectif_pédagogique
   - descriptions_validées: Jean_Carles="Travail de la pondération dans un accord." · Karen_Gilbert_Simplifié="Composition rapide guidée par le ressenti." · Karen_Gilbert_Construction_fonctionnelle="Construction par blocs thématiques — accords ayant une fonction." · Calice_Becker="Construction hors pyramide."
   - **couleurs_de_méthode+ordre_de_grille(actés_5.9,décision_Romain_12/08/2026)** — l'accent porte la **bordure_gauche** de la carte(`--c-card-accent`),jamais_un_fond:

| Position_grille | Méthode | Créateur | Accent |
|---|---|---|---|
| haut_gauche | Méthode Classique | Jean Carles | `#4169E1` bleu |
| haut_droite | Méthode Simplifiée | Karen Gilbert | `#FFD54F` jaune |
| bas_gauche | Articulation Horizontale | Calice Becker | `#4CAF50` vert |
| bas_droite | Construction par Fonctions | Karen Gilbert | `#BA2328` rouge |

   principe_d'attribution: les_2_méthodes_du_**même_créateur**(Karen_Gilbert)_reçoivent_la_**paire_chaude**(jaune+rouge)_et_occupent_la_**colonne_droite** ; les_2_créateurs_uniques_reçoivent_bleu_et_vert_et_occupent_la_**colonne_gauche**. L'ordre_du_tableau_`METHODES_ECOLE_INFO`(school.js)_EST_l'ordre_de_remplissage_de_`grid-cols-2` — le_modifier_déplace_les_cartes.
   **collision_assumée**: `#4169E1`_et_`#BA2328`_sont_aussi_les_couleurs_des_familles_Marin_et_Fruité(§2),`#4CAF50`_celle_de_`--color-success`. Ces_accents_ne_sont_PAS_des_couleurs_de_famille_et_n'ont_aucun_rapport_sémantique_avec_elles — **collision_de_valeur_hexadécimale_acceptée,pas_un_oubli**(décision_Romain).
2. exercices_en_cours_dessous: liste(nom,méthode,statut,date),cliquable_reprise

**écart_assumé_vs_CDC_4.3**: bloc_"Statistiques_de_Pratique"=explicitement_écarté(décision_Romain,pas_oubli)

### 8.2 Page exercice — Jean Carles (référence structure)
1_page_scrollable:
1. carte_entête: titre + sous-nav_romaine(i.Objectif·ii.Matériaux·iii.Expérimentation·iv.Conversion) + fiches_identité_matériaux(grille_3col,§5.6) + bouton"+Ajouter". **max_6_matières,ajout_manuel_1_clic**
2. bloc_Échantillons(mauve,ivoire): Ratio(barre_visuelle,§8.3) / Notes(champ_large) / Meilleur_ratio(colonne_étroite,rond_vert). ligne_ajout:"+Ajouter_échantillon"+2_champs_ratio,**typo=t3_bold(10px/600,§3.4 — migré_de_10.5px_orpheline_passe_1)**
3. bloc_Notes(mauve,ivoire)
4. bloc_Conclusion: statut(Valide/À_retravailler/Abandonné)+**bouton"Convertir_en_accord_Studio"**(action_majeure_du_bloc)

### 8.3 Barre de ratio
```css
.ratio-bar { height: 12px; border-radius: 4px; display: flex; overflow: hidden; } /* §5.1bis — ex 3px, hors des 4 valeurs canoniques */
.ratio-bar-line { position: absolute; width: 1.2px; background: #F5EAE0; left: [X%]; }
```
segments=couleur_famille_par_matériau · trait_ivoire=position_dynamique_vrai_ratio(jamais_fixe_centre)

### 8.4 Titre exercice — nommage libre
format_statique_standard=**H2_bold**(22px/600,§3.3 — même_niveau_que_nom_de_méthode_§8.1:_c'est_un_nom_d'élément_individuel_consulté,pas_titre_de_page)+bouton"Renommer"=**`btn-action-mineure`**(§5.1: 11px/600,Libre_Baskerville,souligné_1px_`rgba(245,234,224,0.3)`,`letter-spacing:0.5px`,uppercase,`color:rgba(245,234,224,0.65)`). clic→titre_éditable,nom_saisi_remplace_défaut. nom_libre_sans_contrainte_format.
**migration(passe_2)**: le_Renommer_avait_une_typo_orpheline_**9px_UC**(sous_la_borne_de_lisibilité,0_famille_de_bouton_assignée)+`padding:4px_12px`+"bordure_fine" → rattachement_intégral_à_`btn-action-mineure`,**9px_abandonné**,padding/bordure_repris_de_la_fiche_§5.1(`padding:3px 0`,`border-bottom:1px`).

### 8.5 Blocs Notes multiples
bloc_"Notes"=plusieurs_blocs_successifs(Note1,Note2...)+bouton"+Ajouter_note"(bordure_pointillée,centré,discret)_sous_dernier_bloc. permet_datage/segmentation_observations.
**implication_data**: champ_`notes`_exercice_École=tableau(`notes:[]`)_pas_chaîne_unique — à_formaliser_SCHEMA.md(`ExerciseState`_non_détaillé_actuellement)

### 8.6 Karen Gilbert Simplifié — structure
1. carte_entête: titre+Renommer,sous-nav_romaine,champs_Thème/Intention+Famille_olfactive_principale,puis_fiches_matériaux(3-4_max)+tag_sensoriel(Frais,Poudré,Sucré...)+quantité
2. bloc_"Évaluation_sur_la_touche"(mauve,ivoire,même_traitement_Notes/Conclusion,0_fond_clair): impression_générale(libre)+3_colonnes_temporelles(t=0min/t=30min/t=2h,champ_propre_chacune)
3. blocs_Notes(multiples,§8.5)
4. bloc_Conclusion(identique_toutes_méthodes)

### 8.7 Karen Gilbert Construction fonctionnelle — structure
1. carte_entête: titre+Renommer,sous-nav_romaine
2. bloc_"Construction_par_blocs_fonctionnels"(mauve,ivoire): 4_lignes_empilées(Cœur/Central,Accessoires,Fond/Fixatifs,Agents_de_Liaison)_chacune=nom+%+jauge_colorée+chips_matières. indicateur_équilibre_global=barre_unique_récap_4_proportions
3. blocs_Notes(§8.5)+Conclusion

### 8.8 Calice Becker — structure
1. carte_entête: titre+Renommer,sous-nav_romaine
2. bloc_"Rôles_fonctionnels_par_ingrédient"(mauve,ivoire): tableau_Matière/Rôle_plastique/**Poids(g)**(pas_Concentration,poids_réel). menu_déroulant_rôle=5_rôles_officiels_CDC(Projection/Sillage,Volume/Texture,Sourdine/Arrondi,Lien_Synthétique,Impact_d'Attaque)+option"Autre..."(champ_texte_libre)
3. bloc_"Réseau_fonctionnel"(carte): radar_SVG,5_axes=rôles,zone_remplie_semi-transparente=répartition_réelle
4. blocs_Notes(§8.5)+Conclusion

**⏳_tâche_à_faire**(non_résolue_visuellement,implication_logique): rôle_personnalisé_"Autre..."_doit_être_reconnu/proposé_auto_autres_matières_même_exercice(0_retape) + radar_doit_afficher_axe_dynamique_rôle_non-standard(pas_seulement_5_officiels). implique_structure_data_par_exercice(liste_rôles_std+perso)+logique_rendu_radar_généralisée — Phase_3.4(dev_réel),non_résolu_ici.

### 8.9 Champs de saisie — fond mauve uniforme
règle_stricte_toutes_méthodes_École: tout_champ(input/textarea)_dans_bloc_mauve(Échantillons,Évaluation,Construction,Rôles,Notes)=fond_mauve(`background:#1F1329`,bordure`rgba(245,234,224,0.15)`),jamais_clair/blanc. texte+placeholder=ivoire(`#F5EAE0`/`rgba(245,234,224,0.35)`_placeholder).

**Note_de_stabilité(19/08/2026)**: une_bascule_générale_de_TOUS_les_fonds_`bg-primary`_vers
`--gradient-card-mauve`_a_été_tentée_puis_**ANNULÉE**(décision_Romain) — le_dégradé_reste
**réservé_aux_cartes**(§5.2)_et_au_fond_de_page(§6.1) ; les_fonds_de_panneau,_de_modale_et
de_champ_restent_sur_le_**plat_`#1F1329`**. `bg-mauve`(`#2D1B3D`,valeur_PRÉ-1.1)_est_en
revanche_bien_**supprimée_définitivement**(token_Tailwind_retiré,17_usages_migrés_vers_#1F1329).

**EXCEPTION_`<select>`(19/08/2026,décision_Romain)** : le_menu_déroulant_fermé_ne_porte
**AUCUN_fond**(`background-color:transparent`) — il_laisse_voir_le_gradient_d'ambiance_de
la_page(§6.1),_exactement_le_même_régime_que_les_boutons_`btn-action-*`(§5.1,tous
transparents+bordure_seule). Le_contrôle_natif_est_neutralisé(`appearance:none`,même_geste
que_`.c-checkbox`)_et_le_chevron_ivoire_est_redessiné_en_CSS_pur(2_dégradés_linéaires,0_asset).
La_**liste_déroulante_ouverte**(les_`<option>`)_reste_en_revanche_**opaque_`#1F1329`**:_c'est
un_popup_natif_rendu_par_l'OS,_il_doit_masquer_le_contenu_sous_lui(texte_de_la_page) ; typo=**t2_standard**(12px/400,§3.4).
dynamique_nb_matières: 2-6_segments(0_segment_fixe_à_0%) · compact(~100px_large,12px_haut)_laisse_espace_colonne_Notes

### 8.10 Modale "barre de commande" — cadrage exercice (PHASE 7.3, 21/08/2026)
**Écart_signalé_à_la_clôture_Phase_7**:aucun_format"barre_de_commande"_n'était_spécifié_ici_avant_cette_entrée(CDC§7.3_renvoyait_à_la_palette_Windows_comme_référence_EXTERNE,pas_à_une_spec_interne)—implémenté`index.html`_sans_inventer_1_seul_token_CSS(0_couleur/taille/rayon_nouveau),**cette_section_documente_l'existant,ne_précède_pas_le_code**.
**Composition**(réutilise_intégralement_l'existant):conteneur=`c-modal-overlay`+`c-modal-card`(§ci-dessus,structure_modale_standard)_avec**ancrage_HAUT**(`align-items:flex-start`+`padding-top:15vh`,au_lieu_du_centrage_vertical_par_défaut_des_autres_modales_du_projet)_ET_largeur_réduite(`max-width:34rem`_vs`28rem`_ancienne_carte_cadrage,`padding:24px`_vs`32px`_standard)—signale_visuellement_"saisie_rapide"_plutôt_que"formulaire". Champ_unique=`c-input`+`c-titre-element`(combinaison_déjà_définie§ci-dessus,22px/600)_**autofocus**(`x-init`+`$nextTick`)_placeholder`"Nom_de_l'exercice…"`_0_label_au-dessus(rupture_volontaire_avec_le_reste_du_projet_où_tout_champ_porte_un_label_uppercase_dédié—le_placeholder_fait_office_de_label_le_temps_de_la_saisie,cohérent_avec_le_geste"barre_de_commande").
**Clavier**:**Entrée**=confirme(même_action_que_le_bouton"Créer")·**Échap**=annule(`@keydown.escape.window`,ferme_depuis_n'importe_quel_focus_dans_la_modale)—les_2_seuls_raccourcis_du_projet_à_ce_jour,limités_à_cette_modale.
**Redondance_supprimée**:la_méthode_est**rappelée_en_libellé**(`text-xs_uppercase`,même_traitement_typographique_que_les_labels_de_champ_ailleurs)_si_déjà_connue(clic_depuis_une_carte_méthode,§8.1)—le`<select>`_méthode_ne_réapparaît_QUE_pour_l'entrée"+Nouvel_exercice"(seul_cas_où_la_redemander_n'est_pas_redondant).
**Aide_contextuelle**:1_ligne`text-xs`sous_le_champ("Entrée_pour_créer·Échap_pour_annuler—nom_modifiable_ensuite_via«_Renommer_»")—renvoie_explicitement_à§8.4(renommage_post-création)_pour_assumer_la_saisie_minimale:le_nom_n'est_pas_figé_à_la_création.

---

## 9. ANIMATIONS & TRANSITIONS
```
Fast:  250ms ease-out   → hover simples (ex: nav active state, champs focus)
Base:  400ms ease-out   → `.btn-action-majeure .track-label` background hover (§5.1)
Slow:  350ms ease-out   → transitions de page/section
```
**⚠_passe_3_corrige_passe_1**: fourchette_"400-650ms_bouton_primaire"_(Sceau,supprimé_passe_1)_remplacée_par_valeur_fixe_400ms_de_`btn-action-majeure`_seul_porteur_actuel_d'animation_interne_de_bouton.
**⚠_règle_opacity_pure(passe_1)_obsolète**: "apparition_couleur_accent=opacity_pure" ne s'applique_plus — `btn-action-majeure`_anime_**background**_(pas_opacity),_0_accent_contextuel(ivoire_0.15_fixe,§5.1). Règle_originelle=sujet_de_débat_design_Phase_0.7,_conservée_historiquement_mais_**sans_application_courante** · si_besoin_futur_d'animation_couleur_accent_on_renverra_à_cette_section_pour_rappel_du_principe_annulé.

---

## 10. RESTRICTIONS ABSOLUES

NE_PAS_FAIRE: blur/glassmorphism_boutons(testé_rejeté) · couleur_chaude_accent_fixe(Ambré,Cuivré) · tout_fond_ivoire_y_compris_cartes(Phase_6.1_Bloc_A,ivoire=texte/accent/bordure_uniquement) · fond_carte/formulaire_plat(toujours_`var(--gradient-card-mauve)`) · **bouton_hors_des_3_familles_§5.1**(ex_">2_formats_bouton",règle_Sceau/Souligné=obsolète_Phase_5_Étape_0bis) · accent_contextuel_sur_`btn-action-majeure`(ivoire_0.15_uniquement,§5.1) · texte_blanc_pur`rgb(255,255,255)`(toujours_ivoire`#F5EAE0`,§3.4) · arrondi_hors_des_4_valeurs_canoniques_§5.1bis · **graisse_700**(charte_400|600_uniquement,§3.2bis) · **taille_de_texte_en_fourchette**(ex_"10-11px","24-34px" — toute_taille=valeur_fixe_rattachée_à_un_niveau) · forme_qui_grandit_transition_couleur · light_mode · responsive_mobile · fil_filiation_complexe_arborescence(alinéas_simples_uniquement)

À_FAIRE_ABSOLUMENT: mauve`#1F1329`/`#140B1C`_fond_page+carte(`--gradient-card-mauve`),ivoire`#F5EAE0`_fixe_texte/accents/bordures · EB_Garamond_H0→H4(§3.3)_et_texte_courant_t1/t2/t3(§3.4),chacun_en_**4_variantes_standard/bold/italic/bold_italic**(§3.2bis,taille_fixe_par_niveau,400|600_uniquement) · boutons=3_familles_§5.1(standard/mineure/majeure)+Switch(**§5.1ter**,mécanique_hors_familles)+famille_fond_coloré · arrondis=4/6/12/pill(§5.1bis) · 17_familles_olfactives(§2)_accent_contextuel · grain_texture_SVG+gradient_multi-foyers_pleine_hauteur · nav_chiffres_romains_minuscules,hover/actif_ivoire_pleine_opacité · blocs_mauve_dédiés(répartition/notes/échantillons/arborescence)_distincts_cartes(traitement_léger,§5.2)

---

## 11. RÉSUMÉ EXÉCUTIF

| Aspect | Valeur |
|--------|--------|
| Palette | mauve`#1F1329`/`#140B1C`(fond,partout,y_compris_cartes)+ivoire`#F5EAE0`(fixe,texte/accents/bordures) |
| Familles Olfactives | 17_couleurs(§2),liste_finale |
| Variantes typo | 4_par_niveau(§3.2bis): standard(400)·_bold(600)·_italic(400_it)·_bold_italic(600_it) — **taille_px_jamais_variable_dans_un_niveau** |
| Display Font | EB Garamond — H0(144)·H1(42)·H2(22)·H3(20)·H4(18),§3.3 · porteurs: H0/H1=standard · H2/H3/H4=_bold |
| Body Font | Libre Baskerville — t1(14)·t2(12)·t3(10),§3.4,toujours_ivoire · porteurs: t1/t2=standard · t2_bold=chips · t3_bold=badges/flags(t3_standard_sans_porteur) |
| Boutons | 3_familles(§5.1): btn-action-standard(12/600,souligné_1.5px)·btn-action-mineure(11/600,souligné_1px)·btn-action-majeure(toggle_pill_45.5px,hover_ivoire_0.15,0_accent) + Switch_§5.1ter(piste_pill_35px⊃segment_25px,actif=ivoire_0.15,12/600)+famille_fond_coloré(12/400,usage_non_tranché) |
| Arrondis | 4_valeurs(§5.1bis): 4px(badges+`.ratio-bar`)·6px(cartes/modales/cadres)·12px(boutons/chips/badges_statut)·pill · principe_contenant=moitié_du_contenu |
| Cartes | toujours_mauve_dégradé(`--gradient-card-mauve`),jamais_ivoire/plat · blocs_secondaires=mauve_encadré_léger |
| Transitions couleur | opacité_pure_calque_fixe_uniquement |
| Grain+gradient | SVG_feTurbulence+multi-foyers_chauds_pleine_page |
| Navigation | chiffres_romains_minuscules(i.ii.iii.),hover/actif_ivoire_pleine_opacité |
| École—dashboard | méthodes_2×2+reprise_exercices,0_bloc_statistiques |
| École—exercice_type | 1_page_scroll: entête(titre_éditable)→bloc_spécifique_méthode→notes_multiples→conclusion |
| École—champs_saisie | fond_mauve_uniforme_partout(0_fond_clair_bloc_mauve) |
| École—notes | blocs_multiples_successifs,pas_champ_unique |
| Plateforme | Desktop_1440px+,dark_intégral(0_exception) |
| Ambiance | Boudoir_Art_Nouveau — carnet_parfumeur_table_pénombre |

---
MAJ:17/08/2026(Phase_5_Bloc_3:§5.3_réécrite[2_mécaniques_de_chip_distinctes,décision_5.10.1]) · MAJ_antérieure:17/08/2026(Bloc_2_point_5.4:§5.1ter_Switch_créée[3_cas,mécanique_mesurée],renvoi_Toggle_pill_§5.1_repointé) · MAJ_antérieure:17/08/2026(Étape_0bis_passe_3:version_sync,renvoi_Switch_corrigé) · MAJ_antérieure:17/08/2026(passe_2:4_variantes_§3.2bis,H2/H3/H4→_bold,t3→t3_bold,6_migrations_composants) · MAJ_antérieure:17/08/2026(passe_1:H0-H4_§3.3,t1-t3_§3.4,3_familles_boutons_§5.1,4_arrondis_§5.1bis) · MAJ_antérieure:06/08/2026(Phase_6.1_Bloc_A,dark_intégral:0_fond_ivoire,cartes_mauve_dégradé) · Référence:CAHIER_DES_CHARGES_V6.md(source_vérité_projet) · Status:✅Production_Ready(Matières,Formules[liste+fiche],Dashboard_École,4_méthodes_pédagogiques_validées_visuellement,dark_intégral) · tâche_en_attente:reconnaissance_rôles_personnalisés_Calice_Becker(§8.8,Phase_3.4)
