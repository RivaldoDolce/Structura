# Plan — Lot 4B : Ébénisterie (back-office)

> **Lot : Phase 4 — catalogue des produits de l'atelier**
> Source de vérité : code réellement présent (schémas, domaine, repository et fixtures de l'ébénisterie existent déjà ; il manque les écrans, le formulaire, la table, les actions, le routeur et la navigation).
> Méthode : TDD — tests écrits d'abord, puis implémentation, puis vérification.

## 1. État actuel (constat)

| Couche                    | Fichier                                                          | Statut                                        |
| ------------------------- | ---------------------------------------------------------------- | --------------------------------------------- |
| Schéma Zod                | `apps/admin/src/schemas/ebenisterie.ts`                          | ✅ Existant                                   |
| Domaine                   | `apps/admin/src/domaine/ebenisterie.ts`                          | ✅ Existant                                   |
| Repository mock           | `apps/admin/src/repositories/produits-ebenisterie-en-memoire.ts` | ✅ Existant                                   |
| Fixtures                  | `apps/admin/src/fixtures/produits-ebenisterie.ts`                | ✅ Existant                                   |
| Contrat `AdminRepository` | `apps/admin/src/repositories/admin-repository.ts`                | ❌ Pas de méthodes ébénisterie                |
| Mock repository           | `apps/admin/src/repositories/mock-admin-repository.ts`           | ❌ Pas d'instanciation ni de méthodes         |
| Routeur                   | `apps/admin/src/app/router.tsx`                                  | ❌ Pas de routes ébénisterie                  |
| Navigation                | `apps/admin/src/navigation/table-navigation.ts`                  | ❌ Entrée `ebenisterie` à `disponible: false` |
| Features                  | `apps/admin/src/features/ebenisterie/`                           | ❌ Dossier inexistant                         |

## 2. Périmètre du lot

### In

- Contrat : 6 méthodes sur `AdminRepository` (list, create, update, publish, unpublish, archive)
- Mock : instanciation de `ProduitsEbenisterieEnMemoire` + implémentation des 6 méthodes
- Écran liste : `ecran-ebenisterie.tsx`, `use-produits-ecran.ts`, `table-produits.tsx`, `actions-produit.tsx`, `capacites.ts`, `barre-filtres.tsx`, `filtres-url.ts`
- Écran création : `ecran-produit-nouveau.tsx`
- Écran édition : `ecran-produit-edition.tsx`
- Formulaire : `formulaire-produit.tsx`, `donnees-formulaire.ts`, `valeurs-formulaire-produit.ts`
- Routeur : 3 routes (`/catalogue/ebenisterie`, `/nouveau`, `/:produitId`)
- Navigation : entrée `ebenisterie` passe à `disponible: true`
- Tests : features + garde-fous

### Out

- `HttpAdminRepository` (Phase 6)
- Écran de connexion
- Permission `ebenisterie.*` (`permission: null`, réservé aux rôles admin)
- Réordonnancement manuel (tri par dernière modification, puis nom)

## 3. Règles métier (cahier §21, déjà dans le domaine)

- Référence : majuscules, chiffres, tirets simples, 2–40 caractères, unique, figée après création
- Essence : liste fermée, obligatoire pour publier
- Prix : entier FCFA 0–999 999 999 999, obligatoire pour publier
- Dimensions : entiers cm 0–400, facultatifs
- Couverture : exigée pour publier, pas pour enregistrer
- Galerie : max 8, pas de doublon, couverture exclue de la galerie
- Options : max 10, pas de doublon (insensible casse/accents)
- Description : facultative, `null` si absente
- Statut : `BROUILLON`/`PUBLIE`/`ARCHIVE`, `publieLe` iff `PUBLIE`, `supprimeLe` iff `ARCHIVE`
- Tri : dernière modification d'abord, nom en départage
- Archive : lecture seule, pas de restauration

## 4. Tâches TDD (test avant code)

### T-01 — Contrat et mock

- Ajouter les 6 méthodes à `AdminRepository` : `listProduitsEbenisterie`, `createProduitEbenisterie`, `updateProduitEbenisterie`, `publishProduitEbenisterie`, `unpublishProduitEbenisterie`, `archiveProduitEbenisterie`
- Implémenter dans `MockAdminRepository` avec `ProduitsEbenisterieEnMemoire`
- Tests : `mock-admin-repository.test.ts` (nouveaux cas ébénisterie)

### T-02 — Capacités et hook d'écran

- `features/ebenisterie/capacites.ts` : `capacitesProduitsEbenisterie(role)`, `auMoinsUneAction`, `actionsLignePossibles`
- `features/ebenisterie/use-produits-ecran.ts` : lecture liste + médias, mutations avec retouche de la liste, annonces
- Tests : `capacites.test.ts`, `use-produits-ecran.test.tsx`

### T-03 — Table et actions de ligne

- `features/ebenisterie/table-produits.tsx` : table dense (référence, nom, essence, prix, dimensions, statut, ventes, date, actions)
- `features/ebenisterie/actions-produit.tsx` : publier (désactivé si refus), dépublier (confirmation), archiver (confirmation danger)
- Tests : `table-produits.test.tsx`, `actions-produit.test.tsx`

### T-04 — Écran liste + filtres

- `features/ebenisterie/ecran-ebenisterie.tsx` : header, cartouche, états, barre de filtres, table
- `features/ebenisterie/barre-filtres.tsx` + `filtres-url.ts` : filtres recherche/essence/statut dans l'URL
- Tests : `ecran-ebenisterie.test.tsx`, `barre-filtres.test.tsx`, `filtres-url.test.ts`

### T-05 — Formulaire

- `features/ebenisterie/formulaire-produit.tsx` : deux colonnes, référence proposée depuis le titre, figée après création, panneau publication
- `features/ebenisterie/donnees-formulaire.ts` : chargement des médias
- `features/ebenisterie/valeurs-formulaire-produit.ts` : conversion DTO ↔ formulaire, erreurs champ par champ
- Tests : `formulaire-produit.test.tsx`, `valeurs-formulaire-produit.test.ts`

### T-06 — Écrans création et édition

- `features/ebenisterie/ecran-produit-nouveau.tsx` : création en brouillon, retour à la liste complète
- `features/ebenisterie/ecran-produit-edition.tsx` : édition, archivé en lecture seule, introuvable
- Tests : `ecran-produit-nouveau.test.tsx`, `ecran-produit-edition.test.tsx`

### T-07 — Routeur et navigation

- `app/router.tsx` : 3 routes ébénisterie
- `navigation/table-navigation.ts` : `ebenisterie` passe à `disponible: true`
- Tests : `router.test.tsx` (nouveaux cas ébénisterie)

### T-08 — Vérification finale

- `npm run test:admin` : 100 % vert
- `npm run typecheck:admin` : 0 erreur
- `npm run lint:admin` : 0 erreur
- `npm run build:admin` : vert
- Mise à jour `Progression/etat_backoffice.md` + `Progression/evolution_backoffice.md`
