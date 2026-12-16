# Plan — Lot 4H : Utilisateurs, rôles et permissions

Statut : livré le 2026-11-24 — vérifié
Référence : `docs/Guide/STRUCTURA_BACKOFFICE_IMPLEMENTATION.md` §28

## Objectif

Livrer l'écran d'administration des comptes : annuaire filtrable, fiche d'un
utilisateur, modification de l'identité, changement de rôle et révocation. Le
lot applique la règle d'autorité du §28.2 : l'interface ne fait que rendre
l'action lisible, le dépôt revérifie le rôle et la hiérarchie avant d'écrire.

## Périmètre

- Annuaire `/systeme/utilisateurs` : recherche (nom, prénom, adresse,
  téléphone), filtre par rôle et par statut, mesures de synthèse.
- Fiche `/systeme/utilisateurs/:utilisateurId` : identité, rôle, état du
  compte, dernière connexion.
- Édition de l'identité : prénom, nom, téléphone, pays. L'adresse
  électronique est lue mais jamais réécrite par le back-office.
- Changement de rôle dans la limite de la hiérarchie de l'acteur.
- Révocation douce (`supprimeLe`) et réactivation.
- Rôles et permissions : `users.read`, `users.update`, `users.manageRoles`.

## Hors périmètre

- Création d'un compte depuis le back-office : l'inscription reste le seul
  chemin de création, avec vérification d'adresse.
- Invitation, renvoi de courriel et double authentification : ils dépendent
  du service de courriel et de la Phase 6.
- Journal d'audit : le module `audit.read` n'est pas encore livré ; les
  mutations restent néanmoins horodatées dans `misAJourLe`.
- Paramètres de la plateforme (§30) et tableau de bord d'activité.

## Décisions

### Hiérarchie d'autorité

Un acteur ne peut agir que sur un compte de rang strictement inférieur :

| Acteur           | Comptes gérables                    |
| ---------------- | ----------------------------------- |
| `SUPER_ADMIN`    | `ADMIN`, `CHEF_DE_PROJET`, `CLIENT` |
| `ADMIN`          | `CHEF_DE_PROJET`, `CLIENT`          |
| `CHEF_DE_PROJET` | aucun                               |
| `CLIENT`         | aucun                               |

Conséquences :

- personne ne modifie son propre rôle ni ne révoque son propre compte ;
- deux comptes de même rang sont intouchables entre eux, y compris deux
  `SUPER_ADMIN` ;
- `SUPER_ADMIN` ne s'attribue pas depuis l'interface : c'est un rôle
  d'amorçage, posé hors back-office ;
- `users.manageRoles` (réservé au `SUPER_ADMIN`) est une condition
  nécessaire mais jamais suffisante : la hiérarchie reste vérifiée.

### Statuts

Le statut est une projection de deux dates du modèle Prisma :

- `ACTIF` : `supprimeLe = null` et `emailVerifieLe != null` ;
- `INVITE` : `supprimeLe = null` et `emailVerifieLe = null` ;
- `REVOQUE` : `supprimeLe != null`.

Le schéma refuse toute combinaison incohérente. Révoquer est une suppression
douce, réactiver remet `supprimeLe` à `null` et rend le statut antérieur
(`ACTIF` ou `INVITE`).

### Acteur

Le dépôt reçoit l'identifiant et le rôle de la session. Il aligne la ligne de
l'acteur sur ce rôle pour qu'un écran ne montre jamais deux vérités sur le
compte connecté, puis vérifie chaque mutation. Les permissions sont lues dans
`@contracts/permissions`, jamais recopiées.

## Architecture

```text
schemas/utilisateurs.ts        DTO, saisies, filtres
domaine/utilisateurs.ts        statuts, autorité, filtres, tri, mesures
fixtures/utilisateurs.ts       annuaire de démonstration
repositories/utilisateurs-en-memoire.ts
features/utilisateurs/
  capacites.ts                 permissions + portée par cible
  filtres-url.ts               lecture/écriture totale de l'adresse
  badge-role.tsx
  badge-statut-utilisateur.tsx
  barre-filtres.tsx
  table-utilisateurs.tsx
  formulaire-identite.tsx
  panneau-role.tsx
  panneau-acces.tsx
  ecran-utilisateurs.tsx
  ecran-utilisateur-detail.tsx
  use-utilisateur-detail.ts
```

## Contrat du dépôt

```ts
listUtilisateurs(): Promise<UtilisateurGestion[]>;
modifierIdentiteUtilisateur(id, saisie): Promise<UtilisateurGestion>;
changerRoleUtilisateur(id, saisie): Promise<UtilisateurGestion>;
revoquerUtilisateur(id): Promise<UtilisateurGestion>;
reactiverUtilisateur(id): Promise<UtilisateurGestion>;
```

Le magasin refuse avec `FORBIDDEN` un acteur hors permission ou hors portée,
avec `VALIDATION_ERROR` une saisie invalide, avec `NOT_FOUND` un identifiant
inconnu et avec `CONFLICT` une transition sans effet.

## Tests prévus

- Domaine : statuts, rôles attribuables, autorité (soi-même, égal, supérieur),
  transitions impossibles, filtres, tri, mesures.
- Schémas : cohérence statut/dates, téléphone, adresse, champs stricts.
- Dépôt : lecture filtrée par permission, mutation autorisée, refus
  hiérarchiques, unicité des fixtures, réactivation.
- Interface : filtres dans l'adresse, tableau, états vide/interdit/erreur,
  fiche, formulaire, changement de rôle, révocation confirmée, annonces.
- Navigation et routeur : entrée active, routes protégées.

## Critères de sortie

- `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` verts dans
  `apps/admin` ; tests racine et `typecheck` racine verts.
- Aucune régression sur les lots précédents.
- `Progression/etat_backoffice.md` §16 et `evolution_backoffice.md` mis à
  jour avec les nombres réels.

## Vérifications

```bash
cd apps/admin && npm test
cd apps/admin && npm run typecheck
cd apps/admin && npm run lint
cd apps/admin && npm run build
npm test
npm run typecheck
```

## Livraison — 2026-11-24

- 69 tests dédiés (domaine 10, schémas 6, dépôt 19, interface 34) et 2 tests
  de routeur ; 1660 tests verts sur 178 fichiers dans `apps/admin`.
- Suite racine : 356 tests verts sur 75 fichiers ; `tsc` racine 0 erreur.
- `npm run typecheck`, `npm run lint`, `npm run build` verts dans
  `apps/admin` ; seule l'alerte antérieure « chunk > 500 Ko » subsiste.
- `etat_backoffice.md` §16 et `evolution_backoffice.md` tranche 25 mis à jour
  avec ces nombres.
