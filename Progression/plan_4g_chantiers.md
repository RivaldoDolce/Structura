# Lot 4G — Chantiers (cahier §27)

> Statut : **livré le 2026-11-24**. Routes `/chantiers` et
> `/chantiers/:chantierId`. Aucune création de chantier depuis l’admin : un
> chantier naît d’un projet accepté, pas d’un formulaire administratif.

## 1. Décisions de conception

### Deux responsabilités, un même dossier

L’administration supervise : budget, phases, avancement, finance. Le chef de
projet agit : avancement, tâches, journal de chantier. Le dossier est le même,
les capacités diffèrent. Aucune donnée financière détaillée n’est exposée au
chef de projet sans `chantiers.finance`.

### La phase est une déclaration, pas un curseur libre

Les phases suivent l’ordre du modèle Prisma :

```text
ETUDE → FONDATIONS → ELEVATION → CHARPENTE → COUVERTURE
      → INSTALLATIONS → FINITIONS → LIVRAISON
```

On avance ou on recule d’une seule phase à la fois. `LIVRAISON` est terminale.
Chaque changement clampe l’avancement dans les bornes de la nouvelle phase et
écrit automatiquement une entrée de journal : la trace opérationnelle ne dépend
pas de la mémoire de l’opérateur.

### Les tâches ont une machine à états

```text
A_FAIRE → EN_COURS → TERMINEE
   ↓         ↓  ↑
 ANNULEE  EN_ATTENTE
```

`TERMINEE` et `ANNULEE` sont terminales. Le statut ne se saisit pas : il se
gagne par une transition explicite. La création force `A_FAIRE`, jamais un
statut fourni par l’écran.

### Le journal est une trace, pas un champ

Une entrée publiée n’est ni modifiée ni supprimée. Les changements de phase et
d’avancement y ajoutent leur propre ligne, signée par l’acteur de la session.

### La finance reste bornée

Les dépenses sont accessibles avec `chantiers.finance`. Une dépense se crée avec
un libellé, un montant entier positif, une catégorie, une date et un
justificatif HTTPS facultatif. Aucune modification ni suppression : une erreur
comptable se corrige par une écriture explicite en Phase 6, pas par un écran qui
réécrit l’histoire.

### Le reste du dossier est en lecture

Équipes, rapports journaliers, approvisionnements, incidents HSE et documents
sont affichés depuis les fixtures, sans mutation dans ce lot. Le cahier §27 les
cite comme données existantes ; les rendre lisibles évite d’inventer une
opérationnalité que le service ne porte pas encore.

## 2. Permissions

```text
chantiers.read
chantiers.update
chantiers.finance
taches.read
taches.create
taches.update
```

- `ADMIN` et `SUPER_ADMIN` : tout.
- `CHEF_DE_PROJET` : lecture, mise à jour du chantier, gestion des tâches.
- `CLIENT` : rien.

Le chef de projet ne voit ni les dépenses ni leurs justificatifs.

## 3. Découpage technique

| Couche     | Fichier                                               | Contenu                                                                              |
| ---------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Domaine    | `apps/admin/src/domaine/chantiers.ts`                 | Phases, avancement, transitions de tâches, validation, filtres, résumés              |
| Schémas    | `apps/admin/src/schemas/chantier.ts`                  | `Chantier`, `Tache`, `EntreeJournal`, `DepenseChantier`, dossier et saisies strictes |
| Fixtures   | `apps/admin/src/fixtures/chantiers.ts`                | 4 chantiers, tâches, journal, dépenses, équipes, rapports, appros, HSE, documents    |
| Dépôt      | `apps/admin/src/repositories/chantiers-en-memoire.ts` | Dossier, phases, avancement, tâches, journal, dépenses                               |
| Contrat    | `apps/admin/src/repositories/admin-repository.ts`     | Lecture et mutations explicites                                                      |
| Interface  | `apps/admin/src/features/chantiers/`                  | Liste, détail, tâches, journal, dépenses, panneaux de lecture                        |
| Navigation | `apps/admin/src/navigation/table-navigation.ts`       | Entrée `chantiers` livrée                                                            |
| Routage    | `apps/admin/src/app/router.tsx`                       | `/chantiers`, `/chantiers/:chantierId`                                               |

## 4. Plan de tests (écrits avant l’implémentation)

- **Domaine** : phases suivante/précédente, bornes d’avancement, refus de sortir
  de `LIVRAISON`, transitions de tâches, dates cohérentes, tâches en retard,
  filtres et tri.
- **Schémas** : avancement entier 0–100, date de fin après début, URL HTTPS,
  statuts fermés, champs inconnus refusés.
- **Dépôt** : cohérence des fixtures, avancement clampé, journal automatique,
  transitions de tâches, création de tâche en `A_FAIRE`, dépense valide,
  identifiants inconnus.
- **Interface** : capacités par rôle, filtres URL, liste, détail, actions de
  phase, création/édition de tâche, ajout au journal, ajout de dépense, états
  chargement/erreur/interdit/vide.
- **Intégration** : parcours phase → journal, tâche créée → démarrée →
  terminée, dépense ajoutée → total recalculé.

## 5. Vérifications de sortie

```bash
npm run test:admin
npm run typecheck:admin
npm run lint:admin
npm run build:admin
npm test
npm run typecheck
```

Le lot n’est clos que si les suites restent vertes et si `etat_backoffice.md` et
`evolution_backoffice.md` portent les chiffres réels.

## 6. Résultat du lot

| Fichier                                | Contenu                                                                                                                          | Tests                  |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `domaine/chantiers.ts`                 | Phases, bornes d’avancement, ajustement, refus de saut de phase, machine à états des tâches, journal, dépenses, filtres, tri     | 31 tests               |
| `schemas/chantier.ts`                  | DTO du dossier complet, saisies strictes (tâche, journal, dépense, avancement), URL HTTPS, dates cohérentes                      | (dans les 31)          |
| `fixtures/chantiers.ts`                | 5 chantiers (toutes phases), 11 tâches, journal, 7 dépenses, équipes, rapports, appros, HSE, documents                           | intégrité via le dépôt |
| `repositories/chantiers-en-memoire.ts` | Vérification des fixtures, orphelins et doublons refusés, phases, avancement clampé, journal automatique signé, tâches, dépenses | 22 tests               |
| `features/chantiers/*`                 | Capacités, filtres URL, liste, détail, fiche, tâches, journal, dépenses, sous-dossiers lecture                                   | 27 tests               |
| `packages/contracts/permissions.ts`    | 6 permissions `chantiers.*` et `taches.*` (63 au total)                                                                          | contrats racine        |
| `repositories/admin-repository.ts`     | 10 méthodes chantiers, magasin branché                                                                                           | contrat                |
| `navigation` + `router`                | Entrée `Chantiers` activée, routes `/chantiers` et `/chantiers/:chantierId`                                                      | routeur (2 tests)      |

### Vérifications rejouées

- `npm run test:admin` : **1589 verts (171 fichiers)**.
- `npm run typecheck:admin` / `npm run lint:admin` / `npm run build:admin` : 0
  erreur ; l’alerte « chunk > 500 Ko » reste antérieure au lot.
- `npm test` (racine) : **356 verts (75 fichiers)** ; `tsc` racine 0 erreur.
