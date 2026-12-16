# Plan Lot 4E — Devis (back-office)

> Cahier de référence : `docs/Guide/STRUCTURA_BACKOFFICE_IMPLEMENTATION.md` §25
> Statut : **LIVRÉ le 2026-11-21** — TDD : tests écrits avant implémentation

## 1. Périmètre livré

Module Devis du back-office, route `/admin/devis`, basé sur `Devis`.

| Bloc         | Contenu                                                                                   | Statut           |
| ------------ | ----------------------------------------------------------------------------------------- | ---------------- |
| Contrats     | `devis.read/create/update/publish` + libellés + `devis.read` pour `CHEF_DE_PROJET`        | livré            |
| Domaine      | `apps/admin/src/domaine/devis.ts` — machine à états, validation, historique, filtres, tri | livré (17 tests) |
| Schémas      | `apps/admin/src/schemas/devis.ts` — DTO avec invariant d'acceptation, saisies strictes    | livré (9 tests)  |
| Dépôt        | `apps/admin/src/repositories/devis-en-memoire.ts` — transitions, unicité, montant final   | livré (11 tests) |
| Fixtures     | `apps/admin/src/fixtures/devis.ts` — 6 devis, tous les statuts                            | livré            |
| Écrans       | `apps/admin/src/features/devis/` — liste, création, édition, fiche close                  | livré (38 tests) |
| Navigation   | Entrée « Devis » activée, `permission: devis.read`, `disponible: true`                    | livré            |
| Routeur      | Routes montées : liste, nouveau, édition                                                  | livré            |
| Dépôt mock   | `devis` câblé dans `MockAdminRepository`                                                  | livré            |
| Contrat repo | 9 méthodes ajoutées à `AdminRepository`                                                   | livré            |

## 2. Modèle Devis (cahier §25)

```text
Devis
  id, reference, leadId, clientNom, clientEmail, clientTelephone,
  montantEstime, montantFinal, statut, expiration, pdf,
  notes, historique, creeLe, misAJourLe
```

- `statut`: `RECU` `QUALIFIE` `EN_COURS` `ACCEPTE` `REFUSE` `EXPIRE`
- Transitions : RECU→QUALIFIE, QUALIFIE→RECU/EN_COURS, EN_COURS→ACCEPTE,
  tout statut ouvert→REFUSE/EXPIRE. ACCEPTE, REFUSE et EXPIRE sont terminaux.
- Montant estimé requis, montant final facultatif puis fixé à l'acceptation.
- PDF associé (document de la médiathèque), expiration civile `AAAA-MM-JJ`.
- Le tunnel `/devis` public reste ouvert sans connexion ; le back-office ne le
  ferme pas.

## 3. Définition of Done (tous cochés)

- [x] Tests écrits avant implémentation, suite admin 100 % verte
      — **1391 tests (150 fichiers)**
- [x] Liste, filtres, création, édition, changement de statut fonctionnels sur le mock
- [x] Montant estimé et final, expiration, PDF gérés
- [x] Navigation, palette et fil d'Ariane à jour
- [x] `etat_backoffice.md` et `evolution_backoffice.md` mis à jour
- [x] `tsc`, `eslint`, `vite build` verts ; suite racine **356 tests (75 fichiers)**

## 4. Réparations nécessaires au passage

Le lot 4D laissait le module Leads incohérent : écran de liste corrompu,
saisie exposant `statut`/`score`, contrat et magasin désalignés, badge de
publication utilisé pour un statut commercial. Le 4E répare ces points avant
d'ajouter Devis, pour que la suite reparte d'une base saine (voir
`etat_backoffice.md` §13.5).
