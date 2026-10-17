# Back-office — État à date

> Dernière mise à jour : 2026-10-17 — **Phase 0 + Phase 1** et **lots 2A + 2B**
> livrés et vérifiés (création et édition des sections, design premium épuré).
> **Lot 2C à venir** : arbre des catégories — voir §8.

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
| `npm run test:admin`         | **317 verts** (40 fichiers) — lot 2B livré, voir `evolution` tranche 14       |
| `npm run typecheck:admin`    | 0 erreur                                                                      |
| `npm run lint:admin`         | 0 erreur, 0 avertissement                                                     |
| `npm test` (suite racine)    | **349 tests** verts, inchangés par le lot 2B (aucun fichier racine touché)    |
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
| `npm run build:admin` sur le lot 2B             | **Vert**    | `tsc + vite build` 1,71 s, JS 482 Ko (gzip 149 Ko), CSS 23 Ko.                                     |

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

| Module                                         | Écran                | Navigation           |
| ---------------------------------------------- | -------------------- | -------------------- |
| Tableau de bord                                | livré                | actif                |
| Sections (lecture, actions, création, édition) | livré (lots 2A + 2B) | actif                |
| Catégories, Contenus, Médiathèque, Portfolio   | Phase 2B-2C et 3     | « Bientôt », visible |
| Plans, Ébénisterie, Immobilier                 | Phase 4              | « Bientôt », visible |
| Leads, Devis, Commandes                        | Phase 5              | « Bientôt », visible |
| Chantiers                                      | Phase 5              | « Bientôt », visible |
| Utilisateurs, Activité, Paramètres             | Phase 6              | « Bientôt », visible |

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
- la création et l'édition d'une section sont **ouvertes** (lots 2B livré) :
  formulaire deux colonnes avec aperçu vivant, code figé, confirmation avant
  de quitter un formulaire modifié ; en revanche l'action « Prévisualiser »
  de la liste reste fermée (projection serveur du lot 2E requise).

## 8. Lot 2B — livré le 2026-10-17

> Suite verte : 317 tests (40 fichiers), `tsc` 0 erreur, `eslint` 0,
> `vite build` vert. Prochain lot : **2C — arbre des catégories**.

### 8.1 Commandes de vérification (rejouées à la livraison)

```bash
cd apps/admin
npx vitest run          # 40 fichiers, 317 tests verts
npx tsc --noEmit        # 0 erreur
npx eslint .            # 0 erreur
npm run build           # tsc + vite build verts
```

### 8.2 Ce qui est **livré et vérifié** (base du lot 2B)

| Fichier                               | Contenu                                                                                                                 | Testé          |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------- |
| `domaine/sections.ts`                 | `codeDepuisNom`, `slugDepuisNom`, `ordreSuivant`, `codeValide`, `raisonRefusCode`, `erreursSaisie`, `raisonRefusSaisie` | 34 tests       |
| `schemas/section.ts`                  | `schemaSaisieSection`, `schemaSaisieCreationSection`                                                                    | 20 tests       |
| `repositories/sections-en-memoire.ts` | `creer`, `modifier`, unicités code / slug / position, refus d'une section archivée                                      | inclus dans 92 |
| `repositories/admin-repository.ts`    | `createSection`, `updateSection`                                                                                        | —              |
| `components/ui/zone.tsx`, `case.tsx`  | `Zone` (texte long), `Case` (case à cocher)                                                                             | 6 tests, verts |

`tsc` et ESLint sont propres sur **tout le dépôt** ; les erreurs ci-dessus ne
concernent que les écrans du lot 2B.

### 8.3 Ce qui est **à réécrire**, et pourquoi

Quatre fichiers ont été amorcés puis abandonnés. Ils ne respectent pas les
contrats déjà livrés et ne compilent pas. Les supprimer et repartir des tests :

| Fichier                                        | Défaut bloquant                                                                                                                                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `features/sections/formulaire-section.tsx`     | Props inexistantes (`error`, `description`, `multiline`), `valeurs.code` absent du type, champ fautif retrouvé par `raison.split(":")`, `setState` dans un `useEffect`, aperçu du §15.2 manquant |
| `features/sections/ecran-section-nouvelle.tsx` | Idem, plus une session fabriquée à la main                                                                                                                                                       |
| `features/sections/ecran-section-edition.tsx`  | Appelle `depot.getSection()`, méthode absente du contrat ; `etat.donnees` inexistant                                                                                                             |
| `features/sections/use-sections-liste.ts`      | Hook mort : `etat.donnees` n'existe pas et personne ne le consomme                                                                                                                               |
| `__tests__/ecran-section-*.test.tsx`           | `jest.*` au lieu de `vi.*`, session invalide, assertions sur des textes que le formulaire n'écrit pas                                                                                            |

### 8.4 Ordre de reprise recommandé

1. Garde-fou : `outline-offset-2` est pris pour une couleur absente du pont
   (faux positif du garde-fou des utilitaires, dans `case.tsx`). Exclure
   explicitement `outline-offset-*` de la famille `outline`.
2. `formulaire-section.tsx` + ses tests : logique de valeurs pures
   (`valeursInitiales`, `versSaisie`, `erreursSaisie` par champ) puis rendu sur
   `Champ` / `Zone` / `Case`, **avec la colonne APERÇU** du §15.2.
3. `ecran-section-nouvelle.tsx` : charge la liste pour proposer `ordreSuivant`,
   refuse d'entrer sans `sections.create`, redirige vers la liste après création.
4. `ecran-section-edition.tsx` : lit la liste et cherche par identifiant
   (**pas de méthode de contrat supplémentaire** : le fichier des sections est
   borné, et une seconde voie de lecture créerait un second jeu d'erreurs).
5. Liste : bouton « Nouvelle section », action « Modifier » par ligne, et
   l'action de l'écran vide rétablie (elle avait été retirée à raison).
6. Vérifications complètes, formatage, commits, puis mise à jour de ces pages.
