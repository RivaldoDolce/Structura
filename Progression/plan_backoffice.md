# Plan Back-office — STRUCTURA

> **Lot : Back-office Phase 0 + Phase 1** (fondations + shell + dashboard)
> Cahier de référence : `docs/Guide/STRUCTURA_BACKOFFICE_IMPLEMENTATION.md` (V1, 28/09/2026)
> Rédigé avant implémentation (TDD). Mis à jour en fin de lot dans `Progression/evolution_backoffice.md`.

---

## 1. Source de vérité

Ordre de préférence imposé par le cahier §72 :

1. code réellement présent
2. schéma Prisma réellement présent
3. tests existants
4. design approuvé
5. cahier `STRUCTURA_BACKOFFICE_IMPLEMENTATION.md`
6. anciennes maquettes / anciennes docs

État réel constaté à l'ouverture du lot :

- branche `feat/backoffice`, HEAD `7b1522a` ;
- `src/app/(admin)`, `src/backend/features/*`, `src/frontend/components/admin` : **répertoires squelette entièrement vides** ;
- `prisma/schema.prisma` : 818 lignes, aucun `SectionMetier`, aucun `MediaAsset`, aucun `ContentEntry` ;
  `Categorie` encore plate (`id/nom/slug/type`) ;
- `src/shared/constants/roles.ts` : rôles déclarés mais **jamais importés nulle part** (fichier orphelin) ;
- vitrine : 333 tests verts déclarés (baseline rejouée en début de lot).

Conséquence : le cahier décrit une cible, pas un état. Rien n'est « déjà là » côté admin.

---

## 2. Périmètre du lot

### In

| Bloc            | Contenu                                                                                                              |
| --------------- | -------------------------------------------------------------------------------------------------------------------- |
| App             | `apps/admin` : Vite + React 19 + TypeScript strict, Tailwind v4, routeur, build et scripts propres                   |
| Contrats        | `packages/contracts/` : rôles (déplacés), catalogue de permissions, matrice rôle × permission                        |
| Repository      | `AdminRepository` (interface) + `MockAdminRepository` + fixtures, injection possible en test                         |
| Types & schémas | DTO admin + validation Zod des entrées de filtre/session                                                             |
| Shell           | Sidebar (expanded / compact / drawer mobile), Topbar, Fil d'Ariane, Palette de commandes, profil, thème clair/sombre |
| Dashboard       | Écran actionnable sur fixtures, avec états `loading / empty / error / forbidden / not-found`                         |
| États UI        | Composants partagés `etat-chargement`, `etat-vide`, `etat-erreur`, `etat-interdit`                                   |
| Garde-fous      | Tests statiques : ni import Prisma/env secret, ni import de fixtures par les écrans, ni import de la vitrine         |
| Racine          | `tsconfig`/`eslint` exclus sur `apps/admin`, scripts `dev:admin` / `test:admin` / `build:admin`                      |
| Docs            | Ce plan, `Progression/etat_backoffice.md`, `Progression/evolution_backoffice.md`, Annexe C du cahier                 |

### Out (volontairement, avec raison)

| Élément                                                                                    | Raison                                                                                                                     |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `HttpAdminRepository`                                                                      | Aucune API n'existe (`services/api` = Phase 6). Un second implémentant des endpoints inexistants serait du code invérifié. |
| Écran de connexion / logout                                                                | `§29` auth réelle = Phase 6. Un bouton « Se déconnecter » sans session serveur mentirait sur l'état du produit.            |
| Sections / Catégories / Contenus / Médias / Catalogue / CRM                                | Phases 2 à 5 du cahier. Le contrat grandit **par lot**, méthode écrite avec son écran et ses tests.                        |
| E2E (mockés et réels)                                                                      | Suites séparées prévues par le cahier §49 ; elles supposent un shell stable et une API de test.                            |
| Tauri                                                                                      | Phases 8/9.                                                                                                                |
| Migration Prisma (`SectionMetier`, `Categorie` hiérarchique, `MediaAsset`, `ContentEntry`) | Phase 2+. Aucune modification de schéma dans ce lot.                                                                       |

---

## 3. Décisions verrouillées

Reprises telles quelles du cahier : app React/Vite séparée (`Décision A`), backend cible `services/api`
(`B`), site Next à sa place (`C`), rôles `CLIENT / CHEF_DE_PROJET / ADMIN / SUPER_ADMIN` conservés (`K`),
RBAC vérifié côté serveur plus tard — le frontend ne fait qu'un filtrage ergonomique (`L` et §28.2),
aucune API admin sous `src/app/api/admin` (`§79.1-1`), le shell n'emprunte aucun composant narratif
public (`§63.2`).

### Arbitrages de session (validés avec le porteur)

| #   | Décision           | Choix                                                                                                                                                     | Raison                                                                                                                                                                                                                  |
| --- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | Périmètre          | Phase 0 + Phase 1                                                                                                                                         | DoD « fondations » complet en un lot cohérent.                                                                                                                                                                          |
| A2  | Thème              | **Clair par défaut + bascule sombre**, `data-theme` sur `<html>`, persistance `localStorage`, premier passage sur `prefers-color-scheme`                  | Demandé par le porteur. AA vérifié dans les deux sens.                                                                                                                                                                  |
| A3  | Implantation       | **App npm indépendante** dans `apps/admin` (dépendances installées localement)                                                                            | `cd apps/admin && npm run dev` seul, CI séparée, aucun risque pour le lockfile Next.                                                                                                                                    |
| A4  | Contrat            | `AdminRepository` **incrémental** : `getSession` / `getDashboard` / `listActivity` dans ce lot                                                            | Une méthode dont aucun écran ne sert est de la surface morte ; le contrat s'étend lot par lot avec ses tests.                                                                                                           |
| A5  | Partage inter-apps | `packages/contracts/` créé dès maintenant, mais **uniquement** pour ce qui est réellement partagé (rôles + permissions)                                   | Le cahier §43 impose une extraction progressive : deux constantes partagées, pas toute la base TypeScript.                                                                                                              |
| A6  | Rôles du site      | `src/shared/constants/roles.ts` **déplacé** vers `packages/contracts/roles.ts` (aucun import existant) et `src/shared/types/index.ts` dérivé de `RoleKey` | Supprime la définition en double des 4 rôles (déjà en divergence : fichier orphelin vs union en dur).                                                                                                                   |
| A7  | Accent unique      | **`steel-encre` `#1a3fa0` en clair, `blueprint` `#22d3ee` en sombre**                                                                                     | Ce ne sont pas des bleus par défaut : ce sont les accents techniques déjà mesurés AA de la marque (`steel-encre` 7,88:1 sur papier). Le cuivre reste la matière de marque (sceau de la sidebar), pas l'accent d'action. |
| A8  | Rayons             | Tokens admin dédiés : champ 8 px, carte 10 px, modale 14 px                                                                                               | Écart assumé au §44 (« réutiliser les rayons ») : la famille reste variée et tokenisée, mais resserrée pour la densité Track A.                                                                                         |
| A9  | Navigation         | Table `navigation.ts` unique, chaque entrée porte `permission` + `disponible`                                                                             | Les modules non livrés s'affichent **désactivés et étiquetés** (jamais un lien mort, jamais un 404).                                                                                                                    |
| A10 | Canvas clair       | **Neutre `#f6f7f9` / surface `#ffffff`**, et non le `paper #f1ece2` du site                                                                               | Le thème ivoire « atelier vivant » est éditorial : sur une grille dense de tableaux, il délave les filets et réduit la hiérarchie perçue. Accent, rayons, typo, focus et surfaces restent repris du site (§44).         |
| A11 | Typographie admin  | **Inter** en corps (déjà la police de corps du site) + **JetBrains Mono** pour la signature « cartouche technique ». Pas de Space Grotesk en display      | Un écran dense n'a pas besoin d'une display ; en revanche la signature exige une mono, déjà présente dans le système du site (`--font-mono`). Deux familles à rôle nommé, pas trois.                                    |
| A12 | Contrat repository | `getSession` et `getDashboard` **seulement**                                                                                                              | `listActivity` était prévu au cadrage : le journal d'activité est déjà un bloc du DTO tableau de bord. Une méthode sans écran serait de la surface morte.                                                               |

---

## 4. Architecture

```text
structura/
├── apps/admin/                      # app indépendante
│   ├── index.html
│   ├── package.json                 # scripts dev/build/test/typecheck/lint
│   ├── tsconfig.json                # strict, propres à l'app
│   ├── vite.config.ts               # @vitejs/plugin-react + tailwind vite plugin
│   ├── vitest.config.ts             # jsdom, setup dédié
│   └── src/
│       ├── main.tsx                 # point d'entrée + thème bootstrap
│       ├── app/
│       │   ├── router.tsx           # table de routes
│       │   └── routes/              # pages (une par module)
│       ├── shell/
│       │   ├── admin-shell.tsx      # grille : sidebar + topbar + fil d'Ariane + sortie
│       │   ├── sidebar.tsx          # expanded / compact / drawer mobile
│       │   ├── topbar.tsx           # recherche, profil, bascule thème
│       │   ├── fil-ariane.tsx
│       │   ├── palette-commandes.tsx
│       │   └── navigation.ts        # structure de nav + permissions + statut lot
│       ├── features/dashboard/      # écran + hooks + états
│       ├── components/etat/         # chargement / vide / erreur / interdit / introuvable
│       ├── components/ui/           # primitives locales (bouton, champ, carte, pastille…)
│       ├── repositories/
│       │   ├── admin-repository.ts  # contrat
│       │   └── mock-admin-repository.ts
│       ├── fixtures/                # données de démonstration (jamais lues par un écran)
│       ├── hooks/                   # useSession, useDashboard, useTheme
│       ├── permissions/             # helpers de filtre ergonomique
│       ├── schemas/                 # Zod
│       ├── types/                   # DTO admin
│       ├── lib/                     # formatage, stockage local sûr
│       └── styles/admin.css         # tokens 3 couches + thèmes
├── packages/contracts/
│   ├── roles.ts                     # ROLES, RoleKey, hiérarchie (déplacé)
│   └── permissions.ts               # PERMISSIONS + matrice + peut()
└── src/…                            # site Next, inchangé hors dérivation RoleKey
```

Chaîne d'accès à la donnée, jamais contournée (cahier §72 règle 4) :

```text
écran → hook → AdminRepository → transport (Mock ici, HTTP en Phase 6)
```

Interdits vérifiés par test statique dans `apps/admin` : import de `@prisma/client`, de `process.env`
côté client, de `src/frontend/**` (vitrine), de `fixtures/**` depuis `features/**` ou `shell/**`.

---

## 5. Contrats

### 5.1 Permissions (`packages/contracts/permissions.ts`)

Clés conformes au §28.1, limitées aux modules du lot + celles déjà déclarées au cahier pour ne pas
réécrire la matrice à chaque lot :

```text
dashboard.read
sections.read · sections.create · sections.update · sections.publish · sections.archive · sections.reorder
categories.read · categories.create · categories.update · categories.move · categories.publish
content.read · content.create · content.update · content.publish · content.archive
media.read · media.upload · media.update · media.delete
plans.read · plans.create · plans.update · plans.publish
leads.read · leads.update · leads.assign
users.read · users.update · users.manageRoles
settings.read · settings.update
audit.read
```

Matrice :

| Rôle             | Permissions                                                                                                     |
| ---------------- | --------------------------------------------------------------------------------------------------------------- |
| `CLIENT`         | aucune → toute l'app est `forbidden` (état explicite, pas un écran blanc)                                       |
| `CHEF_DE_PROJET` | `dashboard.read`, `leads.*` en lecture/mise à jour, `content.read`, `sections.read`, `plans.read`, `audit.read` |
| `ADMIN`          | tout sauf `users.manageRoles`                                                                                   |
| `SUPER_ADMIN`    | tout                                                                                                            |

API : `peut(role, permission)`, `permissionsDu(role)`, `filtreNavigation(role, entrees)`.

Le filtrage navigateur est **ergonomique uniquement** : le backend re-vérifiera (§28.2). Aucune action
n'est rendue « sûre » par une bordure masquée.

### 5.2 Repository

```ts
export interface AdminRepository {
  getSession(): Promise<AdminSession>;
  getDashboard(): Promise<AdminDashboard>;
  listActivity(filtres?: FiltresActivite): Promise<ResultatPage<ActiviteAdmin>>;
}
```

- `MockAdminRepository` : constructeur acceptant `{ session, tableauxDeBord, activite }` → les tests
  injectent un rôle sans fabriquer de faux global.
- Aucune lecture de fixture hors du repository (test statique).
- Erreurs : la promesse rejette avec `ErreurRepository` typée (`code` repris de `src/backend/core/errors.ts` :
  `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `VALIDATION_ERROR`, `INTERNAL`).

### 5.3 DTO principaux

- `AdminSession` : `{ utilisateur: { id, nom, email, role, initiales }, permissions: Permission[] }`
- `AdminDashboard` : `{ compteurs, aTraiter, sectionsModifiees, publicationsRecentes, activite, alertes }`
- `ActiviteAdmin` : `{ id, acteur, action, entite, libelle, date }` — `action` sur un enum fermé
  (`CREATE UPDATE PUBLISH UNPUBLISH ARCHIVE DELETE LOGIN ROLE_CHANGE MEDIA_UPLOAD SETTING_CHANGE`, §37)
- `ResultatPage<T>` : `{ items, total, page, parPage }`
- Tout DTO arrive **validé par Zod** à la frontière du repository : une fixture corrompue casse un test,
  pas un écran.

---

## 6. Shell — shape

### Desktop ≥ 1024 px

```text
┌──────────────┬────────────────────────────────────────────────────────┐
│              │ Topbar : recherche (⌘K) · thème · notifications · profil│
│  SIDEBAR     ├────────────────────────────────────────────────────────┤
│  sceau       │ Fil d'Ariane                                          │
│  ──────      ├────────────────────────────────────────────────────────┤
│  ACCUEIL     │                                                        │
│   Dashboard  │   SORTIE DE ROUTE (Outlet)                             │
│  STRUCTURE   │                                                        │
│   Sections ● │                                                        │
│   Catégories●│                                                        │
│  CONTENU  ●  │                                                        │
│  CATALOGUE ● │                                                        │
│  RELATION ●  │                                                        │
│  OPÉRATIONS ●│                                                        │
│  SYSTÈME  ●  │                                                        │
│  ──────      │                                                        │
│  profil      │                                                        │
└──────────────┴────────────────────────────────────────────────────────┘
  ● = module non livré : entrée désactivée, aria-disabled + « Lot suivant »
```

- Sidebar : `expanded` (248 px) ↔ `compact` (72 px, icônes + tooltip), bascule mémorisée ; sous 1024 px
  elle devient un drawer (focus piégé, `Échap` ferme, focus restitué).
- Palette de commandes : `Ctrl/⌘ + K`, filtre sur les entrées **disponibles et permises**, navigation
  clavier (↑/↓/Entrée), `Échap` ferme et restitue le focus.
- Topbar : un seul contrôle primaire ; profil = nom + rôle + permission count, menu (Radix dropdown).

### Mobile < 1024 px

```text
┌──────────────────────────────────┐
│ ☰  STRUCTURA ADMIN        ⌘K ⋯  │
├──────────────────────────────────┤
│ Fil d'Ariane                    │
│                                  │
│ Cartes empilées (pas de table    │
│ à défilement horizontal)        │
│                                  │
│ [actions primaires collantes]    │
└──────────────────────────────────┘
```

---

## 7. Dashboard — shape et contenu

Orienté **action**, pas analytique décoratif (§14.1).

```text
┌ Vue globale ────────────────────────────────────────────────┐
│ 4 compteurs (tabular-nums) :                                │
│ [Leads nouveaux] [Devis à traiter] [Commandes en attente]  │
│ [Contenus brouillons]                                       │
├ À traiter ────────────────┬ Publications récentes ──────────┤
│ file d'attente prioritaire│ dernière mise en ligne + date   │
├ Sections récemment        │ Alertes système                │
│ modifiées (nom, état, date)│ niveau + action corrective     │
├ Activité administrative ───────────────────────────────────┤
│ acteur · action · entité · horodatage                       │
└─────────────────────────────────────────────────────────────┘
```

Chaque bloc répond à « que dois-je faire maintenant ? » ; sinon il saute.

---

## 8. Écrans et matrice d'états

| Écran                 | Rôle                | default           | loading                                            | empty                                         | error                                        | forbidden                                  | not-found                             |
| --------------------- | ------------------- | ----------------- | -------------------------------------------------- | --------------------------------------------- | -------------------------------------------- | ------------------------------------------ | ------------------------------------- |
| Dashboard             | ADMIN / SUPER_ADMIN | compteurs + files | skeletons calés sur la grille finale, délai 200 ms | bloc vide = raison + 1 action                 | cause + « Réessayer » + ID support           | `403` motivé si rôle sans `dashboard.read` | —                                     |
| Shell (toutes routes) | —                   | grille complète   | —                                                  | —                                             | —                                            | —                                          | route inconnue → état 404 avec retour |
| Palette de commandes  | —                   | liste filtrable   | —                                                  | « Aucune commande » + résultat vide explicite | —                                            | entrée non permise absente de la liste     | —                                     |
| Sidebar / Topbar      | —                   | session chargée   | squelette de session                               | —                                             | repli : « Session indisponible » + Réessayer | nav restreinte aux permissions             | —                                     |

États obligatoires supplémentaires du cahier §33 traités : `saving/saved` et `publishing` arrivent avec
les écrans d'édition (Phase 2) ; `session-expired` et `conflict` arrivent avec l'HTTP (Phase 6) — ils ne
peuvent pas être produits honnêtement par un repository en mémoire. Listés ici comme **non simulés**.

---

## 9. Design system admin (Track A — dense)

**Identité** : dense, calme, lisible, rapide, orienté tâche. Aucun hero, aucun récit, aucune parallaxe,
aucun composant de la vitrine (`§44`, `§63.2`).

**Tokens 3 couches** (`styles/admin.css`) : `primitive → semantic → component`, 7 catégories.

- Couleur — primitives reprises de la palette marque ; sémantiques basculées par `[data-theme]` :
  - clair (décision A10) : canvas `#f6f7f9`, surface `#ffffff`, surface survolée `#eef1f5`, texte `#0e1626`,
    secondaire `#566079`, tertiaire `#78819a` (icônes), filet `#d8dee8`, bordure de composant `#7e879c`,
    accent `steel-encre #1a3fa0`, focus `#1a3fa0` ;
  - sombre : canvas `#0b1220`, surface `#121a2b`, surface survolée `#1a2437`, texte `#e9eefb`,
    secondaire `#a3b0c8`, tertiaire `#7d8aa5`, filet `#27324a`, bordure de composant `#5f6d94`,
    accent `blueprint #22d3ee`, focus `#22d3ee` ;
  - sémantique (densité ≥ 8, autorisée) : `succes / attention / danger` — couleur **fonctionnelle** :
    points de statut et libellés, jamais décoration.
  - **Chaque paire est mesurée, pas estimée** : `src/styles/__tests__/contraste.test.ts` relit les
    valeurs réellement écrites dans `admin.css` et fait échouer le lot si un texte passe sous 4,5:1,
    un composant ou l'anneau de focus sous 3:1 (WCAG 1.4.3 / 1.4.11), dans les **deux** thèmes.
- Typo — Inter corps 14 px UI / 16 px lecture (décision A11), JetBrains Mono pour la signature et
  les identifiants, `tabular-nums` sur tout chiffre aligné.
- Espacement — grille 4/8, densité haute (lignes de table 40 px, champs 36 px).
- Rayons — 8 / 10 / 14 px (décision A8).
- Ombres — **bordures d'un pixel**, pas d'empilement d'ombres décoratives.
- Motion — budgets Track A : couleur/opacité 100-150 ms, petite UI 150-200 ms, drawer/palette 200 ms,
  `transform/opacity` uniquement, `prefers-reduced-motion` honoré, aucune animation de tableau dense.
- Focus — `:focus-visible` cyan/accent visible sur chaque contrôle, cibles ≥ 44 px sous 1024 px.
- Icônes — Lucide uniquement, SVG réels, zéro emoji.
- Sentence case sur tous les libellés ; ALL CAPS réservé aux micro-labels 11-13 px (`tracking-wide`).

**Signature unique** : le **cartouche technique** — chaque écran de données porte un bandeau mono
d'en-tête (`RÉF · STATUT · MAJ`) fileté d'un trait d'accent, repris du vocabulaire blueprint de la
marque. Une seule signature, construite dès ce lot.

---

## 10. Sécurité et robustesse

- Aucun secret, aucune variable d'environnement dans le bundle (test statique sur `import.meta.env`
  limité à `VITE_*` documenté, et interdiction explicite de clés serveur).
- Rendu : texte échappé partout, aucune `dangerouslySetInnerHTML`.
- `localStorage` : uniquement préférences (thème, densité sidebar), jamais de jeton.
- Échappement et validation : toute donnée entre par un schéma Zod avant d'atteindre un écran.
- Confirmation destructive : aucune action destructive dans ce lot (aucune mutation) — le composant de
  confirmation est livré avec le premier bouton de suppression (Phase 2).
- Journal d'audit : aucun endpoint ; le DTO `ActiviteAdmin` est déjà normalisé sur l'enum du §37 pour
  être alimenté sans refonte.

---

## 11. Plan de tests (écrits avant le code)

**Unitaires**

1. `permissions.test.ts` — matrice complète par rôle, `peut()` positif/négatif, `CLIENT` sans aucune
   permission, `SUPER_ADMIN` ⊇ `ADMIN`, filtrage de navigation.
2. `roles.test.ts` — hiérarchie et `hasMinimumRole` (contrat partagé).
3. `schemas.test.ts` — validation des filtres et de la session : valeurs invalides rejetées (page 0,
   tri inconnu, rôle inconnu).
4. `mock-admin-repository.test.ts` — session cohérente avec le rôle, compteurs cohérents avec les
   fixtures, pagination de l'activité, DTO validés par Zod.
5. `use-dashboard.test.ts` — machine d'états `chargement → données | erreur`, « Réessayer » rejoue.
6. `formatage.test.ts` — dates, nombres `tabular`, libellés d'action.
7. `theme.test.ts` — préférence initiale (`prefers-color-scheme`), persistance, bascule.

**Intégration (jsdom)**

8. `shell.test.tsx` — grille desktop, nav filtrée par permission, entrées non livrées désactivées et
   étiquetées, drawer mobile (piège de focus + `Échap` + restitution).
9. `palette-commandes.test.tsx` — ouverture `Ctrl/⌘K`, filtre, ↑↓ Entrée, `Échap`, entrée interdite
   absente.
10. `dashboard.test.tsx` — rendu par défaut, skeleton au chargement, état vide avec action, état erreur
    avec « Réessayer », état `forbidden` pour `CLIENT`.
11. `router.test.tsx` — route inconnue → état 404 avec retour, `aria-current` sur l'entrée active.

**Garde-fous statiques**

12. `interdits.test.ts` — aucun Prisma / secret / import vitrine / lecture directe de fixtures.
13. `regles-admin.test.ts` — aucune valeur de couleur/rayon/durée littérale hors tokens, aucune
    transition `all`, icônes Lucide uniquement.

**Non-régression publique**

14. Suite site complète rejouée (`npx vitest run` à la racine) : 333 tests verts attendus,
    `tsc --noEmit` racine propre, `eslint .` sans nouvelle erreur.

---

## 12. Fichiers racine touchés (et uniquement ceux-ci)

| Fichier                         | Modification                                                        | Justification                                                       |
| ------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `tsconfig.json`                 | `exclude: ["node_modules", "apps/admin"]`                           | Sinon `tsc --noEmit` racine compile l'app Vite avec la config Next. |
| `eslint.config.mjs`             | ignore `apps/admin/**`                                              | CI séparée (cahier §70 : jobs `site` et `admin` distincts).         |
| `package.json`                  | scripts `dev:admin`, `test:admin`, `build:admin`, `typecheck:admin` | Orchestration sans workspace.                                       |
| `.gitignore`                    | `apps/admin/dist/`                                                  | Sortie de build Vite.                                               |
| `src/shared/constants/roles.ts` | déplacé vers `packages/contracts/roles.ts`                          | Fichier orphelin, aucune importation (décision A6).                 |
| `src/shared/types/index.ts`     | `role` dérivé de `RoleKey`                                          | Supprime la seconde définition des 4 rôles.                         |

Aucun fichier de `src/frontend/components/sections/`, `src/frontend/components/signature/` ni
`src/app/(public)/` n'est modifié (cahier §72 règle 2).

---

## 13. Definition of Done du lot

- [ ] `cd apps/admin && npm run dev` démarre et affiche le shell avec fixtures.
- [ ] `npm run build` (admin) produit un bundle de production sans erreur.
- [ ] `npm run test` (admin) : 100 % vert, écrits **avant** l'implémentation.
- [ ] `npm run typecheck` (admin) : zéro erreur, TypeScript strict.
- [ ] `npm run lint` (admin) : zéro erreur.
- [ ] Sidebar expanded/compact/drawer + topbar + fil d'Ariane + palette de commandes fonctionnels.
- [ ] Dashboard complet sur fixtures avec les 6 états de la matrice.
- [ ] Bascule clair/sombre persistante et AA vérifiée dans les deux sens.
- [ ] Aucune page ne lit une fixture directement ; aucun secret embarqué ; aucun accès Prisma client.
- [ ] Clavier et focus complets ; `prefers-reduced-motion` honoré ; contrastes AA mesurés.
- [ ] Tests racine toujours verts ; `tsc` racine propre ; lint racine sans nouvelle erreur.
- [ ] `Progression/etat_backoffice.md` + `evolution_backoffice.md` à jour, Annexe C du cahier complétée.

---

## 14. Ordre d'exécution

```text
01. Baseline : suite racine + tsc + lint (mesure de non-régression)      FAIT
02. packages/contracts : roles + permissions + tests                     FAIT
03. Squelette apps/admin (Vite, TS strict, Tailwind, thèmes) + scripts   FAIT
04. Types + schémas Zod + tests                                          FAIT
05. AdminRepository + Mock + fixtures + tests                            FAIT
06. Hooks (ressource, session, dashboard, thème) + tests                 FAIT
07. Tokens des deux thèmes + primitives ui/ + états non-happy + tests    FAIT
08. Shell (sidebar, topbar, fil d'Ariane, palette, tiroir) + tests       FAIT
09. Dashboard + routeur + points d'entrée + tests                        FAIT
10. Garde-fous statiques + tests                                         FAIT
11. Vérifications croisées (admin + site)                                 FAIT
12. Documentation : état, évolution, Annexe C du cahier                  FAIT
13. Revue visuelle desktop et mobile                                     RESTE
```

La ligne 13 est la seule restante : elle demande un navigateur, absent de la
session. La checklist à exécuter est dans `Progression/etat_backoffice.md` §5.

---

## 15. Mesures du lot

| Mesure                       | Valeur                                           |
| ---------------------------- | ------------------------------------------------ |
| Tests admin                  | 173 (29 fichiers)                                |
| Tests racine                 | 349 (74 fichiers)                                |
| Contrats partagés            | 15 tests                                         |
| Garde-fous statiques         | 9 règles                                         |
| Paires de contraste mesurées | 22 par thème, 44 au total                        |
| Build admin                  | 21 kB CSS (5,3 kB gzip), 452 kB JS (141 kB gzip) |
| Vulnérabilités npm           | 0                                                |

Écarts au cahier : voir `docs/Guide/STRUCTURA_BACKOFFICE_IMPLEMENTATION.md`,
Annexe C.2 — ils sont écrits, pas implicites.

---

# Phase 2 — Sections + Catégories (lot cœur du produit)

## 16. Cadrage de la phase

Le cahier (§54) fait de cette phase le cœur fonctionnel. État réel constaté dans
`prisma/schema.prisma` :

| Modèle          | État                                                             | Conséquence                                                                                |
| --------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `SectionMetier` | **absent** (32 modèles, aucun)                                   | création de modèle + migration                                                             |
| `Categorie`     | présent mais minimal : `id`, `nom` unique, `slug` unique, `type` | il manque `sectionId`, `parentId`, `ordre`, `actif`, `publie`, `menu`, et toute hiérarchie |

### Frontend d'abord, backend ensuite

Le cahier demande « sans modification de code du site public ». C'est une
propriété d'**architecture**, pas une étape : elle s'obtient en isolant la
projection côté serveur. Conformément à la règle du projet — le frontend avant
le backend — la phase se découpe ainsi :

| Lot    | Contenu                                                                                                                         | Dépense        |
| ------ | ------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| **2A** | Front des sections : lecture dense, publication, activation, réordonnancement — écran, règles métier, contrat repository, tests | admin          |
| **2B** | Création et édition d'une section (deux colonnes, aperçu public, onglets)                                                       | admin          |
| **2C** | Front des catégories : arbre, profondeur limitée, règles de publication                                                         | admin          |
| **2D** | `SectionMetier` + migration additive de `Categorie` (§6.2, cycle A→H)                                                           | base           |
| **2E** | Projection de navigation publique + dépôt HTTP + suppression du fallback statique (§11.2)                                       | serveur + site |

Le critère de réussite du §54 ne sera **atteignable qu'en 2E**. Tant qu'elle
n'est pas faite, aucun écran ne prétend publier « pour de vrai » : le dépôt
mock rend ses changements en mémoire et l'interface l'annonce.

### Décisions de cadrage

| #   | Décision                                                                                 | Raison                                                                                                                            |
| --- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| B1  | Compteurs `nbCategories` / `nbContenus` dans le DTO admin                                | Le tableau §15.1 les affiche ; les calculer côté client obligerait à charger toutes les catégories.                               |
| B2  | `reorderSections` reçoit **l'ordre complet**, jamais un déplacement unitaire             | §11.3 : le serveur réécrit les positions dans une transaction. Le contrat ne doit pas permettre un état intermédiaire incohérent. |
| B3  | Réordonnancement refusé si le payload ne contient pas exactement les identifiants connus | Échec par défaut : un réordonnancement partiel laisserait deux sections à la même position.                                       |
| B4  | Le code technique est généré à la création puis **verrouillé**                           | §15.2 : `code` est l'identité technique stable, elle ne doit pas suivre un renommage.                                             |
| B5  | Profondeur d'arbre limitée à 3 niveaux côté interface                                    | §6.2 : le modèle reste récursif, l'interface ne doit pas laisser créer une forêt illisible.                                       |
| B6  | Confirmation explicite avant dépublication                                               | Une dépublication retire une page du site public : conséquence énoncée avant action, jamais de mutation silencieuse.              |

## 17. Lot 2A — Front des sections

### Contrat repository (ajouté avec l'écran qui le consomme)

```text
listSections()                        : SectionMetier[]        triée par ordre
publishSection(id)                    : SectionMetier
unpublishSection(id)                  : SectionMetier
setSectionActive(id, actif)           : SectionMetier
reorderSections(ordreComplet)         : SectionMetier[]
```

Toutes ré-validées à la frontière : une réponse de transport ne passe jamais
sans passer les schémas Zod.

### Règles métier pures, testées sans interface

```text
slugValide(slug)          : URL-safe, minuscules, non vide, borné
peutPublierSection(s)     : nom + slug valide + code + non archivée
ordreEstComplet(ordre, connus) : ensemble exact, sans doublon
```

### Colonne de la table dense (§15.1)

```text
Ordre | Section | Statut | Navigation | Catégories | Contenus | Dernière modification | Actions
```

- `Statut` = publié / brouillon, écrit en toutes lettres, jamais par la couleur seule.
- `Navigation` = oui / non, avec la raison quand le backend la refuse (§11.2).
- Actions disponibles selon la permission de l'opérateur : un rôle qui ne peut
  pas publier ne voit pas le bouton, pas un bouton qui échoue en 403.

### Matrice d'états de l'écran

| État         | Rendu                                                                       |
| ------------ | --------------------------------------------------------------------------- |
| chargement   | squelettes alignés sur les lignes du tableau                                |
| succès       | table dense, une ligne par section, ordre d'affichage                       |
| vide         | « Aucune section » + raison, **sans action** (voir ci-dessous)              |
| erreur       | cause + relance                                                             |
| interdit     | page de permissions motivée, **sans bouton Réessayer**                      |
| confirmation | boîte de confirmation avant dépublication ou archivage, conséquence énoncée |

Un écran vide qui proposerait « Créer une section » avant que l'écran de
création (2B) n'existe serait un mensonge de plus : le vide dit ce qui manque
et pourquoi il n'y a rien à cliquer.
| erreur | cause + relance |
| interdit | page de permissions motivée |
| confirmation | boîte de confirmation avant dépublication, avec conséquence |

## 18. Tests du lot 2A

```text
Unitaires
  slug valide / invalide (accents, espaces, tirets, longueur, vide)
  peutPublier : chaque cas de refus, nommément
  ordre complet : refus d'un ordre partiel, dupliqué, inconnu
  schémas : DTO section, refus d'un code vide, d'un slug invalide, compteurs négatifs

Composants
  table dense : en-têtes, ordre des lignes, chiffres tabulaires
  action absente quand la permission manque — testée, pas supposée
  badge de statut écrit en toutes lettres

Écran
  chargement → données, données → ligne publiée, refus → page de permissions
  dépublication : confirmation, puis refus explicite en cas d'échec
  réordonnancement : refus d'un ordre partiel remonté à l'opérateur
  garde-fous : aucun accès direct aux fixtures, aucun `fetch` dans l'écran

Intégration
  suite racine intacte, tsc et lint des deux côtés
```

## 19. Lot 2A — livré : décisions prises pendant l'implémentation

| #   | Décision                                                                                                                        | Raison                                                                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B7  | Toute mutation écrit **la réponse du service** dans la liste affichée                                                           | Affichage optimiste interdit : une ligne ne dit « publiée » que si le service l'a dit. Et pas de relecture complète après chaque clic, qui ferait clignoter la file de travail.               |
| B8  | Les actions non permises ne sont pas rendues ; la colonne « Actions » disparaît si aucune capacité                              | Un bouton qui échoue en 403 apprend à ne plus croire aux boutons. Une colonne vide de toute action n'a pas lieu d'être.                                                                       |
| B9  | Réordonnancement par commandes « Monter » / « Descendre », pas de glisser-déposer dans ce lot                                   | Un glisser-déposer seul est inaccessible au clavier. Les commandes livrées rendent la fonction utilisable par tous ; le glisser-déposer viendra **en plus**, jamais à la place.               |
| B10 | Une seule région `aria-live` par écran : chargement, résultat d'action et refus y passent                                       | Deux régions concurrentes se coupent la parole au lecteur d'écran. La région est montée avant le premier message, sinon aucun n'est annoncé.                                                  |
| B11 | Le refus de lecture est produit par l'écran, sans appeler le service                                                            | Un rôle sans `sections.read` n'obtiendrait qu'un 403 en échange d'un aller-retour. L'état produit est celui de la machine commune, donc identique à un refus venu du serveur en Phase 6.      |
| B12 | Un refus métier (`VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`) affiche **la phrase du service** ; une panne affiche le catalogue | C'est le service qui sait pourquoi il refuse (« cette section est archivée »), et sa phrase est la seule qui débloque la situation. Un code de transport, lui, n'a rien à dire à l'opérateur. |
| B13 | Garde-fou : tout utilitaire de couleur ou d'ombre employé doit exister dans le pont de thème                                    | Tailwind ignore en silence un jeton absent : `bg-overlay` ne produisait aucune règle et le voile des couches modales restait invisible. Le test transforme une panne muette en échec.         |

### Mesures du lot 2A

| Mesure                            | Valeur                    |
| --------------------------------- | ------------------------- |
| Tests admin                       | 244 (35 fichiers)         |
| Tests ajoutés par le lot          | 71                        |
| Suite racine                      | 349, inchangée            |
| Règles statiques (garde-fous)     | 11 (9 + 2 sur les jetons) |
| `tsc` et ESLint, admin et racine  | 0 erreur                  |
| Défauts réels trouvés et corrigés | 3 (voir `evolution`)      |

### Reste à faire dans la phase

- **2B** : création et édition d'une section (deux colonnes, aperçu public, onglets) — les actions « Modifier » et « Prévisualiser » du §15.1 en dépendent.

### Lot 2B — Début des travaux

| Tâche                                     | Statut              | Fichiers/Notes                                                            |
| ----------------------------------------- | ------------------- | ------------------------------------------------------------------------- |
| Mise à jour du plan                       | **Fait 2026-10-17** | `plan_backoffice.md` §20 enrichi (reprise TDD + premium épuré)            |
| Garde-fou `outline-offset-*`              | **Fait**            | Exemption déjà présente dans `interdits.test.ts` §NON_COULEUR_PAR_PREFIXE |
| Tests : `formulaire-section.test.tsx`     | **Fait 2026-10-17** | 12 tests : conversions pures + rendu 2 colonnes + aperçu vivant           |
| Tests : `ecran-section-nouvelle.test.tsx` | **Fait 2026-10-17** | 4 tests : ordre proposé, garde `sections.create`, brouillon, CONFLICT     |
| Tests : `ecran-section-edition.test.tsx`  | **Fait 2026-10-17** | 4 tests : pré-rempli + code figé, introuvable, save, dirty-confirm        |
| Formulaire : `formulaire-section.tsx`     | **Fait 2026-10-17** | `Champ`/`Zone`/`Case`, `erreursSaisie` par champ, colonne APERÇU          |
| Valeurs : `valeurs-formulaire-section.ts` | **Fait 2026-10-17** | Conversions pures + `apercuDepuisValeurs`, adresse proposée non imposée   |
| Écrans : `ecran-section-nouvelle.tsx`     | **Fait 2026-10-17** | Permission `sections.create`, `ordreSuivant`, retour liste                |
| Écrans : `ecran-section-edition.tsx`      | **Fait 2026-10-17** | Lecture via `listSections`, code figé affiché, confirmation si modifié    |
| Liste : `table-sections.tsx`              | **Fait 2026-10-17** | Bouton « Nouvelle section » absolu, action « Modifier » par ligne         |
| Capacités : `capacites.ts`                | **Fait 2026-10-17** | `lire`, `creer`, `modifier` dérivés du contrat partagé                    |
| Nettoyage                                 | **Fait 2026-10-17** | `use-sections-liste.ts` supprimé, `getSection` hors contrat retiré        |
| Mise à jour du routeur                    | **Fait**            | Routes `/nouvelle` et `/:sectionId` déjà montées, conservées              |
| Vérifications lot 2B                      | **Fait 2026-10-17** | 317 tests verts (40 fichiers), tsc 0, eslint 0, build 0                   |

**Objectif du lot** : Permettre la création et l'édition d'une section métier via un formulaire en deux colonnes (identité à gauche, aperçu public à droite), avec validation avant envoi et retour visuel immédiat des erreurs.

- **2C** : arbre des catégories.
- **2D** : `SectionMetier` + migration additive de `Categorie`.
- **2E** : projection de navigation publique + dépôt HTTP.

## 20. Lot 2B — création et édition d'une section

### Périmètre livré

| Surface            | Route                            | Contenu                                                          |
| ------------------ | -------------------------------- | ---------------------------------------------------------------- |
| Création           | `/structure/sections/nouvelle`   | Deux colonnes : identité / aperçu public                         |
| Édition            | `/structure/sections/:sectionId` | Mêmes colonnes, onglet « Général » (le seul qui ait un contenu)  |
| Liste des sections | `/structure/sections`            | Action « Modifier » par ligne ; l'écran vide propose la création |
| Contrat            | `AdminRepository`                | `createSection(saisie)`, `updateSection(id, saisie)`             |

### Champs réellement livrés

| Champ                    | Règle                                                                             |
| ------------------------ | --------------------------------------------------------------------------------- |
| Nom                      | Requis, 2 à 80 caractères                                                         |
| Code                     | Généré depuis le nom (majuscules, sans accent, `_`), affiché, **jamais éditable** |
| Slug                     | Proposé depuis le nom, éditable, kebab-case, unique                               |
| Résumé                   | Optionnel, une phrase, 1 à 200 caractères                                         |
| Description              | Optionnel, texte long                                                             |
| Ordre                    | Entier ≥ 0, proposé à `max + 1`                                                   |
| Afficher dans navigation | Case à cocher, cochée par défaut                                                  |

### Ce qui est volontairement absent, et pourquoi

| Élément                                               | Raison                                                                                                                                                                                                                    |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Couverture                                            | Elle se choisit dans la médiathèque, qui n'existe pas encore (Phase 3). Un champ d'identifiant média serait inutilisable.                                                                                                 |
| Template, thème                                       | Le cahier §6.1 les déclare `String?` **sans définir de valeurs de référence**. Une liste fermée serait inventée ; un champ libre produirait un repli silencieux sur le site. Reporté à la phase qui les rend observables. |
| Onglets Catégories, Contenus, Médias, SEO, Historique | Ce sont les modules de 2C et 3. Sept onglets dont cinq vides seraient une promesse non tenue ; l'onglet apparaît avec son contenu.                                                                                        |
| Action « Prévisualiser » de la liste                  | Elle ouvre la page publique d'une section non publiée : impossible avant la projection serveur (2E). L'aperçu de l'écran d'édition occupe la place.                                                                       |

### Décisions

| #   | Décision                                                                                          | Raison                                                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1  | Le code est généré depuis le nom à la création, puis figé                                         | Identité technique stable (§6.1) : renommer ne casse pas les liens. En édition il est affiché désactivé, pas caché — un champ qui disparaît se cherche. |
| C2  | Le slug est proposé depuis le nom mais reste éditable, et son unicité est vérifiée par le service | L'unicité n'est pas une règle de formulaire : deux opérateurs peuvent créer le même slug en même temps. Le service renvoie `CONFLICT`.                  |
| C3  | La création ne publie **jamais** : elle crée un brouillon                                         | Publier met une page en ligne. C'est un geste délibéré depuis la liste, avec confirmation — jamais un effet de bord d'un formulaire.                    |
| C4  | L'ordre est proposé à `max + 1` et modifiable                                                     | Une nouvelle section se place à la fin par défaut ; forcer un rang existant obligerait à réordonner mentalement toute la file.                          |
| C5  | Le formulaire refuse localement ce que le service refuserait, mais le service reste l'autorité    | Les mêmes règles de domaine servent les deux : une règle écrite deux fois finit par diverger.                                                           |
| C6  | L'aperçu est rendu depuis la donnée réelle (nom, résumé, route, navigation)                       | Un aperçu décoratif qui ne correspond pas à ce que le site affichera est pire que pas d'aperçu.                                                         |
| C7  | En édition, quitter avec des modifications non enregistrées demande confirmation                  | Perdre un texte long parce qu'on a cliqué sur « Retour » n'est pas réparable.                                                                           |

### Tests prévus

```text
domaine  : codeDepuisNom (accents, espaces, ponctuation, longueur, vide)
           slugDepuisNom (accents, apostrophes, tirets multiples, casse)
           raisonRefusSaisie (nom vide, slug invalide, résumé trop long, ordre négatif)
schémas  : DTO de saisie création (code requis) / modification (code absent),
           refus d'un résumé vide vs absent, bornes de longueur
dépôt    : création -> brouillon, ordre max + 1, code et slug uniques (CONFLICT),
           modification -> misAJourLe avancé, code inchangé malgré une saisie
écran    : chargement, préremplissage en édition, aperçu vivant,
           refus de validation local, CONFLICT de slug remonté,
           enregistrement -> annonce + retour à la liste, permissions,
           confirmation avant de quitter un formulaire modifié
```
