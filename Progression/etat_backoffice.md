# Back-office — État à date

> Dernière mise à jour : 2026-11-28 — **Phase 0 + Phase 1**, **lots 2A à
> 2C** (sections, catégories), **Phase 3 complète** (3A médiathèque, 3B contenus,
> 3C portfolio) et **lots 4A à 4I** (plans, ébénisterie, immobilier, leads,
> devis, commandes et paiements, chantiers, utilisateurs, paramètres et
> activité) livrés et vérifiés : les écrans du cahier §20 à §30 sont couverts
> côté interface. **Prochaine étape** : revue visuelle et audits d'accessibilité
> complets, puis Phase 6 (backend réel). La projection publique est livrée au
> niveau de la couche de données et des écrans : l'adaptateur HTTP reste à écrire.

## 1. Ce que contient le lot

| Couche            | Emplacement                                       | Contenu                                                                                                                                                                |
| ----------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contrats partagés | `packages/contracts/`                             | 4 rôles, 63 permissions, matrice par rôle, libellés                                                                                                                    |
| Application       | `apps/admin/`                                     | App React 19 + Vite 8 + Tailwind 4, autonome                                                                                                                           |
| Données           | `apps/admin/src/{schemas,repositories,fixtures}/` | Validation Zod à la frontière, dépôt mock, magasins                                                                                                                    |
| Domaine           | `apps/admin/src/domaine/`                         | Règles métier pures, partagées écran / dépôt                                                                                                                           |
| Règles            | `apps/admin/src/{permissions,navigation}/`        | Filtrage par permission, table de navigation §46                                                                                                                       |
| États             | `apps/admin/src/hooks/`                           | Machine d'états unique + thème                                                                                                                                         |
| Interface         | `apps/admin/src/components/{ui,etat,shell}/`      | Primitives, états non-happy, ossature, cartouche                                                                                                                       |
| Écrans            | `apps/admin/src/features/`                        | Tableau de bord, sections, catégories, médiathèque, contenus, portfolio, plans, ébénisterie, immobilier, leads, devis, commandes et paiements, chantiers, utilisateurs |
| Garde-fous        | `apps/admin/src/__tests__/interdits.test.ts`      | 11 règles statiques                                                                                                                                                    |

## 2. Commandes

```bash
npm run dev:admin        # http://localhost:5173/admin
npm run test:admin       # 1729 tests verts (189 fichiers)
npm run typecheck:admin  # 0 erreur
npm run lint:admin       # 0 erreur
npm run build:admin      # tsc + bundle de production
```

## 3. Vérifications réellement passées

| Vérification                 | Résultat                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------ |
| `npm run test:admin`         | **1729 verts** (189 fichiers) — voir `evolution` tranche 26                                      |
| `npm run typecheck:admin`    | 0 erreur                                                                                         |
| `npm run lint:admin`         | 0 erreur, 0 avertissement                                                                        |
| `npm run build:admin`        | Vert — `tsc + vite build` (l'alerte « chunk > 500 Ko » est antérieure, bundle unique de l'admin) |
| `npm test` (suite racine)    | **363 tests** verts (77 fichiers), dont 11 tests de permissions et la projection publique        |
| `npm run typecheck` (racine) | 0 erreur                                                                                         |
| Contraste AA clair + sombre  | vérifié par test sur les valeurs lues dans `admin.css` (25 paires par thème)                     |
| Jetons de thème              | chaque utilitaire de couleur et d'ombre employé correspond à un jeton déclaré                    |
| `next build` (site public)   | 26 pages générées, projection publique branchée sur le magasin asynchrone                        |

## 4. Vérifications **non** passées

| Vérification                               | État                          | Pourquoi                                                                                                                                                                                                                        |
| ------------------------------------------ | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Revue visuelle desktop 1440 px             | **Partielle**                 | Tableau de bord, liste des plans et création recapturés après la v2 (sombre) + formulaire clair, visionnés. La liste des plans **en clair** et les autres écrans, notamment les lots 4G à 4I, restent à recapturer après la v2. |
| Revue visuelle mobile 390 px et zoom 200 % | **Partiel**                   | Captures 390 × 844 du lot 3C, antérieures à la v2. Le zoom 200 % n'a pas été exécuté.                                                                                                                                           |
| Tests end-to-end navigateur                | **Skipped**                   | Hors périmètre du lot (décision A9).                                                                                                                                                                                            |
| Axe / Lighthouse                           | **Axe : reporté après la v2** | Les audits axe du 3C sont antérieurs à la refonte ; à rejouer sur les écrans refondus. Lighthouse n'a pas été exécuté.                                                                                                          |

## 5. Checklist manuelle de revue visuelle

Checklist de contrôle, partiellement exécutée pour le 3C (captures desktop et
smoke mobile) ; les points non exécutés restent explicitement ouverts :

1. **1440 × 900, thème clair** — densité, hiérarchie, alignement des chiffres (`tabular-nums`), filets visibles.
2. **1440 × 900, thème sombre** — aucun halo, aucun texte invisible, la bascule ne « scintille » pas.
3. **Sections, catégories, contenus et portfolio, 1440 px** — colonnes lisibles, actions alignées à droite, aucune colonne tronquée ; le voile des confirmations assombrit bien la page.
4. **Contenus et portfolio, 1440 px** — cartouche (brouillons, publiés, archivés), filtres en cascade, formulaire deux colonnes, barre d'action collante opaque, type figé visiblement désactivé.
5. **390 × 844** — tiroir de navigation, cibles tactiles ≥ 44 px, défilement horizontal du tableau plutôt qu'écrasement des colonnes.
6. **Clavier seul** — lien d'évitement, `⌘K`, `Échap` (tiroir, palette, confirmations), focus restitué, ordre de tabulation = ordre visuel.
7. **Zoom 200 %** — aucun texte coupé, aucune barre horizontale.
8. **Navigation au rôle** — profil `CHEF_DE_PROJET` : ni Paramètres ni Utilisateurs ; sur les sections, les contenus et le portfolio, aucune action d'écriture ; modules « Bientôt » sans lien.
9. **Portfolio archivé** — la ligne de liste reste consultable, la fiche porte le titre du projet, aucune action d'édition, de publication ou de restauration n'est proposée.

## 6. État des modules

| Module                                                      | Écran                | Navigation |
| ----------------------------------------------------------- | -------------------- | ---------- |
| Tableau de bord                                             | livré                | actif      |
| Sections (lecture, actions, création, édition)              | livré (lots 2A + 2B) | actif      |
| Catégories (arbre, actions, création, édition)              | livré (lot 2C)       | actif      |
| Médiathèque (import, filtres, édition, archive)             | livré (lot 3A)       | actif      |
| Contenus (liste, filtres, création, édition)                | livré (lot 3B)       | actif      |
| Portfolio (liste, filtres, création, édition, archive)      | livré (lot 3C)       | actif      |
| Plans (liste, filtres, création, édition, archive)          | livré (lot 4A)       | actif      |
| Ébénisterie (liste, filtres, création, édition)             | livré (lot 4B)       | actif      |
| Immobilier (liste, filtres, création, édition)              | livré (lot 4C)       | actif      |
| Leads (file, filtres, création, édition, transitions)       | livré (lot 4D)       | actif      |
| Devis (liste, filtres, création, édition, transitions, PDF) | livré (lot 4E)       | actif      |
| Commandes (liste, filtres, détail, transitions auditées)    | livré (lot 4F)       | actif      |
| Paiements (registre, preuve, réconciliation, remboursement) | livré (lot 4F)       | actif      |
| Chantiers (file, détail, tâches, journal, HSE)              | livré (lot 4G)       | actif      |
| Utilisateurs, rôles et permissions                          | livré (lot 4H)       | actif      |
| Paramètres de la plateforme et journal d'activité           | livré (lot 4I)       | actif      |

Une route saisie pour un module non livré affiche « Écran en préparation » avec
un retour au tableau de bord — jamais un écran vide. Un test vérifie que tout
module marqué livré possède bien sa route montée : un lien actif vers « Écran
en préparation » est désormais impossible en silence.

## 7. Ce que la Phase 2 n'a **pas** encore livré

Le critère de réussite du cahier §54 (« créer une section, la publier, la voir
apparaître dans _Sections_ public, sans modifier le code du site ») dépend de
la projection serveur et de la migration `SectionMetier`. Tant que les lots 2D
et 2E ne sont pas faits :

- le dépôt mock rend ses changements **en mémoire** : recharger la page
  restaure l'état de démonstration, et l'interface ne prétend pas le contraire ;
- le site public lit une source de démonstration propre, pas les données saisies dans l'admin ; la bascule HTTP est la Phase 6 ;
- la création et l'édition d'une section et d'une catégorie sont **ouvertes** (lots 2B et 2C livrés) :
  formulaires deux colonnes avec aperçu vivant, code figé, confirmation avant
  de quitter un formulaire modifié ; en revanche l'action « Prévisualiser »
  de la liste reste fermée (projection serveur du lot 2E requise).

> Le lot 3C ferme la Phase 3 **côté interface**. La projection publique est
> désormais branchée sur un contrat asynchrone, mais les lots 2D/2E, l'adaptateur
> HTTP et le passage du mock à l'API restent la partie serveur, non ouverte ici.

## 8. Lot 2C — livré le 2026-10-18

> Suite verte : 389 tests (49 fichiers), `tsc` 0 erreur, `eslint` 0,
> `vite build` vert. Prochain lot : **2D — migration additive Categorie + SectionMetier**.

### 8.1 Commandes de vérification (rejouées à la livraison)

```bash
cd apps/admin
npm test                 # 49 fichiers, 389 tests verts (~19s)
npm run typecheck        # 0 erreur
npm run lint             # 0 erreur
npm run build            # tsc + vite build verts
```

### 8.2 Ce qui est **livré et vérifié** (base du lot 2C)

| Fichier                                 | Contenu                                                                                                   | Testé    |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------- | -------- |
| `domaine/categories.ts`                 | `peutDeplacerCategorie`, `raisonRefusDeplacement`, `lignesVisiblesArbre`, `interdictionCycle`, hiérarchie | 11 tests |
| `schemas/categorie.ts`                  | `schemaCategorie`, `schemaSaisieCategorie`, `schemaSaisieCreationCategorie`                               | 7 tests  |
| `repositories/categories-en-memoire.ts` | CRUD catégorie, permutation d'ordre atomique, contrôle de cycle et fratrie                                | 14 tests |
| `features/categories/*`                 | Arbre interactif, formulaires création/édition 2 colonnes avec aperçu, confirmation de dépublication      | 37 tests |
| `components/ui/confirmation-action.tsx` | Dialogue Radix accessible extrait et partagé entre sections et catégories                                 | partagé  |

---

## 9. Lot 3A — Médiathèque, livré le 2026-10-18

> Suite verte : **571 tests (61 fichiers)**, `tsc` 0 erreur, `eslint` 0,
> `vite build` vert. Prochain lot : **3B — moteur de contenus**.

### 9.1 Commandes de vérification (rejouées à la livraison)

```bash
cd apps/admin
npm test                 # 61 fichiers, 571 tests verts
npm run typecheck        # 0 erreur
npm run lint             # 0 erreur
npm run build            # tsc + vite build verts
```

### 9.2 Ce qui est **livré et vérifié** (base du lot 3A)

| Fichier                                                  | Contenu                                                                                                                                                 | Testé               |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `domaine/media.ts`                                       | `raisonRefusFichier/Alt/Archivage`, `cleStockage`, `trierMedias`, `filtrerMedias`, `erreursEdition`, `formatOctets`, longueurs et convention de dossier | 43 tests            |
| `schemas/media.ts`                                       | `schemaMediaAsset`, saisies d'import et d'édition, `schemaFiltresMedias`, `schemaDossier`                                                               | 19 tests            |
| `fixtures/medias.ts`                                     | 12 photos WebP réelles + 2 PDF, mesures relevées sur les fichiers servis                                                                                | —                   |
| `repositories/medias-en-memoire.ts`                      | `lister`, `importer` (lot atomique), `modifier`, `archiver`, clé libre avec suffixe                                                                     | 16 tests            |
| `repositories/mock-medias.test.ts`                       | Contrat `AdminRepository` étendu par 4 méthodes                                                                                                         | 11 tests            |
| `features/medias/filtres-url.ts`                         | Filtres profonds dans l'adresse : lecture totale, écriture sans champ inutile                                                                           | 11 tests            |
| `features/medias/preparation-import.ts`                  | Dépôt → lignes préparées, refus nommés, alternative proposée depuis le nom                                                                              | 15 tests            |
| `features/medias/valeurs-formulaire-media.ts`            | Champs en texte, pourcentage → ratio, toutes les fautes d'un coup                                                                                       | 13 tests            |
| `features/medias/carte-media.tsx` + `vignette-media.tsx` | Fiche dense, alt affiché, planche technique honnête sans aperçu inventé                                                                                 | 12 tests            |
| `features/medias/tiroir-import.tsx`                      | Glisser-déposer **et** champ natif (clavier), refus nommés, dossier de lot, import bloqué si défaut                                                     | 11 tests            |
| `features/medias/dialogue-edition-media.tsx`             | Fiches mesurées en lecture seule, préremplissage, point focal en %, refus du service en `role="alert"`                                                  | 9 tests             |
| `features/medias/ecran-medias.tsx`                       | États non-happy, filtres URL, vide filtré ≠ vide global, interdit, région d'annonce unique                                                              | 18 tests            |
| `features/medias/use-medias-ecran.ts`                    | Lecture sans optimisme, retouche des réponses du service                                                                                                | couvert par l'écran |
| `components/ui/cartouche.tsx`                            | **Signature du back-office** : `RÉF · STATUT · MAJ` fileté d'accent, définitions et note                                                                | 4 tests             |
| `public/demo-medias/README.md`                           | Actifs de démonstration documentés, mesures réelles, remplacement en Phase 6                                                                            | —                   |

Navigation : entrée `medias.disponible = true`, route `contenu/medias` montée,
fil d'Ariane dérivé (« Accueil › Contenu › Médiathèque »), palette de commandes
à jour.

### 9.3 Ce que le 3A ne prétend **pas** faire

- Aucun stockage : un fichier importé n'a pas d'URL publique, la carte l'écrit
  (« Aperçu non conservé ») et le cartouche rappelle que la démonstration ne
  conserve rien. Le pipeline `PENDING → READY` arrive en Phase 6.
- Aucun « quota consommé » : il n'existe pas de stockage à quota. Le cartouche
  affiche ce qui est réellement mesuré — images, documents, poids total.
- Le sélecteur de média réutilisable est arrivé avec le lot 3B
  (`features/medias/selecteur-media.tsx`), monté à la demande par les
  formulaires de contenu.
- La suppression est douce (archivage), refusée avec le compte d'utilisations
  quand le média est encore attaché à des contenus.

---

## 10. Lot 3B — Moteur de contenus, livré le 2026-10-24

> Suite verte : **751 tests (81 fichiers)**, `tsc` 0 erreur, `eslint` 0,
> `vite build` vert. Prochain lot : suite de la Phase 3 — Portfolio, puis
> projection publique.

### 10.1 Commandes de vérification (rejouées à la livraison)

```bash
cd apps/admin
npm test                 # 81 fichiers, 751 tests verts
npm run typecheck        # 0 erreur
npm run lint             # 0 erreur
npm run build            # tsc + vite build verts
```

### 10.2 Ce qui est **livré et vérifié** (base du lot 3B)

| Fichier                                            | Contenu                                                                                                       | Testé                |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------- |
| `domaine/texte.ts`                                 | `sansAccents`, `normaliserComparaison`, `slugifier`, `coder` — partagés par sections, médias, contenus        | 5 tests              |
| `domaine/contenu.ts`                               | Typologie et libellés, longueurs, slug dérivé, refus de couverture et de publication, filtres, tri            | 26 tests             |
| `schemas/contenu.ts`                               | DTO avec invariants `PUBLIE ⇔ publieLe` / `ARCHIVE ⇔ supprimeLe`, saisies création/édition, filtres           | 15 tests             |
| `fixtures/contenus.ts`                             | 12 contenus (5 brouillons, 5 publiés, 2 archivés), 7 types, 8 couvertures ; compteurs ajustés                 | intégrité            |
| `repositories/contenus-en-memoire.ts`              | Unicité `(section, slug)`, publication, archivage, couverture et usages, refus d'édition d'un archivé         | 22 tests             |
| `repositories/mock-contenus.test.ts`               | Contrat des 6 méthodes, recomposition des compteurs N14, intégrité des fixtures                               | 14 tests             |
| `features/contenus/*`                              | Capacités, filtres URL, référentiel, valeurs, couverture, aperçu, filtres, actions, table, formulaire, écrans | 89 tests             |
| `features/medias/selecteur-media.tsx`              | Dialogue des images prêtes, recherche, sélection, Échap, `aria-pressed`                                       | 6 tests              |
| `components/ui/{champ,zone,selecteur}.tsx`         | États désactivés lisibles, ajoutés après la revue visuelle                                                    | écrans               |
| `app/router.tsx`, `navigation/table-navigation.ts` | Trois routes de contenus, entrée `contenus` active, fil d'Ariane                                              | routeur + navigation |

Navigation : entrée `contenus.disponible = true`, routes `/admin/contenus`,
`/admin/contenus/nouvelle` et `/admin/contenus/:contenuId`, fil d'Ariane
« Accueil › Contenu › Contenus ».

### 10.3 Ce que le 3B ne prétend **pas** faire

- Aucune projection publique : publier enregistre un statut, le site Next ne
  lit pas encore l'admin. Le cartouche de la liste et l'aperçu du formulaire
  l'écrivent, plutôt que de laisser croire à une page en ligne.
- Aucun éditeur structuré : le champ « Contenu » est du texte brut ; la mise en
  forme riche et l'assainissement serveur viendront avec la projection.
- Aucun stockage réel : les couvertures pointent vers les actifs de
  démonstration ; la médiathèque garde les limites du lot 3A.
- Aucune lecture unitaire (`getContenu`) : l'édition lit la liste et y trouve
  sa ligne. Le service ajoutera la méthode sans changer l'écran.
- Aucune restauration d'archivage : un contenu archivé reste consultable, mais
  ne se modifie plus et ne se publie plus.
- Mobile 390 px, zoom 200 %, Axe et Lighthouse : `Skipped`, rien n'a été
  mesuré sur le 3B.

---

## 11. Lot 3C — Portfolio, livré le 2026-10-26

> Suite verte : **939 tests (101 fichiers)**, dont **181 tests portfolio
> (20 fichiers)** ; 11 tests de permissions dans la suite racine. `tsc` 0
> erreur, `eslint` 0, `vite build` vert. Suite racine : 350 tests (74 fichiers).
> Prochaine étape : projection publique.

### 11.1 Commandes de vérification (rejouées à la livraison)

```bash
cd apps/admin
npm test                 # 101 fichiers, 939 tests verts
npm run typecheck        # 0 erreur
npm run lint             # 0 erreur
npm run build            # tsc + vite build verts

cd ../..
npm test                 # 350 tests verts (74 fichiers)
npm run typecheck        # 0 erreur
npm run build            # next build, 28 pages générées
```

### 11.2 Ce qui est **livré et vérifié** (base du lot 3C)

| Fichier                                            | Contenu                                                                                                                       | Testé                |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| `domaine/portfolio.ts`                             | Slug, longueurs, validation, refus de publication, filtres et tri, limites galerie/contenus associés                          | 19 tests             |
| `schemas/portfolio.ts`                             | DTO, saisie unique création/édition, filtres, invariants `PUBLIE ⇔ publieLe` / `ARCHIVE ⇔ supprimeLe`                         | 17 tests             |
| `fixtures/projets-portfolio.ts`                    | 8 projets (4 publiés, 2 brouillons, 2 archivés), références médias et contenus cohérentes                                     | 8 tests              |
| `repositories/projets-portfolio-en-memoire.ts`     | Unicité globale du slug, références, publication, dépublication, archivage, delta d'usages des médias                         | 25 tests             |
| `repositories/mock-portfolio.test.ts`              | Contrat des 6 méthodes et intégrité des fixtures                                                                              | 9 tests              |
| `features/portfolio/*`                             | Capacités, filtres URL, chargement groupé, table, actions, formulaires, couverture, galerie, contenus, aperçu, fiche archivée | 103 tests            |
| `packages/contracts/permissions.ts`                | 5 permissions `portfolio.*`, matrice ADMIN / SUPER_ADMIN / CHEF_DE_PROJET, libellés                                           | 11 tests             |
| `components/shell/fil-ariane.tsx`                  | Parent cliquable sur les détails, libellés « Détail », « Nouveau », « Nouvelle »                                              | tests dédiés         |
| `components/ui/cartouche.tsx`                      | Paires libellé/valeur groupées, repli mobile sans séparation                                                                  | tests dédiés         |
| `styles/admin.css`                                 | Jetons `encre-2` / `encre-3` corrigés, contraste texte AA dans les deux thèmes                                                | 25 paires × 2        |
| `app/router.tsx`, `navigation/table-navigation.ts` | 3 routes portfolio, entrée active avec `portfolio.read`, palette et fil d'Ariane                                              | routeur + navigation |

Navigation : entrée `portfolio.disponible = true`, routes
`/admin/contenu/portfolio`, `/admin/contenu/portfolio/nouveau` et
`/admin/contenu/portfolio/:projetId`. Le chef de projet voit la liste et les
fiches, sans aucune action d'écriture.

### 11.3 Ce que le 3C ne prétend **pas** faire

- Aucune projection publique : publier enregistre un statut, le site Next ne
  lit pas encore l'admin. Le cartouche de la liste et l'aperçu du formulaire
  l'écrivent.
- Aucun backend ni stockage réel : le magasin est en mémoire, les images sont
  les actifs de démonstration de la médiathèque.
- Aucun champ SEO ni `metadata` : le guide §10.1 n'en définit pas, le DTO les
  laisse dehors.
- Aucune restauration d'archivage : un projet archivé reste consultable, mais
  ne se modifie plus et ne se publie plus.
- Aucune lecture unitaire `getProjetPortfolio` : l'édition lit la liste et y
  trouve sa ligne ; le service ajoutera la méthode sans changer l'écran.
- Aucun ordre manuel : la liste se trie par dernière modification, puis titre.
- Aucune mutation optimiste : chaque geste attend la réponse du magasin.
- Mobile : smoke 390 × 844, pas de validation zoom 200 % ; Lighthouse non
  exécuté. Axe-core a mesuré 0 violation sur 5 écrans × 2 thèmes.

---

## 12. Lot 4A — Plans du catalogue, livré le 2026-10-30

> Suite verte : **1107 tests (122 fichiers)**, deux exécutions consécutives
> vertes ; `tsc` 0 erreur, `eslint` 0, `vite build` vert. Suite racine :
> 350 tests (74 fichiers). Le lot inclut la **refonte visuelle v2** appliquée
> à tout le back-office et la **restabilisation de la suite** (isolation
> Vitest rétablie). Prochaine étape : lots 4B (Ébénisterie) et 4C
> (Immobilier), puis projection publique.

### 12.1 Commandes de vérification (rejouées à la livraison)

```bash
cd apps/admin
npm test                 # 122 fichiers, 1107 tests verts
npm run typecheck        # 0 erreur
npm run lint             # 0 erreur
npm run build            # tsc + vite build verts

cd ../..
npm test                 # 350 tests verts (74 fichiers)
npm run typecheck        # 0 erreur
```

### 12.2 Ce qui est livré et vérifié (base du lot 4A)

| Fichier                                            | Contenu                                                                                                           | Testé                |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------- |
| `domaine/plan.ts`                                  | Référence technique dérivée puis figée, types de bâtiment fermés, bornes prix/mesures, publication, filtres, tri  | 22 tests             |
| `schemas/plan.ts`                                  | DTO avec invariants de statut, `nbVentes` hors des saisies, saisies création/édition, filtres                     | 15 tests             |
| `fixtures/plans.ts`                                | 8 plans (4 publiés, 2 brouillons, 2 archivés), couvertures et usages cohérents                                    | intégrité            |
| `repositories/plans-en-memoire.ts`                 | Unicité de référence, couverture image prête, fichier complet **document**, usages par ensembles                  | 19 tests             |
| `repositories/__tests__/mock-plans.test.ts`        | Contrat des 6 méthodes et intégrité des fixtures                                                                  | couvert              |
| `domaine/media.ts` (+ `raisonRefusDocument`)       | Miroir de `raisonRefusImage` pour le fichier complet                                                              | partagé              |
| `features/plans/*`                                 | Capacités, filtres URL, valeurs, aperçu, filtres, table, actions, formulaire 2 colonnes, fiche archivée, 3 écrans | ~120 tests           |
| `features/medias/galerie-images.tsx`               | Galerie ordonnée générique (portfolio + plans), description permanente                                            | 3 tests              |
| `features/medias/choix-document.tsx`               | Sélecteur de PDF prêts, poids et titre réels, absence légitime                                                    | écrans               |
| `lib/formatage.ts` (+ `formatFcfa`)                | Prix en FCFA groupé, aligné `tabular-nums`                                                                        | tests dédiés         |
| `app/router.tsx`, `navigation/table-navigation.ts` | Trois routes de plans, entrée `plans` active, fil d'Ariane                                                        | routeur + navigation |

Navigation : entrée `plans.disponible = true`, routes `/admin/catalogue/plans`,
`/admin/catalogue/plans/nouveau` et `/admin/catalogue/plans/:planId`. Le chef
de projet voit la liste et les fiches, sans aucune action d'écriture.

### 12.3 Refonte visuelle v2 — « console blueprint » (portée globale)

- Palette sombre approfondie, 25 paires × 2 thèmes AA mesurées par calcul puis
  relues par le test de contraste.
- Ambiance : grille blueprint + halo d'accent à l'horizon (sombre), grille
  seule (clair) ; élévation thématisée avec pointe d'accent dans le sombre.
- Bouton primaire `bouton-signal` (face dégradée + lueur, dérivée des jetons),
  cartouche `cartouche-signal` (filet dégradé sur surface teintée), sceau de
  marque, avatar de profil, tuiles de compteurs à trait d'accent.
- Entrée de scène 240 ms (`transform`/`opacity`), coupée par
  `prefers-reduced-motion` ; scrollbars thématisées ; lueur de focus.
- Défaut corrigé : « Tableau de bord » actif sur tout le back-office
  (NavLink racine sans `end`).

### 12.4 Ce que le 4A ne prétend **pas** faire

- Aucune projection publique : publier enregistre un statut, le site Next ne
  lit pas encore l'admin. Le cartouche et l'aperçu l'écrivent.
- Aucun backend ni stockage réel : le magasin est en mémoire, le fichier
  complet est le PDF de démonstration de la médiathèque.
- `nbVentes` est une **lecture** : le domaine commerce (Phase 5) l'alimentera ;
  aucune saisie ne l'expose.
- Aucun réordonnancement manuel : la liste se trie par dernière modification,
  puis titre (même règle que le portfolio).
- Aucune lecture unitaire `getPlan` : l'édition lit la liste et y trouve sa
  ligne ; le service ajoutera la méthode sans changer l'écran.
- L'archivage reste doux et sans restauration, comme partout.
- La liste des plans en thème clair et les écrans des lots antérieurs restent à
  recapturer après la v2 ; axe-core est à rejouer sur les écrans refondus.

### 12.5 Lot 4B — Ébénisterie (cahier §21)

Routes : `/catalogue/ebenisterie`, `/catalogue/ebenisterie/nouveau`, `/catalogue/ebenisterie/:produitId`.

| Élément    | Fichiers                                          | Contenu                                                                    |
| ---------- | ------------------------------------------------- | -------------------------------------------------------------------------- |
| Domaine    | `domaine/ebenisterie.ts`                          | Essences fermées, référence, erreurs de saisie, publication, filtres, tri  |
| Schémas    | `schemas/ebenisterie.ts`                          | DTO, saisie création/édition, filtres                                      |
| Dépôt      | `repositories/produits-ebenisterie-en-memoire.ts` | Référence unique, couverture/galerie, usages médias, archivage             |
| Fixtures   | `fixtures/produits-ebenisterie.ts`                | 6 produits, 3 publiés, 2 brouillons, 1 archivé                             |
| Écrans     | `features/ebenisterie/*`                          | Liste, création, édition, formulaire 2 colonnes, actions, filtres, galerie |
| Tests      | `features/ebenisterie/__tests__/*`                | 60 tests (7 fichiers)                                                      |
| Navigation | `navigation/table-navigation.ts`                  | Entrée `ebenisterie` activée, `permission: ebenisterie.read`               |
| Routeur    | `app/router.tsx`                                  | 3 routes montées                                                           |

Navigation : entrée `ebenisterie.disponible = true`, routes
`/admin/catalogue/ebenisterie`, `/admin/catalogue/ebenisterie/nouveau` et
`/admin/catalogue/ebenisterie/:produitId`.

### 12.6 Lot 4C — Immobilier (cahier §22)

Routes : `/catalogue/immobilier`, `/catalogue/immobilier/nouveau`, `/catalogue/immobilier/:bienId`.

| Élément    | Fichiers                                      | Contenu                                                                                          |
| ---------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Domaine    | `domaine/immobilier.ts`                       | Types transaction fermés, référence, erreurs de saisie, publication, filtres, tri                |
| Schémas    | `schemas/immobilier.ts`                       | DTO, saisie création/édition, filtres                                                            |
| Dépôt      | `repositories/biens-immobilier-en-memoire.ts` | Référence unique, couverture/galerie/documents juridiques, usages médias                         |
| Fixtures   | `fixtures/biens-immobilier.ts`                | 6 biens, 2 publiés, 2 brouillons, 2 archivés                                                     |
| Écrans     | `features/immobilier/*`                       | Liste, création, édition, formulaire 2 colonnes, actions, filtres, galerie, documents juridiques |
| Contrats   | `packages/contracts/permissions.ts`           | `immobilier.read/create/update/publish`, libellés                                                |
| Contrats   | `packages/contracts/permissions.ts`           | `immobilier.read` dans CHEF_DE_PROJET                                                            |
| Contrats   | `repositories/admin-repository.ts`            | 6 méthodes : list/create/update/publish/unpublish/archive                                        |
| Navigation | `navigation/table-navigation.ts`              | Entrée `immobilier` activée, `permission: immobilier.read`                                       |
| Routeur    | `app/router.tsx`                              | 3 routes montées                                                                                 |
| Dépôt mock | `repositories/mock-admin-repository.ts`       | `biens` magasin câblé                                                                            |

Tests : 40 tests (3 fichiers : domaine, schemas, repositories).

Navigation : entrée `immobilier.disponible = true`, routes
`/admin/catalogue/immobilier`, `/admin/catalogue/immobilier/nouveau` et
`/admin/catalogue/immobilier/:bienId`. Le chef de projet voit la liste et les
fiches, sans aucune action d'écriture.

Ce que le 4C ne prétend **pas** faire :

- Aucun backend ni stockage réel : le magasin est en mémoire.
- Les documents juridiques ne sont jamais exposés automatiquement parce qu'un
  bien est publié.
- `nbVentes` est une **lecture** : le domaine commerce (Phase 5) l'alimentera.
- Aucune projection publique : publier enregistre un statut, le site Next ne
  lit pas encore l'admin.
- L'archivage reste doux et sans restauration.

---

## 13. Lot 4E — Devis, livré le 2026-11-21

> Suite verte : **1391 tests (150 fichiers)**, `tsc` 0 erreur, `eslint` 0,
> `vite build` vert. Suite racine : **356 tests (75 fichiers)**. Le lot répare
> aussi le module Leads, laissé incohérent par une session antérieure (saisie
> qui exposait statut et score, contrat et écrans désalignés, écran de liste
> corrompu), et remet les fixtures médias en accord avec leurs usages réels.
> Étape suivante à l’époque : **lot 4F — Commandes / Paiements** (cahier
> §26), livré depuis.

### 13.1 Commandes de vérification (rejouées à la livraison)

```bash
cd apps/admin
npm test                 # 150 fichiers, 1391 tests verts
npm run typecheck        # 0 erreur
npm run lint             # 0 erreur
npm run build            # tsc + vite build verts

cd ../..
npm test                 # 356 tests verts (75 fichiers)
npm run typecheck        # 0 erreur
```

### 13.2 Ce qui est livré et vérifié (base du lot 4E)

| Fichier                                     | Contenu                                                                                                                                        | Testé           |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `domaine/devis.ts`                          | Référence, validation, machine à états, refus de modification d'un devis clos, historique borné, filtres, tri                                  | 17 tests        |
| `schemas/devis.ts`                          | DTO avec invariant `ACCEPTE ⇒ montantFinal`, saisies création/édition strictes, filtres                                                        | 9 tests         |
| `fixtures/devis.ts`                         | 6 devis (reçu, qualifié, en cours, accepté, refusé, expiré)                                                                                    | intégrité       |
| `repositories/devis-en-memoire.ts`          | Unicité de référence, transitions RECU→QUALIFIE→EN_COURS→ACCEPTE, refus/expiration, montant final à l'acceptation, historique                  | 11 tests        |
| `repositories/__tests__/mock-devis.test.ts` | Contrat des 9 méthodes, copies, mutations, acceptation                                                                                         | 5 tests         |
| `features/devis/*`                          | Capacités, filtres URL, valeurs de formulaire, barre de filtres, table, actions, formulaire 2 colonnes, fiche close en lecture seule, 3 écrans | 38 tests        |
| `packages/contracts/permissions.ts`         | `devis.read/create/update/publish`, libellés, `devis.read` pour le chef de projet                                                              | contrats racine |
| `repositories/admin-repository.ts`          | 9 méthodes : list/create/update + qualifier/remettreEnRecu/commencer/accepter/refuser/expirer                                                  | contrat         |
| `navigation/table-navigation.ts`            | Entrée `devis` activée, `permission: devis.read`                                                                                               | navigation      |
| `app/router.tsx`                            | Routes `/admin/devis`, `/nouveau`, `/:devisId`                                                                                                 | routeur         |
| `repositories/mock-admin-repository.ts`     | `devis` magasin câblé                                                                                                                          | contrat         |

Navigation : entrée `devis.disponible = true`, routes
`/admin/devis`, `/admin/devis/nouveau` et
`/admin/devis/:devisId`. Le chef de projet voit la liste et les
fiches, sans action de transition ni de création.

### 13.3 Décisions structurantes

- **Statut hors saisie** : un devis naît `RECU` ; qualifier, démarrer,
  accepter, refuser et expirer sont des gestes explicites depuis la liste.
- **Montant final à l'acceptation** : le montant négocié est conservé s'il a
  été saisi ; sinon le montant estimé devient la référence contractuelle.
- **Devis clos en lecture seule** : accepté, refusé et expiré ne se modifient
  plus ; la fiche montre la décision, les montants et l'historique.
- **Historique en trace** : chaque transition ajoute une ligne, bornée aux
  lignes les plus récentes ; l'historique n'est jamais un champ de saisie.
- **Lead associé facultatif** : choisir un lead ne remplit que les coordonnées
  encore vides ; le devis garde ses propres coordonnées, même si la fiche
  client évolue ensuite.
- **PDF facultatif** : le document se choisit parmi les PDF prêts de la
  médiathèque ; son absence reste un état légitime.

### 13.4 Ce que le 4E ne prétend **pas** faire

- Aucun backend ni stockage réel : le magasin est en mémoire.
- Aucune projection publique : le tunnel `/devis` du site reste ouvert sans
  connexion, et l'admin ne le branche pas encore.
- Aucun envoi automatique de PDF ni relance d'expiration : le PDF est attaché,
  l'échéance est saisie, le passage à « expiré » reste un geste explicite.
- Aucune lecture unitaire `getDevis` : l'édition lit la liste et y trouve sa
  ligne ; le service ajoutera la méthode sans changer l'écran.
- Mobile 390 px, zoom 200 %, Axe et Lighthouse : non mesurés sur ce lot.

### 13.5 Réparations de la session

1. `features/leads/ecran-leads.tsx` était syntaxiquement corrompu (deux
   morceaux de fichier recollés). → Réécrit proprement, typecheck rétabli.
2. Le module Leads exposait `statut` et `score` dans la saisie alors que le
   domaine les réserve aux transitions et au calcul. → Saisie stricte, tests
   alignés, formulaire en lecture seule pour l'état commercial.
3. `leads.create`, `depublierLead` et `archiverLead` manquaient au contrat ou
   au magasin. → Ajoutés, avec alias explicites `depublier`/`archiver`.
4. `BadgeStatut` ne connaissait que le cycle éditorial. → Badges dédiés
   `BadgeStatutLead` et `BadgeStatutDevis`, sans mélange de vocabulaires.
5. Les fixtures médias déclaraient des usages qui ne correspondaient plus aux
   compositions réelles (macro iroko, bibliothèque). → Compteurs remis en
   accord avec les références, tests d'intégrité verts.
6. Le test de tri des biens immobiliers dépendait de deux créations dans la
   même milliseconde. → Horloge simulée, test déterministe.

## 14. Lot 4F — Commandes / Paiements, livré le 2026-11-22

> Suite verte : **1505 tests (162 fichiers)**, `tsc` 0 erreur, `eslint` 0,
> `vite build` vert. Suite racine : **356 tests (75 fichiers)**, `tsc` racine
> 0 erreur. Prochaine étape : **lot 4G — Chantiers** (cahier §27).

### 14.1 Commandes de vérification (rejouées à la livraison)

```bash
cd apps/admin
npm test                 # 162 fichiers, 1505 tests verts
npm run typecheck        # 0 erreur
npm run lint             # 0 erreur
npm run build            # tsc + vite build verts

cd ../..
npm test                 # 356 tests verts (75 fichiers)
npm run typecheck        # 0 erreur
```

### 14.2 Ce qui est livré et vérifié (base du lot 4F)

| Fichier                               | Contenu                                                                                                                                                                                           | Testé               |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `domaine/commerce.ts`                 | Énumérations Prisma, machines à états commande/paiement, invariants de montants, refus de remboursement partiel ou après livraison, filtres, tri, audit borné, validation de motif et d’URL HTTPS | 24 tests            |
| `schemas/commerce.ts`                 | DTO `Commande` et `Paiement`, invariants de statut/montant, référence d’article, preuve CinetPay, URL HTTPS, saisie de motif stricte                                                              | 19 tests            |
| `fixtures/commerce.ts`                | 6 commandes couvrant tous les statuts, 7 paiements cohérents, audit de démonstration                                                                                                              | 3 tests d’intégrité |
| `repositories/commerce-en-memoire.ts` | Vérification des fixtures, recalcul du montant payé, transitions, réconciliation, échec, remboursement, audit signé par l’acteur                                                                  | 18 tests            |
| `features/commerce/*`                 | Capacités, filtres URL, hook sans mutation optimiste, listes, détail, preuve, actions motivées, 3 écrans                                                                                          | 42 tests            |
| `components/ui/dialogue-motif.tsx`    | Confirmation avec motif obligatoire, validation et restitution du focus                                                                                                                           | 4 tests             |
| `packages/contracts/permissions.ts`   | `commandes.read/update`, `paiements.read/reconcile/refund` (57 permissions au total)                                                                                                              | contrats racine     |
| `repositories/admin-repository.ts`    | Lecture des deux registres + 6 mutations explicites                                                                                                                                               | contrat             |
| `navigation/table-navigation.ts`      | `Commandes` et `Paiements` livrés et filtrés par permission                                                                                                                                       | navigation          |
| `app/router.tsx`                      | `/admin/commandes`, `/admin/commandes/:commandeId`, `/admin/paiements`                                                                                                                            | routeur             |

### 14.3 Décisions structurantes

- **Aucune création depuis l’admin** : une commande naît du tunnel public, un
  paiement naît d’un retour CinetPay. Le back-office ne fabrique pas d’argent.
- **Le montant payé se recalcule** depuis les paiements en succès ; il n’est
  jamais saisi ni corrigé à la main.
- **Transitions fermées** : `EN_ATTENTE → PAYE → LIVRE`, `ANNULE` seulement
  sans encaissement, `REMBOURSE` uniquement par le paiement. Un paiement suit
  `EN_ATTENTE → SUCCES | ECHEC`, puis `SUCCES → REMBOURSE`.
- **Motif obligatoire et audit** : annulation, réconciliation, échec et
  remboursement exigent un motif de 5 à 300 caractères ; chaque mutation
  inscrit acteur, motif, état avant/après et horodatage dans un journal borné
  aux 100 dernières lignes.
- **Remboursement volontairement limité** : intégral, sur une commande payée
  non livrée, avec un seul paiement encaissé. Le remboursement partiel et le
  remboursement après livraison demandent une règle comptable qui n’existe pas
  encore.
- **Permissions séparées** : lecture des commandes, lecture des paiements,
  gestion des commandes, réconciliation et remboursement sont cinq droits
  distincts. Le chef de projet n’a aucun accès financier.

### 14.4 Ce que le 4F ne prétend **pas** faire

- Aucun webhook CinetPay réel ni stockage persistant : le magasin est en
  mémoire, la Phase 6 branchera le service.
- Aucun remboursement partiel, aucune contestation de paiement, aucune
  écriture comptable : les cas non couverts sont refusés explicitement.
- Aucune création ni édition de commande ou de paiement depuis l’admin.
- Mobile 390 px, zoom 200 %, Axe et Lighthouse : non mesurés sur ce lot.
- Le build conserve l’alerte antérieure « chunk > 500 Ko » du bundle unique de
  l’admin ; elle n’est pas introduite par ce lot.

## 15. Lot 4G — Chantiers, livré le 2026-11-24

> Suite verte : **1589 tests (171 fichiers)**, `tsc` 0 erreur, `eslint` 0,
> `vite build` vert. Suite racine : **356 tests (75 fichiers)**, `tsc` racine
> 0 erreur. 63 permissions au catalogue. Prochaine étape : le reste du cahier
> (utilisateur/HSE avancé, paramètres) ou l'audit non fonctionnel.

### 15.1 Commandes de vérification (rejouées à la livraison)

```bash
cd apps/admin
npm test                 # 171 fichiers, 1589 tests verts
npm run typecheck        # 0 erreur
npm run lint             # 0 erreur
npm run build            # tsc + vite build verts

cd ../..
npm test                 # 356 tests verts (75 fichiers)
npm run typecheck        # 0 erreur
```

### 15.2 Ce qui est livré (base du lot 4G)

| Fichier                                | Contenu                                                                                                                                              | Testé                  |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `domaine/chantiers.ts`                 | Phases, bornes d'avancement, ajustement au changement de phase, refus de saut, machine à états des tâches, journal, dépenses, filtres et tri         | 31 tests               |
| `schemas/chantier.ts`                  | DTO du dossier complet, saisies strictes (tâche, journal, dépense, avancement), URL HTTPS, dates cohérentes                                          | 31 tests (domaine)     |
| `fixtures/chantiers.ts`                | 5 chantiers couvrant toutes les phases, 11 tâches, 7 dépenses, équipes, rapports, appros, HSE, documents                                             | intégrité via le dépôt |
| `repositories/chantiers-en-memoire.ts` | Cohérence des fixtures (orphelins, doublons), phases avec trace automatique, avancement clampé, tâches, journal signé, dépenses                      | 22 tests               |
| `features/chantiers/*`                 | Capacités, filtres URL, liste de supervision, dossier détaillé, fiche et actions de phase, table de tâches, journal, dépenses, sous-dossiers lecture | 27 tests               |
| `packages/contracts/permissions.ts`    | `chantiers.read/update/finance`, `taches.read/create/update` (63 permissions)                                                                        | contrats racine        |
| `repositories/admin-repository.ts`     | 10 méthodes chantiers, magasin branché dans `MockAdminRepository`                                                                                    | contrat                |
| `navigation/table-navigation.ts`       | Entrée `Chantiers` activée, permission `chantiers.read`                                                                                              | navigation             |
| `app/router.tsx`                       | `/admin/chantiers` et `/admin/chantiers/:chantierId`                                                                                                 | routeur (2 tests)      |

### 15.3 Décisions structurantes

- **Aucune création de chantier depuis l'admin** : un chantier naît d'un projet
  accepté, pas d'un formulaire administratif.
- **La phase avance d'un cran** : pas de saut, `LIVRAISON` est terminale.
  Changer de phase clampe l'avancement dans les bornes de la nouvelle phase
  (ETUDE 0-10 … FINITIONS 85-100, LIVRAISON 100) et écrit une entrée de
  journal signée par l'acteur de la session. Passer en `LIVRAISON` fixe la date
  de fin réelle côté service, jamais antidatée par l'opérateur.
- **Le statut d'une tâche se gagne** : `A_FAIRE → EN_COURS → TERMINEE`,
  `EN_ATTENTE` suspend, `TERMINEE` et `ANNULEE` sont terminales et lisent
  seules. Le formulaire ne porte jamais le statut ni l'ordre.
- **Le journal est append-only** : une entrée publiée ne se modifie pas. Les
  phases, l'avancement et les écritures manuelles laissent chacune leur trace.
- **La finance est un droit séparé** : `chantiers.finance` porte les dépenses.
  Le chef de projet conduit les tâches et le journal sans jamais recevoir les
  montants ; le total se recalcule depuis les lignes, jamais saisi.
- **Dépense en création seule** : montant entier positif en FCFA, catégorie
  fermée, justificatif HTTPS facultatif. Pas de modification ni de suppression :
  une erreur comptable se corrige par une écriture explicite en Phase 6.
- **Sous-dossiers en lecture** : équipes, rapports journaliers,
  approvisionnements, incidents HSE et documents sont affichés sans mutation.

### 15.4 Ce que le 4G ne prétend **pas** faire

- Aucun rattachement d'un chantier à un projet accepté (la chaîne projet →
  chantier arrive avec la Phase 6) ; les fixtures représentent le dossier.
- Aucune mutation des équipes, rapports, approvisionnements, HSE et documents.
- Aucune photo d'avancement, aucun planning Gantt, aucune notification :
  le cahier les cite, ce lot livre la supervision et l'opérationnel de base.
- Mobile 390 px, zoom 200 %, Axe et Lighthouse : non mesurés sur ce lot.
- L'alerte « chunk > 500 Ko » du build reste antérieure au lot.

## 16. Lot 4H — Utilisateurs, rôles et permissions, livré le 2026-11-24

Le module Utilisateurs (cahier §28) rend l'annuaire consultable et les
comptes administrables : `/systeme/utilisateurs` liste les comptes par
autorité décroissante ; `/systeme/utilisateurs/:utilisateurId` réunit
l'identité, le rôle et l'état de l'accès. La règle du §28.2 structure tout le
lot : l'interface rend le geste lisible, le dépôt revérifie la permission
**et** la hiérarchie avant d'écrire.

### 16.1 Commandes de vérification (rejouées à la livraison)

```bash
cd apps/admin
npm test                 # 178 fichiers, 1660 tests verts
npm run typecheck        # 0 erreur
npm run lint             # 0 erreur, 0 avertissement
npm run build            # tsc + vite build verts

cd ../..
npx vitest run           # 356 tests verts (75 fichiers)
npm run typecheck        # 0 erreur
```

### 16.2 Ce qui est livré (base du lot 4H)

| Fichier                                   | Contenu                                                                                                                                                      | Testé                  |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- |
| `domaine/utilisateurs.ts`                 | Statuts, rôles attribuables, portée par cible, transitions de révocation/réactivation, filtres, tri, mesures                                                 | 10 tests               |
| `schemas/utilisateurs.ts`                 | DTO strict, cohérence statut / `supprimeLe` / `emailVerifieLe`, saisies d'identité et de rôle                                                                | 6 tests                |
| `fixtures/utilisateurs.ts`                | 8 comptes : deux administrateurs, deux chefs de projet, trois clients (actif, invité, révoqué)                                                               | intégrité via le dépôt |
| `repositories/utilisateurs-en-memoire.ts` | Permission + hiérarchie revérifiées, unicité des fixtures, alignement du rôle de l'acteur, refus `FORBIDDEN` / `VALIDATION_ERROR` / `NOT_FOUND` / `CONFLICT` | 19 tests               |
| `features/utilisateurs/*`                 | Capacités par cible, filtres URL, badges, tableau, fiche, formulaire d'identité, panneaux rôle et accès, annonces                                            | 34 tests               |
| `repositories/admin-repository.ts`        | 5 méthodes utilisateurs, magasin branché dans `MockAdminRepository`                                                                                          | contrat                |
| `navigation/table-navigation.ts`          | Entrée `Utilisateurs` activée (`users.read`)                                                                                                                 | navigation             |
| `app/router.tsx`                          | `/admin/systeme/utilisateurs` et `/admin/systeme/utilisateurs/:utilisateurId`                                                                                | routeur (2 tests)      |

### 16.3 Décisions structurantes

- **L'autorité est une hiérarchie, pas un booléen** : un acteur ne gère que
  des comptes de rang strictement inférieur. Un `ADMIN` administre les chefs
  de projet et les clients, jamais un pair ; un `SUPER_ADMIN` ne touche pas
  non plus un autre `SUPER_ADMIN`.
- **Le masquage est ergonomique, jamais protecteur** : `users.manageRoles` est
  nécessaire mais pas suffisant. Le magasin rejoue la permission, la portée
  et l'état du compte à chaque écriture, comme le fera l'API.
- **`SUPER_ADMIN` est un rôle d'amorçage** : il n'est jamais proposé dans le
  sélecteur et ne peut pas être attribué depuis le back-office. Un compte de
  ce rang se crée par le processus d'exploitation, pas par un formulaire.
- **Nul ne s'élève soi-même** : changer son propre rôle ou révoquer son propre
  accès est refusé. L'édition de sa propre identité reste permise.
- **L'adresse électronique est figée** : elle identifie la connexion. Le
  back-office modifie prénom, nom, téléphone et pays, jamais l'adresse.
- **Le statut se projette depuis les dates** : `REVOQUE` équivaut à
  `supprimeLe` non nul ; `ACTIF` exige une adresse vérifiée ; `INVITE` une
  adresse non vérifiée. La réactivation restaure `ACTIF` ou `INVITE` selon
  `emailVerifieLe`, sans jamais inventer une vérification.
- **La révocation est douce** : la ligne reste en base, la fiche et
  l'historique restent consultables, l'accès peut être rétabli.
- **La fiche lit l'annuaire** : le module n'ajoute pas une seconde route de
  lecture qui pourrait diverger ; le détail sélectionne la ligne de la liste,
  puis remplace la ligne écrite par la réponse du service.

### 16.4 Ce que le 4H ne prétend **pas** faire

- Aucune création de compte ni invitation depuis le back-office :
  l'inscription et la vérification d'adresse restent les seuls chemins.
- Aucun renvoi de courriel, aucune double authentification, aucune gestion de
  mot de passe : ces gestes dépendent du service de courriel et de la Phase 6.
- Aucun journal d'audit lisible : les mutations sont horodatées dans
  `misAJourLe`, mais l'écran `audit.read` reste à livrer.
- Aucun écran de paramètres (§30) ni tableau de bord d'activité.
- Mobile 390 px, zoom 200 %, Axe et Lighthouse : non mesurés sur ce lot.
- L'alerte « chunk > 500 Ko » du build reste antérieure au lot.

## 17. Lot 4I — Paramètres et Activité, livré le 2026-11-28

Les deux derniers modules du groupe Système sont ouverts : les paramètres
de la plateforme (cahier §30) et le journal d'activité (cahier §37). Le
groupe Système n'a plus d'entrée inerte ; les sept modules du cahier §46
sont désormais des écrans réels.

### 17.1 Commandes de vérification (rejouées à la livraison)

```bash
cd apps/admin
npm test                 # 189 fichiers, 1729 tests verts
npm run typecheck        # 0 erreur
npm run lint             # 0 erreur, 0 avertissement
npm run build            # tsc + vite build verts

cd ../..
npx vitest run           # 356 tests verts (75 fichiers)
npm run typecheck        # 0 erreur
```

### 17.2 Ce qui est livré (base du lot 4I)

| Fichier                                    | Contenu                                                                                     | Testé                  |
| ------------------------------------------ | ------------------------------------------------------------------------------------------- | ---------------------- |
| `domaine/parametres.ts`                    | Bornes, cohérence de la maintenance, comparaison et différences de réglages                 | 5 tests                |
| `schemas/parametres.ts`                    | Objet strict en trois groupes, téléphone normalisé, message conditionnel, e-mail de copie   | 6 tests                |
| `fixtures/parametres.ts`                   | Identité Structura, Douala, 24 h de réponse, 1 h d'alerte, maintenance inactive             | intégrité via le dépôt |
| `repositories/parametres-en-memoire.ts`    | `settings.read` / `settings.update`, validation, no-op si identique, audit `SETTING_CHANGE` | 8 tests                |
| `features/parametres/*`                    | Brouillon, capacités, formulaire en trois panneaux, barre d'action collante, états          | 11 tests               |
| `domaine/activite.ts`                      | Actions, entités, périodes, recherche, tri, mesures, actions sensibles                      | 7 tests                |
| `schemas/activite.ts`                      | Événement strict, JSON avant/après, filtres nés de l'adresse                                | 6 tests                |
| `fixtures/activite.ts`                     | 12 écritures représentatives du 21 au 28 novembre 2026                                      | intégrité via le dépôt |
| `repositories/journal-audit-en-memoire.ts` | `audit.read`, ajout seul, tri décroissant, copie, refus des doublons                        | 7 tests                |
| `repositories/utilisateurs-en-memoire.ts`  | Callback d'audit branché après mutation réussie                                             | 5 tests                |
| `features/activite/*`                      | Filtres URL, barre de recherche, groupement par jour, trace dépliable, écran                | 12 tests               |
| `navigation/table-navigation.ts`           | Entrées `Activité` (`audit.read`) et `Paramètres` (`settings.read`) activées                | navigation             |
| `app/router.tsx`                           | `/admin/systeme/activite` et `/admin/systeme/parametres`                                    | routeur (2 tests)      |

### 17.3 Décisions structurantes

- **Un objet de paramètres, pas un magasin de clés** : le schéma ferme les
  trois groupes. Un champ inconnu est refusé, jamais ignoré.
- **La maintenance exige un message** : cocher le mode sans dire pourquoi
  laisserait le site public muet. Le message est borné à 280 caractères et
  écarté de la charge utile dès que la maintenance est décochée.
- **Une écriture atomique** : le formulaire envoie l'objet complet, le dépôt
  revalide, et une valeur identique ne produit ni écriture ni audit.
- **Aucun secret dans les paramètres** : les clés CinetPay, Resend ou
  WhatsApp restent dans l'environnement du serveur. L'écran le dit
  explicitement plutôt que de laisser un champ libre tenter l'opérateur.
- **Le journal est append-only** : aucune méthode de modification ou de
  suppression, aucune action d'export ou de purge dans l'interface.
- **L'auteur vient de la session** : les utilisateurs et les paramètres
  écrivent leur trace par callback ; le formulaire ne choisit jamais qui a
  agi. Les écritures des utilisateurs sont couvertes par des tests dédiés.
- **La période est calculée à l'affichage** : le domaine reçoit `maintenant`
  en paramètre, ce qui rend les tests déterministes et le journal lisible
  sans requête serveur supplémentaire.
- **Le détail technique est disponible, pas dominant** : le résumé et
  l'acteur restent la lecture première ; l'avant/après, l'identifiant et
  l'adresse IP sont dans un bloc dépliable.

### 17.4 Ce que le 4I ne prétend **pas** faire

- Aucun test de connectivité vers CinetPay, Resend ou WhatsApp Business :
  les paramètres décrivent la plateforme, ils n'appellent aucun prestataire.
- Aucune pagination serveur ni export du journal : le mock rend tout, le
  service et l'archivage viendront avec la Phase 6.
- Aucun barème du simulateur ni taux de conversion dans les paramètres :
  ces valeurs restent dans les modules qui les calculent.
- Aucun historique de version des paramètres : le journal d'audit conserve
  les différences, pas un instantané restaurable.
- Mobile 390 px, zoom 200 %, Axe et Lighthouse : non mesurés sur ce lot.
- L'alerte « chunk > 500 Ko » du build reste antérieure au lot.

---

## 18. Refonte visuelle v4 — « atelier »

La v3 (« console aurora ») avait été dessinée avant la charte graphique :
aurore cyan, halo qui suivait le pointeur, sceau rotatif, cartes de marketing
très arrondies. Elle sentait le gabarit. La v4 part d'un seul postulat :
**l'écran de travail d'un fabricant de plans et d'un chef de chantier est une
planche cotée, pas un vaisseau spatial.**

### 18.1 Ce qui a été retiré, et pourquoi

| Retiré                                                 | Raison                                                                               |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Scène d'aurore (`#ambiance`, nappes floues animées)    | aucune information, coût de recomposition permanent                                  |
| Halo de projecteur suivant la souris                   | effet de démo ; sur un écran dense, il déplace l'attention du chiffre vers la souris |
| Bagues rotatives, sceau tournant, pulsations           | mouvement infini = mouvement qui ne dit rien                                         |
| `balayage-hud`, dégradés d'accent, lueurs `box-shadow` | signature « IA » ; le relief d'une carte se lit au filet                             |
| `@property --angle-sceau`                              | plus aucun consommateur                                                              |
| Rayons 10/12/18 px, goutte-à-goutte de `rounded-*`     | angles nets : 4 px maximum, partout                                                  |
| Inter + JetBrains Mono                                 | remplacés par les polices du kit de marque                                           |

### 18.2 Les trois règles de la v4

1. **Une seule couleur active** : la latérite de la marque
   (`--couleur-accent` pour le signal et le focus, `--couleur-accent-fond`
   pour la matière). Le reste de la page est une rampe bleu-nuit neutre, en
   deux thèmes. Le cyan et le violet par défaut sont éliminés.
2. **Le relief se lit au filet, pas à l'ombre.** Aucune ombre sur une carte
   posée sur la page. Seule la couche _au-dessus_ du travail (boîte de
   dialogue, palette, tiroir) a droit à `--elevation-couche` : sans elle, on
   ne sait plus sur quel plan on tape.
3. **Trois durées, aucune boucle** : 110 / 160 / 180 ms, et `prefers-reduced-
motion` coupe l'entrée de scène. Un mouvement qui se répète éternellement
   n'a jamais rien signalé.

### 18.3 Typographie et trame

- **Inter Variable** (UI, 13 px de base), **Space Grotesk** (titres et
  chiffres), **IBM Plex Mono** (identifiants, mesures, micro-labels). Les TTF
  du kit sont auto-hébergés sous `src/styles/fonts/`, la signature de la
  marque sous `src/assets/marque/`.
- Échelle bornée et nommée : `--text-xs` 13 px au plus bas, `--text-mesure`
  28 px au plus haut d'un écran de travail. Un nom employé sans jeton
  correspondant ne produit aucune règle — le garde-fou « aucune taille de
  texte hors de l'échelle » l'interdit désormais.
- `font-variant-numeric: tabular-nums` sur tout le document : une colonne de
  montants doit rester comparable ligne à ligne.
- La trame « planche cotée » est un filet fixe de 64 px porté par un élément
  dédié (`.trame-atelier`, monté par `Ambiance`) à 26 % de la couleur de
  ligne : la signature de la marque, sans jamais concurrencer les données.

### 18.4 Contraste

`styles/__tests__/contraste.test.ts` lit les valeurs **réelles** de
`admin.css` pour les deux thèmes et vérifie ~35 paires (texte sur page, texte
sur surface, encre secondaire sur surface-2, micro-label, accent sur fond de
marque, etc.) : 4.5:1 pour le texte, 3:1 pour les repères graphiques. Aucun
jeton ne peut donc être changé sans que la palette reste lisible.

---

## 19. Tableau de bord — refonte des composants

L'identité n'a pas bougé ; la composition, si. L'écran répond maintenant dans
un ordre unique : **combien sommes-nous en retard → que fais-je en premier →
qu'a fait l'équipe**.

- **Rail de mesures** (bande 01). Quatre chiffres sur une seule planche
  séparée par des filets, au lieu de quatre cartes flottantes : le conteneur
  est peint en `bg-ligne`, les cellules en `bg-surface`, l'écart d'un pixel
  fait le trait à toutes les largeurs. Chaque cellule **est le lien** vers la
  file qu'elle compte (`/admin/leads`, `/admin/devis`, `/admin/commandes`,
  `/admin/contenus`) — un compteur qu'on ne peut pas ouvrir est un chiffre
  décoratif.
- **File de travail** (02), deux tiers de la largeur, marquée par le liseré
  latérite : c'est la seule bande où l'on agit depuis l'accueil. Chaque ligne
  est cliquable sur toute sa surface et mène au module de l'action.
- **Alertes système** (03), un tiers : un risque signalé, aucun geste exigé.
- **Publications récentes** (04) et **Sections modifiées** (05) côte à côte,
  puis **Activité administrative** (06) pleine largeur, avec sortie nommée
  vers le journal complet.
- **Le repère remplace la boîte.** Priorité, statut et niveau d'alerte
  s'écrivent toujours (la couleur confirme, elle n'explique pas) mais ne
  portent plus de caisse : un carré de 6 px devant un libellé mono en
  capitales. Quatre-vingts rectangles teintés par écran ne hiérarchisaient
  plus rien.
- **En-tête** : sous-titre utile (« ce qui attend votre décision, et ce que
  l'équipe a déjà traité ») et bouton **Actualiser**, qui rejoue la lecture
  sur le même dépôt sans recharger la page.
- **Vide annoncé, jamais nu** : un bandeau vide reste à gauche, dans la
  colonne de lecture, et ne réclame pas l'attention d'un message centré.

### 19.1 Conséquences architecturales

- `navigation/routes-modules.ts` dérive `ROUTE_PAR_MODULE` de la table de
  navigation : un écran renommé emporte ses liens au lieu d'en laisser mourir
  en silence. Le test d'exhaustivité couvre les dix-sept modules.
- `Panneau` accepte un `indice` de section (« 02 ») : l'ordre de lecture se
  voit, sans ligne de texte supplémentaire par panneau.
- Un lien de module n'est jamais recopié en dur dans un composant.

---

## 20. Tableaux de bord chiffrés et mobile natif

### 20.1 Ce que le tableau de bord calcule, et ce qu'il décore

Aucun chiffre de graphique n'est saisi à la main. `domaine/tableau-de-bord.ts`
projette :

| Série                       | Source                             | Règle                                                                                                      |
| --------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `serieActivite` (12 points) | journal d'audit                    | actions `PUBLISH` seulement, par semaine calée sur le lundi ; les semaines vides restent dans la série     |
| `pipeline` (4 étapes)       | leads, devis, commandes, chantiers | compte de lignes, dans l'ordre de transformation                                                           |
| `chantiersParPhase`         | chantiers                          | phase courante de chaque chantier, dans l'ordre de construction ; une phase vide n'est pas une information |
| `compteurs` du rail         | mêmes lignes que les listes        | `NOUVEAU`, `RECU/QUALIFIE/EN_COURS`, `EN_ATTENTE`, `BROUILLON`                                             |

La fenêtre de douze semaines se termine à la **dernière publication** du journal
et non à l'horloge du poste : une démonstration dont les dates sont figées
afficherait une planche vide, et une planche vide se lit comme une panne. L'axe
date lui-même les semaines affichées ; rien n'est affirmé qui ne soit mesuré.
En Phase 6, le serveur calculera la fenêtre et l'écran ne verra rien.

Le fixture de journal a donc été enrichi de quatorze publications réparties sur
les douze semaines qui le clôturent — un rythme de démonstration plausible, pas
un pic inventé pour faire joli.

### 20.2 Trois visuels, zéro dépendance

`features/dashboard/graphiques.tsx` dessine en divs et en pourcentages :

- **histogramme** du rythme éditorial (la semaine courante en latérite pleine,
  les précédentes en matière) ;
- **barre d'entonnoir** du pipeline, sur **une seule teinte** déclinée en six
  paliers (`.rampe-1 … .rampe-6`) — quatre couleurs différentes ne raconteraient
  pas une profondeur, elles décoreraient ;
- **barres horizontales** de charge par phase.

Règle commune : la valeur est **écrite** à côté du trait (une longueur se
compare, un nombre se retient), le vide est **nommé**, et chaque semaine garde
son nom et son nombre dans son `aria-label` — les dates ne tiennent pas douze
sous les barres à 46 px de large, elles ne sont pas perdues pour autant.

### 20.3 Mobile : une UX propre, pas un desktop plié

Décision A37 — le back-office sera compilé pour mobile (Tauri). Il y est
donc **pensé pour le pouce** :

- **barre d'onglets fixe** (`BarreOnglets`) : les quatre écrans les plus
  fréquents (Tableau de bord, Leads, Devis, Chantiers) sous le pouce en
  permanence, plus **Plus** qui ouvre le tiroir de navigation complet. Les
  onglets que le rôle ne peut pas ouvrir **disparaissent** au lieu de se griser.
- **bandeau d'application** dans la `Topbar` : titre de l'écran à gauche,
  recherche en icône (la puce `⌘K` est réservée au clavier), bascule de thème,
  cibles de 44 px. Le titre est `aria-hidden` — l'écran porte déjà son `h1`.
- **fil d'Ariane masqué** sur téléphone : il redit ce que la barre d'onglets
  et le titre affichent déjà.
- **respiration basse** de 96 px dans `main` : l'onglet ne recouvre jamais la
  dernière ligne d'une liste ; `env(safe-area-inset-bottom)` est réservé.
- **liste en cartes** pour les chantiers (`CartesChantiers`) : référence, phase,
  titre, localisation · client, barre d'avancement, budget et fin prévue — la
  carte entière est la cible, un appui ouvre le dossier. Le tableau reste la
  forme de comparaison sur desktop ; les deux sont rendus, jamais l'un traduisant
  l'autre à la sauvette.

**Rollout assumé** : le patron « carte sur téléphone / tableau sur desktop » est
encore à appliquer aux listes leads, devis, commandes, paiements, plans,
produits, biens, contenus, utilisateurs. Le shell, lui, est déjà mobile natif
pour toutes les écrans.

### 20.4 Où l'on est (correction de navigation)

`navigation/correspondance.ts` répond une fois à « où suis-je ? », par
**spécificité** (segment littéral = 2 points, segment paramétré = 1 point,
débordement pénalisé), et non par antériorité de préfixe. `NAVIGATION` déclare
les routes imbriquées d'une entrée (`sousRoutes`).

Conséquence du défaut corrigé : `/structure/sections/:id/categories` éclairait
**Sections** alors que l'opérateur était dans **Catégories**. La sidebar, le fil
d'Ariane et la barre d'onglets mobile lisent maintenant le même solveur.

### 20.5 Compte de démonstration

L'administrateur de la maquette est **Samuel Talla** (`samuel.talla@structura.cm`),
qui remplace Aïssa Mballa dans les fixtures de session, d'annuaire, d'activité,
de commerce et de chantiers.

### 20.6 Le compte courant, et ses droits lisibles

**Samuel Talla est l'unique `SUPER_ADMIN`** de l'annuaire de démonstration et
c'est lui qui ouvre la console : `main.tsx` instancie `new MockAdminRepository()`
sans rôle imposé, et le dépôt livre son compte nominal. Nadine Fotso, qui tenait
le rôle, est redescendue `ADMIN`.

Le cartouche de session, en pied de colonne (et dans le tiroir « Plus » sur
téléphone), répond maintenant aux deux questions que personne n'ose poser : _qui
suis-je ici_ et _qu'est-ce que j'ai le droit de faire_. Déplié, il énumère les
droits **en familles et avec les mots du contrat** — 63 droits sur 7 familles pour
le sommet — et non en clés `leads.update` à traduire.

`domaine/droits.ts` porte la correspondance racine de permission → famille, dans
l'ordre du travail : Pilotage, Contenu, Catalogue, Avant-vente, Ventes, Chantiers,
Administration. Trois règles, toutes testées :

- une permission **inconnue du contrat est écartée** — la session viendra d'un
  transport HTTP, et une clé forgée ne doit s'afficher ni comme un droit ni comme
  une promesse ;
- une famille sans droit **disparaît** plutôt que de s'afficher vide ;
- toute permission nouvelle doit être rattachée à une famille, sinon le test des
  orphelines échoue : un droit non rattaché existerait sans jamais être lisible.

En contrepartie, la règle de refus de changement de rôle a quitté l'écran pour le
domaine (`raisonRoleNonModifiable`, `GESTION_ROLES_INTERDITE`) : la phrase et la
préséance vivaient en double dans deux fichiers, et c'est la copie collée à
l'écran qui gagnait. Comme le sommet est devenu unique, la paire de comptes au
même rang,
nécessaire aux tests de hiérarchie est forgée hors annuaire (`PAIR_SUPER_ADMIN`) :
l'invariant reste testé sans que la donnée le contredise.
