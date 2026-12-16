# Lot 4F — Commandes / Paiements (cahier §26)

> Statut : livré le 2026-11-22. Routes `/commandes`, `/commandes/:commandeId`
> et `/paiements`. Aucune création de commande ni de paiement depuis l’admin :
> ces objets naissent du tunnel public et des retours CinetPay.
>
> Vérifications réelles : **1505 tests admin (162 fichiers)**, **356 tests
> racine (75 fichiers)**, `tsc` 0, `eslint` 0, `vite build` vert. Le détail
> est consigné dans `etat_backoffice.md` §14 et `evolution_backoffice.md`
> tranche 23.

## 1. Décisions de conception

### La vérité financière reste serveur

`montantTotalFcfa` et `montantPayeFcfa` sont des projections en lecture.
`montantPayeFcfa` n’est jamais saisi : il se recalcule depuis les paiements
au statut `SUCCES`. Un formulaire d’édition de commande serait donc un mensonge
d’interface ; il n’existe pas.

### Des transitions fermées, motivées et auditées

`Commande` suit `EN_ATTENTE → PAYE → LIVRE`, avec `ANNULE` depuis une commande
non encaissée et `REMBOURSE` uniquement par le remboursement d’un paiement.
`Paiement` suit `EN_ATTENTE → SUCCES | ECHEC`, puis `SUCCES → REMBOURSE`.

Toute action sensible — annulation, réconciliation, échec déclaré, remboursement
— exige un motif de 5 à 300 caractères. Chaque mutation ajoute une ligne
d’audit horodatée avec l’acteur de la session, le motif, l’état avant et l’état
après. Le journal est borné aux 100 dernières lignes : une trace, pas un archivage.

### Les invariants de cohérence

- `PAYE` et `LIVRE` exigent `montantPayeFcfa === montantTotalFcfa`.
- `ANNULE` et `REMBOURSE` exigent `montantPayeFcfa === 0`.
- `EN_ATTENTE` exige `montantPayeFcfa < montantTotalFcfa`.
- Une commande `PLAN` ou `MEUBLE` porte toujours sa référence d’article.
- Un paiement `SUCCES` ou `REMBOURSE` porte toujours sa référence CinetPay.
- Aucun remboursement partiel dans ce lot : seul le paiement unique d’une
  commande `PAYE`, non livrée, peut être remboursé. Le reste relève du
  prestataire et sera exposé avec une règle explicite en Phase 6.

### Les permissions

Cinq permissions séparent la lecture de l’engagement financier :

```text
commandes.read
commandes.update
paiements.read
paiements.reconcile
paiements.refund
```

L’administration les détient ; le chef de projet n’a aucun accès aux données
financières. Un bouton masqué n’est pas une protection : le service les
revérifiera en Phase 6.

## 2. Découpage technique

| Couche          | Fichier                                              | Contenu                                                                      |
| --------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------- |
| Domaine         | `apps/admin/src/domaine/commerce.ts`                 | Énumérations, machines à états, invariants, filtres, tri, audit borné        |
| Schémas         | `apps/admin/src/schemas/commerce.ts`                 | DTO `Commande`, `Paiement`, `LigneAuditCommerce`, filtres et saisie de motif |
| Fixtures        | `apps/admin/src/fixtures/commerce.ts`                | 6 commandes couvrant tous les statuts, paiements cohérents                   |
| Dépôt           | `apps/admin/src/repositories/commerce-en-memoire.ts` | Transitions, recalcul du montant payé, audit, unicité                        |
| Contrat         | `apps/admin/src/repositories/admin-repository.ts`    | Lecture, transitions commande, réconciliation, échec, remboursement          |
| Contrat partagé | `packages/contracts/permissions.ts`                  | 5 permissions et leurs libellés                                              |
| Interface       | `apps/admin/src/features/commerce/`                  | Capacités, filtres URL, hook d’écran, listes, détail, preuve, actions        |
| Navigation      | `apps/admin/src/navigation/table-navigation.ts`      | Commandes et Paiements livrés                                                |
| Routage         | `apps/admin/src/app/router.tsx`                      | `/commandes`, `/commandes/:commandeId`, `/paiements`                         |
| Primitive       | `apps/admin/src/components/ui/dialogue-motif.tsx`    | Confirmation avec motif obligatoire                                          |

## 3. Plan de tests (écrits avant l’implémentation)

- **Domaine** : transitions autorisées/refusées, couverture du montant, annulation
  interdite après encaissement, remboursement interdit après livraison ou sur
  paiement non unique, filtres et tri, audit borné et motif valide.
- **Schémas** : invariants de montants, référence d’article, preuve CinetPay,
  URL HTTPS, champs inconnus refusés.
- **Dépôt** : cohérence des fixtures, transitions, recalcul du montant payé,
  passage automatique à `PAYE`, audit avec acteur/motif, refus sans motif,
  remboursement complet, unicité et identifiants inconnus.
- **Interface** : capacités par rôle, lecture d’URL invalide, actions proposées
  selon le statut, dialogues de motif, preuve, états chargement/erreur/interdit/
  vide, mise à jour sans rechargement complet.
- **Intégration** : parcours commande en attente → réconciliation → livraison ;
  commande payée → remboursement ; navigation et routeur.

## 4. Vérifications de sortie

```bash
npm run test:admin
npm run typecheck:admin
npm run lint:admin
npm run build:admin
npm test
npm run typecheck
```

Le lot n’est clos que si la suite admin reste verte, sans typecheck ni lint en
échec, et si les documents `etat_backoffice.md` et `evolution_backoffice.md`
sont mis à jour avec les chiffres réels.
