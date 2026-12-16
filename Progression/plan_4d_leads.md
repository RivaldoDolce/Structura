# Plan Lot 4D — Leads / CRM (back-office)

> Cahier de référence : `docs/Guide/STRUCTURA_BACKOFFICE_IMPLEMENTATION.md` §24
> Statut : **LIVRÉ** — TDD : tests écrits avant implémentation

## 1. Contenu livré

| Bloc       | Fichiers                                          | Statut                                   |
| ---------- | ------------------------------------------------- | ---------------------------------------- |
| Domaine    | `apps/admin/src/domaine/leads.ts`                 | 16 tests verts                           |
| Schémas    | `apps/admin/src/schemas/leads.ts`                 | 8 tests verts                            |
| Dépôt      | `apps/admin/src/repositories/leads-en-memoire.ts` | 9 tests verts                            |
| Fixtures   | `apps/admin/src/fixtures/leads.ts`                | 6 leads                                  |
| Écrans     | `apps/admin/src/features/leads/*`                 | 10 fichiers                              |
| Contrats   | `packages/contracts/permissions.ts`               | `leads.read/create/update` existants     |
| Contrats   | `repositories/admin-repository.ts`                | 8 méthodes ajoutées                      |
| Navigation | `navigation/table-navigation.ts`                  | Entrée activée, `permission: leads.read` |
| Routeur    | `app/router.tsx`                                  | 3 routes montées                         |
| Dépôt mock | `repositories/mock-admin-repository.ts`           | `leads` magasin câblé                    |

Total : 33 tests (3 fichiers), tous verts.

## 2. Modèle Lead (cahier §24)

- Source : `FORMULAIRE` `WHATSAPP` `APPEL` `EMAIL`
- Statut : `NOUVEAU` `QUALIFIE` `EN_COURS` `CONVERTI` `PERDU`
- Score : 0-100, calculé automatiquement par le domaine
- Transitions : NOUVEAU→QUALIFIE→CONVERTI, QUALIFIE→NOUVEAU, tout→PERDU

## 3. Définition of Done (tous cochés)

- [x] Tests écrits avant implémentation, suite admin 100 % verte
- [x] Liste, filtres, création, édition, qualification, conversion, perte fonctionnels sur le mock
- [x] Score calculé automatiquement selon les règles métier
- [x] Navigation, palette et fil d'Ariane à jour
- [x] `etat_backoffice.md` et `evolution_backoffice.md` mis à jour
