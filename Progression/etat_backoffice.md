# Back-office — État à date

> Dernière mise à jour : 2026-10-13 — lot **Phase 0 + Phase 1** (fondations,
> shell, tableau de bord) terminé et vérifié.

## 1. Ce que contient le lot

| Couche            | Emplacement                                       | Contenu                                             |
| ----------------- | ------------------------------------------------- | --------------------------------------------------- |
| Contrats partagés | `packages/contracts/`                             | 4 rôles, 32 permissions, matrice par rôle, libellés |
| Application       | `apps/admin/`                                     | App React 19 + Vite 8 + Tailwind 4, autonome        |
| Données           | `apps/admin/src/{schemas,repositories,fixtures}/` | Validation Zod à la frontière, dépôt mock           |
| Règles            | `apps/admin/src/{permissions,navigation}/`        | Filtrage par permission, table de navigation §46    |
| États             | `apps/admin/src/hooks/`                           | Machine d'états unique + thème                      |
| Interface         | `apps/admin/src/components/{ui,etat,shell}/`      | Primitives, états non-happy, ossature               |
| Écran             | `apps/admin/src/features/dashboard/`              | Vue globale orientée action                         |
| Garde-fous        | `apps/admin/src/__tests__/interdits.test.ts`      | 9 règles statiques                                  |

## 2. Commandes

```bash
npm run dev:admin        # http://localhost:5173/admin
npm run test:admin       # 173 tests
npm run typecheck:admin
npm run lint:admin
npm run build:admin      # tsc + bundle de production
```

## 3. Vérifications réellement passées

| Vérification                 | Résultat                                                                                                                                                                                                                                                                        |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:admin`         | **173 tests / 29 fichiers** verts                                                                                                                                                                                                                                               |
| `npm run typecheck:admin`    | 0 erreur                                                                                                                                                                                                                                                                        |
| `npm run lint:admin`         | 0 erreur, 0 avertissement                                                                                                                                                                                                                                                       |
| `npm run build:admin`        | 21 kB CSS (5,3 kB gzip), 452 kB JS (141 kB gzip), polices latines seules                                                                                                                                                                                                        |
| `npm test` (suite racine)    | **349 tests** verts                                                                                                                                                                                                                                                             |
| `npm run typecheck` (racine) | 0 erreur                                                                                                                                                                                                                                                                        |
| `npm run lint` (racine)      | 0 erreur, 6 avertissements `no-console` pré-existants (`scripts/`)                                                                                                                                                                                                              |
| `next build` (site public)   | **28 pages générées**, compilation réussie. Une 1re tentative avait échoué sur un délai de récupération Google Fonts ; la 2e a réussi — incidence réseau transitoire. Un avertissement CSS pré-existant subsiste (`.text-[var(--color-*)]`, classe utilitaire jamais utilisée). |
| Contraste AA clair + sombre  | vérifié par test sur les valeurs lues dans `admin.css`                                                                                                                                                                                                                          |
| `npm audit` (apps/admin)     | 0 vulnérabilité                                                                                                                                                                                                                                                                 |

## 4. Vérifications **non** passées

| Vérification                                    | État        | Pourquoi                                                                                           |
| ----------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------- |
| Revue visuelle desktop 1440 px et mobile 390 px | **Skipped** | Aucun navigateur connecté à la session : aucune capture n'a été produite, aucune ne sera inventée. |
| Tests end-to-end navigateur                     | **Skipped** | Hors périmètre du lot (décision A9).                                                               |
| Axe / Lighthouse                                | **Skipped** | Aucun outil exécuté : aucune note ne doit être revendiquée.                                        |

## 5. Checklist manuelle de revue visuelle

À exécuter dès qu'un navigateur est disponible, dans cet ordre :

1. **1440 × 900, thème clair** — densité, hiérarchie, alignement des chiffres (`tabular-nums`), filets visibles.
2. **1440 × 900, thème sombre** — aucun halo, aucun texte invisible, la bascule ne « scintille » pas.
3. **390 × 844** — tiroir de navigation, cibles tactiles ≥ 44 px, aucun débordement horizontal.
4. **Clavier seul** — lien d'évitement, `⌘K`, `Échap` (tiroir et palette), focus restitué, ordre de tabulation = ordre visuel.
5. **Zoom 200 %** — aucun texte coupé, aucune barre horizontale.
6. **Navigation au rôle** — profil `CHEF_DE_PROJET` : ni Paramètres ni Utilisateurs ; modules « Bientôt » sans lien.

## 6. État des modules

| Module                                                 | Écran    | Navigation           |
| ------------------------------------------------------ | -------- | -------------------- |
| Tableau de bord                                        | livré    | actif                |
| Sections, Catégories, Contenus, Médiathèque, Portfolio | Phase 2+ | « Bientôt », visible |
| Plans, Ébénisterie, Immobilier                         | Phase 3+ | « Bientôt », visible |
| Leads, Devis, Commandes                                | Phase 4+ | « Bientôt », visible |
| Chantiers                                              | Phase 5+ | « Bientôt », visible |
| Utilisateurs, Activité, Paramètres                     | Phase 6+ | « Bientôt », visible |

Une route saisie pour un module non livré affiche « Écran en préparation » avec
un retour au tableau de bord — jamais un écran vide.
