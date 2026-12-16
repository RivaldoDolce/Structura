# Plan Lot 4C — Immobilier (back-office)

> Cahier de référence : `docs/Guide/STRUCTURA_BACKOFFICE_IMPLEMENTATION.md` §22
> Cahier de progression : `Progression/etat_backoffice.md` — lot 4C **LIVRÉ**
> TDD : tests écrits avant implémentation

## 1. Statut : TERMINÉ

| Bloc         | Statut                                                                           |
| ------------ | -------------------------------------------------------------------------------- |
| Contrats     | `immobilier.read/create/update/publish` dans `packages/contracts/permissions.ts` |
| Domaine      | `apps/admin/src/domaine/immobilier.ts` — 18 tests verts                          |
| Schémas      | `apps/admin/src/schemas/immobilier.ts` — 11 tests verts                          |
| Dépôt        | `apps/admin/src/repositories/biens-immobilier-en-memoire.ts` — 11 tests verts    |
| Fixtures     | `apps/admin/src/fixtures/biens-immobilier.ts` — 6 biens                          |
| Écrans       | `apps/admin/src/features/immobilier/*` — 12 fichiers                             |
| Navigation   | Entrée activée, `permission: immobilier.read`, `disponible: true`                |
| Routeur      | 3 routes montées                                                                 |
| Dépôt mock   | `biens-immobilier` câblé dans `MockAdminRepository`                              |
| Contrat repo | 6 méthodes ajoutées à `AdminRepository`                                          |

Total : 40 tests (3 fichiers), tous verts.

## 2. Modèle BienImmobilier (cahier §22)

```text
BienImmobilier
  id, reference, titre, typeTransaction, localisation, quartier,
  prixFcfa, surfaceM2, nbPieces, nbChambres,
  documentsJuridiques: string[],   # identifiants médias (PDF)
  couvertureMediaId: string | null, galerie: string[]
  description, statut, publieLe, creeLe, misAJourLe, supprimeLe
```

- `typeTransaction`: `VENTE` `LOCATION`
- Documents juridiques : fichiers privés, jamais exposés automatiquement
- Publication exige : titre, type, prix, localisation, couverture
- Référence : motif `^[A-Z0-9]+(?:-[A-Z0-9]+)*$`, proposée depuis le titre, figée après création

## 3. Définition of Done (tous cochés)

- [x] Tests écrits avant implémentation, suite admin 100 % verte
- [x] `tsc`, `eslint`, `vite build` : zéro erreur ; suite racine intacte
- [x] Liste, filtres, création, édition, publication, archivage fonctionnels sur le mock
- [x] Documents juridiques et couverture choisis dans la médiathèque, usages tenus à jour
- [x] Référence unique, proposée à la création, figée en édition
- [x] Navigation, palette et fil d'Ariane à jour
- [x] `etat_backoffice.md` et `evolution_backoffice.md` mis à jour
