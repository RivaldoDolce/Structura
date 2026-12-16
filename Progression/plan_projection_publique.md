# Plan — Projection publique (site public lit l'admin)

> Objectif : le site Next.js (`src/app/(public)`) lit les données publiées par
> l'admin (sections, catégories, plans, biens, projets) sans dépendre des tableaux
> statiques de `src/frontend/data/`.
> Contrainte : la Phase 6 n'expose pas encore d'API. La projection doit donc être
> déjà asynchrone et injectable, pour qu'un adaptateur HTTP remplace la démo sans
> toucher aux pages ni aux tests de rendu.
> TDD : tests écrits avant l'implémentation.

## 1. Décision d'architecture

La couche de données est séparée en quatre fichiers, du plus stable au plus
remplaçable :

| Fichier                                | Rôle                                                                                                                           |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `src/lib/data/types-publics.ts`        | DTO publics normalisés : `PlanPublic`, `BienImmobilierPublic`, `ProjetPortfolioPublic`, `SectionPublique`, `CategoriePublique` |
| `src/lib/data/source-publique.ts`      | Contrat `SourcePublique` : lectures asynchrones, aucune écriture                                                               |
| `src/lib/data/source-publique-demo.ts` | Adaptateur de démonstration, seule copie des données fictives                                                                  |
| `src/lib/data/magasin-public.ts`       | `MagasinPublic` : filtrage, tri, copies défensives, singleton `magasinPublic`                                                  |

Le singleton est le point de composition unique. En Phase 6, une seule ligne
change : `new MagasinPublic(sourcePubliqueDemo)` devient
`new MagasinPublic(new SourcePubliqueHttp(...))`. Les pages, elles, appellent
déjà `await magasinPublic.lister...()` et ne changent pas.

Le contrat `SourcePublique` reste volontairement indépendant des types de
l'admin : il décrit ce que l'API publique renverra (URL d'image résolue, statut
de publication, ordre). L'adaptateur HTTP fera la traduction depuis le format
de l'API ; le magasin ne connaît ni `apps/admin` ni ses fixtures.

## 2. Règles de sécurité et d'intégrité

- Le magasin filtre lui-même `publie` sur chaque lecture : un adaptateur
  défaillant ne peut pas exposer un brouillon ou une archive.
- Les tableaux et objets renvoyés sont des copies : une page ne peut pas
  corrompre la source en mutant un résultat.
- `trouverPlan` borne et normalise la référence reçue de l'URL avant recherche.
- Les tris sont déterministes (`localeCompare("fr")`, puis ordre métier) pour
  éviter les variations de rendu entre serveur et tests.
- L'adaptateur HTTP devra valider la réponse (schémas Zod) et refuser une
  réponse malformée avec une erreur explicite ; le magasin restera la seconde
  barrière sur la publication.

## 3. Périmètre de cette tranche

| Bloc                       | Contenu                                                                                             |
| -------------------------- | --------------------------------------------------------------------------------------------------- |
| Types et source            | DTO publics, contrat asynchrone, adaptateur démo, catégories                                        |
| Magasin                    | Filtrage publication, tris, copies, recherche de plan, lectures sections/catégories                 |
| Pages                      | `/`, `/plans`, `/plans/[reference]`, `/portfolio`, `/portfolio/[slug]`, `/immobilier` en asynchrone |
| Sitemap                    | Plans et projets lus depuis le magasin                                                              |
| Navigation de pied de page | Colonne « Services » alimentée par les sections publiées                                            |
| Nettoyage                  | Suppression de `src/frontend/data/plans.ts` et `src/frontend/data/portfolio.ts`                     |
| Tests                      | Magasin, source démo, pages, sitemap, pied de page                                                  |

## 4. Hors périmètre

- Adaptateur HTTP réel et routes `/api/public/*` : Phase 6.
- Nouvelle route de détail immobilier : les cartes pointent vers le contact
  tant que la fiche n'existe pas.
- Catalogue produits ébénisterie : la page reste éditoriale, aucun écran public
  ne consomme encore les produits.
- Contenus éditoriaux : aucune route publique ne les affiche aujourd'hui.

## 5. Définition of Done

- [x] Plan écrit et validé
- [x] Tests écrits avant implémentation (TDD)
- [x] Types publics et contrat `SourcePublique` créés
- [x] Adaptateur démo unique, sans import depuis `apps/admin`
- [x] Magasin asynchrone avec filtrage, tri et copies défensives
- [x] Pages plans, portfolio, immobilier, accueil et sitemap branchées
- [x] Sections publiées consommées par le pied de page
- [x] Anciens tableaux statiques supprimés
- [x] `tsc` racine : 0 erreur
- [x] `npm test` (suite racine) : 363 tests verts
- [x] `npm run lint` et `npm run build` verts
- [x] `etat_frontend.md` et `evolution_frontend.md` mis à jour
