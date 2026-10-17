# Back-office — État à date

> Dernière mise à jour : 2026-10-17 — lot **Phase 0 + Phase 1** livré, puis
> **Phase 2 lot 2A** (sections : lecture, publication, activation,
> réordonnancement) livré et vérifié.

## 1. Ce que contient le lot

| Couche            | Emplacement                                       | Contenu                                             |
| ----------------- | ------------------------------------------------- | --------------------------------------------------- |
| Contrats partagés | `packages/contracts/`                             | 4 rôles, 32 permissions, matrice par rôle, libellés |
| Application       | `apps/admin/`                                     | App React 19 + Vite 8 + Tailwind 4, autonome        |
| Données           | `apps/admin/src/{schemas,repositories,fixtures}/` | Validation Zod à la frontière, dépôt mock, magasins |
| Domaine           | `apps/admin/src/domaine/`                         | Règles métier pures, partagées écran / dépôt        |
| Règles            | `apps/admin/src/{permissions,navigation}/`        | Filtrage par permission, table de navigation §46    |
| États             | `apps/admin/src/hooks/`                           | Machine d'états unique + thème                      |
| Interface         | `apps/admin/src/components/{ui,etat,shell}/`      | Primitives, états non-happy, ossature               |
| Écrans            | `apps/admin/src/features/`                        | Tableau de bord, sections                           |
| Garde-fous        | `apps/admin/src/__tests__/interdits.test.ts`      | 11 règles statiques                                 |

## 2. Commandes

```bash
npm run dev:admin        # http://localhost:5173/admin
npm run test:admin       # 244 tests
npm run typecheck:admin
npm run lint:admin
npm run build:admin      # tsc + bundle de production
```

## 3. Vérifications réellement passées

| Vérification                 | Résultat                                                                      |
| ---------------------------- | ----------------------------------------------------------------------------- |
| `npm run test:admin`         | **244 tests / 35 fichiers** verts                                             |
| `npm run typecheck:admin`    | 0 erreur                                                                      |
| `npm run lint:admin`         | 0 erreur, 0 avertissement                                                     |
| `npm test` (suite racine)    | **349 tests** verts, inchangés par le lot 2A                                  |
| `npm run typecheck` (racine) | 0 erreur                                                                      |
| Contraste AA clair + sombre  | vérifié par test sur les valeurs lues dans `admin.css` (22 paires par thème)  |
| Jetons de thème              | chaque utilitaire de couleur et d'ombre employé correspond à un jeton déclaré |
| `next build` (site public)   | 28 pages générées (mesure du lot précédent, site non touché depuis)           |

## 4. Vérifications **non** passées

| Vérification                                    | État        | Pourquoi                                                                                           |
| ----------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------- |
| Revue visuelle desktop 1440 px et mobile 390 px | **Skipped** | Aucun navigateur connecté à la session : aucune capture n'a été produite, aucune ne sera inventée. |
| Tests end-to-end navigateur                     | **Skipped** | Hors périmètre du lot (décision A9).                                                               |
| Axe / Lighthouse                                | **Skipped** | Aucun outil exécuté : aucune note ne doit être revendiquée.                                        |
| `npm run build:admin` sur le lot 2A             | **Skipped** | Non relancé après le lot : la mesure publiée reste celle du lot précédent.                         |

## 5. Checklist manuelle de revue visuelle

À exécuter dès qu'un navigateur est disponible, dans cet ordre :

1. **1440 × 900, thème clair** — densité, hiérarchie, alignement des chiffres (`tabular-nums`), filets visibles.
2. **1440 × 900, thème sombre** — aucun halo, aucun texte invisible, la bascule ne « scintille » pas.
3. **Sections, 1440 px** — huit colonnes lisibles, actions alignées à droite, aucune colonne tronquée ; le voile des confirmations assombrit bien la page.
4. **390 × 844** — tiroir de navigation, cibles tactiles ≥ 44 px, défilement horizontal du tableau plutôt qu'écrasement des colonnes.
5. **Clavier seul** — lien d'évitement, `⌘K`, `Échap` (tiroir, palette, confirmations), focus restitué, ordre de tabulation = ordre visuel.
6. **Zoom 200 %** — aucun texte coupé, aucune barre horizontale.
7. **Navigation au rôle** — profil `CHEF_DE_PROJET` : ni Paramètres ni Utilisateurs ; sur les sections, aucune colonne « Actions » ; modules « Bientôt » sans lien.

## 6. État des modules

| Module                                       | Écran            | Navigation           |
| -------------------------------------------- | ---------------- | -------------------- |
| Tableau de bord                              | livré            | actif                |
| Sections                                     | livré (lot 2A)   | actif                |
| Catégories, Contenus, Médiathèque, Portfolio | Phase 2B-2C et 3 | « Bientôt », visible |
| Plans, Ébénisterie, Immobilier               | Phase 4          | « Bientôt », visible |
| Leads, Devis, Commandes                      | Phase 5          | « Bientôt », visible |
| Chantiers                                    | Phase 5          | « Bientôt », visible |
| Utilisateurs, Activité, Paramètres           | Phase 6          | « Bientôt », visible |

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
- le site public ne lit aucune donnée de l'admin ;
- la création et l'édition d'une section (actions « Modifier » et
  « Prévisualiser » du §15.1) ne sont pas ouvertes.
