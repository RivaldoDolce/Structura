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
| Tauri                                                                                      | Phases 8/9 ; cible **desktop uniquement**, jamais déployée sur le web.                                                     |
| Migration Prisma (`SectionMetier`, `Categorie` hiérarchique, `MediaAsset`, `ContentEntry`) | Phase 2+. Aucune modification de schéma dans ce lot.                                                                       |

---

## 3. Décisions verrouillées

Reprises telles quelles du cahier : app React/Vite séparée (`Décision A`), backend cible `services/api`
(`B`), site Next à sa place (`C`), rôles `CLIENT / CHEF_DE_PROJET / ADMIN / SUPER_ADMIN` conservés (`K`),
RBAC vérifié côté serveur plus tard — le frontend ne fait qu'un filtrage ergonomique (`L` et §28.2),
aucune API admin sous `src/app/api/admin` (`§79.1-1`), le shell n'emprunte aucun composant narratif
public (`§63.2`).

### Arbitrages de session (validés avec le porteur)

| #   | Décision           | Choix                                                                                                                                                                                                                                                                                                                                                                  | Raison                                                                                                                                                                                                                                                                                 |
| --- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | Périmètre          | Phase 0 + Phase 1                                                                                                                                                                                                                                                                                                                                                      | DoD « fondations » complet en un lot cohérent.                                                                                                                                                                                                                                         |
| A2  | Thème              | **Clair par défaut + bascule sombre**, `data-theme` sur `<html>`, persistance `localStorage`, premier passage sur `prefers-color-scheme`                                                                                                                                                                                                                               | Demandé par le porteur. AA vérifié dans les deux sens.                                                                                                                                                                                                                                 |
| A3  | Implantation       | **App npm indépendante** dans `apps/admin` (dépendances installées localement)                                                                                                                                                                                                                                                                                         | `cd apps/admin && npm run dev` seul, CI séparée, aucun risque pour le lockfile Next.                                                                                                                                                                                                   |
| A4  | Contrat            | `AdminRepository` **incrémental** : `getSession` / `getDashboard` / `listActivity` dans ce lot                                                                                                                                                                                                                                                                         | Une méthode dont aucun écran ne sert est de la surface morte ; le contrat s'étend lot par lot avec ses tests.                                                                                                                                                                          |
| A5  | Partage inter-apps | `packages/contracts/` créé dès maintenant, mais **uniquement** pour ce qui est réellement partagé (rôles + permissions)                                                                                                                                                                                                                                                | Le cahier §43 impose une extraction progressive : deux constantes partagées, pas toute la base TypeScript.                                                                                                                                                                             |
| A6  | Rôles du site      | `src/shared/constants/roles.ts` **déplacé** vers `packages/contracts/roles.ts` (aucun import existant) et `src/shared/types/index.ts` dérivé de `RoleKey`                                                                                                                                                                                                              | Supprime la définition en double des 4 rôles (déjà en divergence : fichier orphelin vs union en dur).                                                                                                                                                                                  |
| A7  | Accent unique      | **`steel-encre` `#1a3fa0` en clair, `blueprint` `#22d3ee` en sombre**                                                                                                                                                                                                                                                                                                  | Ce ne sont pas des bleus par défaut : ce sont les accents techniques déjà mesurés AA de la marque (`steel-encre` 7,88:1 sur papier). Le cuivre reste la matière de marque (sceau de la sidebar), pas l'accent d'action.                                                                |
| A8  | Rayons             | Tokens admin dédiés : champ 8 px, carte 10 px, modale 14 px                                                                                                                                                                                                                                                                                                            | Écart assumé au §44 (« réutiliser les rayons ») : la famille reste variée et tokenisée, mais resserrée pour la densité Track A.                                                                                                                                                        |
| A9  | Navigation         | Table `navigation.ts` unique, chaque entrée porte `permission` + `disponible`                                                                                                                                                                                                                                                                                          | Les modules non livrés s'affichent **désactivés et étiquetés** (jamais un lien mort, jamais un 404).                                                                                                                                                                                   |
| A10 | Canvas clair       | **Neutre `#f6f7f9` / surface `#ffffff`**, et non le `paper #f1ece2` du site                                                                                                                                                                                                                                                                                            | Le thème ivoire « atelier vivant » est éditorial : sur une grille dense de tableaux, il délave les filets et réduit la hiérarchie perçue. Accent, rayons, typo, focus et surfaces restent repris du site (§44).                                                                        |
| A11 | Typographie admin  | **Inter** en corps (déjà la police de corps du site) + **JetBrains Mono** pour la signature « cartouche technique ». Pas de Space Grotesk en display                                                                                                                                                                                                                   | Un écran dense n'a pas besoin d'une display ; en revanche la signature exige une mono, déjà présente dans le système du site (`--font-mono`). Deux familles à rôle nommé, pas trois.                                                                                                   |
| A12 | Contrat repository | `getSession` et `getDashboard` **seulement**                                                                                                                                                                                                                                                                                                                           | `listActivity` était prévu au cadrage : le journal d'activité est déjà un bloc du DTO tableau de bord. Une méthode sans écran serait de la surface morte.                                                                                                                              |
| A13 | Distribution       | **Application desktop Tauri uniquement**, jamais hébergée par le site public ; le binaire appelle l'API en HTTPS                                                                                                                                                                                                                                                       | L'admin n'est pas une route du site Next et son bundle n'est jamais publié par Netlify. Le futur serveur API reste le seul composant exposé ; il refuse toute origine non autorisée et vérifie le RBAC côté serveur. Le client Tauri utilisera un jeton, pas le cookie de session web. |
| A37 | Mobile             | **UX native, pas un desktop plié** : barre d'onglets fixe (quatre destinations les plus fréquentes + « Plus » ouvrant le tiroir complet), bandeau d'application avec titre de l'écran, cibles tactiles 44 px, fil d'Ariane réservé au desktop, respiration basse pour que rien ne recouvre la dernière ligne, et listes en **cartes** là où le desktop a des tableaux. |

### Distribution desktop (Tauri) — contrainte planifiée, non implémentée

Cette cible est actée mais **aucun code Tauri n'est ajouté dans le lot courant**. Elle conditionne les phases 8 et 9 :

- `apps/admin` reste la source Vite/React ; la coque `apps/admin/src-tauri/` sera ajoutée en phase 8, jamais publiée sur le web.
- Aucune route `/admin`, aucun build `apps/admin/dist` et aucun binaire ne doit être exposé par Netlify ou par le site Next. Le site public et son API restent les seuls composants en ligne.
- Le binaire Tauri appelle l'API en HTTPS. C'est un client public : aucun secret n'est embarqué ; l'authentification utilise un jeton courte durée et un refresh token conservé dans le trousseau du système.
- Le serveur applique le RBAC, la validation et l'audit ; le filtrage de permissions côté interface reste ergonomique et ne fait jamais autorité.
- Les origines Tauri autorisées sont explicites (ou les appels passent par le client HTTP natif) ; aucun cookie de session web n'est utilisé par l'admin.
- La distribution se fait par installateurs signés et mises à jour signées, pas par une URL publique.

---

## 4. Architecture

```text
structura/
├── apps/admin/                      # app indépendante
│   ├── src-tauri/ # coque bureau (phase 8), jamais publiée sur le web
│ ├── index.html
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

### Lot 2C — Arbre des catégories par section (à faire, TDD d'abord)

Architecture retenue avec l'opérateur : **arbre par section**, fidèle au
cahier §16 — route `/structure/sections/:sectionId/categories`, sélecteur
de section en tête d'écran, entrée « Catégories » de la navigation globale
redirigée vers la première section lue.

| Tâche                                             | Statut            | Fichiers/Notes                                                             |
| ------------------------------------------------- | ----------------- | -------------------------------------------------------------------------- |
| Mise à jour du plan                               | **En cours**      | `plan_backoffice.md` § présent                                             |
| Schémas : `schemas/categorie.ts`                  | À faire (d'abord) | `Categorie`, `SaisieCategorie`, `SaisieCreationCategorie`, tests Zod       |
| Domaine : `domaine/categories.ts`                 | À faire           | Arbre pur, cycle interdit, profondeur max 2, `erreursSaisie` par champ     |
| Magasin : `repositories/categories-en-memoire.ts` | À faire           | Unicités slug/position par parent, REFUSE archivée, tests                  |
| Contrat : `admin-repository.ts`                   | À étendre         | `listCategories`, `create/move/publish…`, avec l'écran qui les consomme    |
| Fixtures : `fixtures/categories.ts`               | À faire           | Arbre de démo par section (3 + 2 + 0), lues par le mock uniquement         |
| Écran : `features/categories/`                    | À faire           | Arbre premium, création, déplacement, publication, garde `categories.read` |
| Navigation + routeur                              | À faire           | Route `:sectionId/categories`, entrée globale redirigée                    |
| Vérifications lot 2C                              | À faire           | Tests verts, tsc 0, eslint 0, build vert, docs à jour                      |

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

---

# Phase 3 — Media & Content Engine

## 20. Cadrage de la phase 3

La Phase 3 installe la gestion des actifs multimédias et des contenus éditoriaux génériques :

1. **Lot 3A — Médiathèque (`/contenu/medias`)** :
   - DTO et schéma `MediaAsset` conformes aux spécifications du cahier (§7) : `id`, `storageKey`, `publicUrl`, `nomFichier`, `mimeType`, `tailleOctets`, `largeur`, `hauteur`, `altText`, `titre`, `legende`, `dossier`, `pointFocalX`, `pointFocalY`, `statut` (`PENDING`, `READY`, `ARCHIVED`).
   - Règles métier pures : validation des types MIME autorisés (images JPEG/PNG/WebP/AVIF/SVG, documents PDF), limites de taille (10 Mo pour images, 25 Mo pour documents), formatage lisible de la taille (`formatOctets`), validation des points focaux (pourcentages normalisés entre 0 et 1).
   - Magasin en mémoire (`MockAdminRepository`) étendu : `listMedias(filtres)`, `getMedia(id)`, `uploadMedia(saisie)`, `updateMedia(id, saisie)`, `deleteMedia(id)`.
   - Écran Médiathèque dense :
     - Cartouche technique : total médias, quota consommé, formats supportés.
     - Barre de filtre : recherche textuelle par nom/altText, filtre par dossier, filtre par type MIME (Tous, Images, Documents).
     - Grille d'actifs avec cartes compactes : miniature optimisée, nom, dimensions, taille, badge statut, point focal visuel.
     - Tiroir d'upload accessible (drag & drop accessible, sélection multiple ou unitaire, saisie obligatoire de texte alternatif pour l'accessibilité RGAA, indication de dossier).
     - Modale d'édition des métadonnées (titre, alt, légende, ajustement point focal X/Y).
     - Confirmation de suppression protégeant contre la suppression accidentelle.

2. **Lot 3B — Moteur de contenus génériques (`/contenus`)** :
   - DTO et schéma `ContentEntry` conformes au cahier (§8).
   - Typologie fermée : `PRESENTATION`, `SERVICE`, `ARTICLE`, `GALERIE`, `RICH_TEXT`, `FAQ`, `TEMOIGNAGE`.
   - Table dense avec filtres par section, catégorie et statut (BROUILLON, PUBLIE, ARCHIVE).
   - Formulaire d'édition à deux colonnes avec aperçu en temps réel et sélecteur de média intégré relié à la médiathèque.

3. **Lot 3C — Portfolio (`/contenu/portfolio`)** :
   - DTO `ProjetPortfolio`, invariants de publication et archivage doux.
   - Liste filtrable, création et édition, couverture et galerie ordonnée, contenus associés.
   - Permissions `portfolio.*`, navigation et palette filtrées ; le chef de projet reste en lecture.

---

# Phase 3 — Médiathèque (lot 3A)

## 21. Cadrage du lot

Premier écran de la Phase 3 : la médiathèque (`/contenu/medias`). C'est la
source canonique des médias administrables (cahier §7 et §19), et la
dépendance directe du lot 3B (couverture d'un contenu) comme du lot 2B
(couverture d'une section, refusée faute de médiathèque).

### Ce que le lot livre, et ce qu'il ne prétend pas

| Livré                                                                                    | Non livré, et pourquoi                                                                                                                     |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| DTO `MediaAsset`, schémas Zod d'import et d'édition                                      | Upload signé R2, `PENDING → READY` par le serveur : c'est la Phase 6 (§19), il n'existe aucun stockage à qui parler.                       |
| Règles métier pures : types MIME, limites de taille, formatage, point focal, alt requis  | Suppression physique : réservée à `SUPER_ADMIN` après vérification d'usage (§38) ; ici la suppression est douce.                           |
| Magasin en mémoire + contrat `AdminRepository` étendu                                    | Variantes optimisées, `blurDataUrl`, checksum : produits par le pipeline média serveur.                                                    |
| Écran dense : cartouche, filtres profonds, grille, tiroir d'import, édition, suppression | Sélecteur de média réutilisable (« media-picker ») : il arrive avec l'écran qui l'ouvre (3B), pas avec une décoration d'avance.            |
| Aperçu réel des images de démonstration                                                  | Aperçu d'un fichier fraîchement importé : le fichier n'existe que dans la session ; la carte le dit par sa planche technique, sans mentir. |

### Décisions verrouillées

| #   | Décision                                                                                                    | Raison                                                                                                                                                                                         |
| --- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1  | Import **par lot atomique** : un fichier refusé refuse le lot entier, en le nommant                         | Un import à moitié réussi laisse l'opérateur devant une grille qui ne correspond pas à ce qu'il a déposé. Même logique que `reorderSections` (B2).                                             |
| M2  | Texte alternatif **obligatoire pour une image**, facultatif pour un document                                | RGAA : une image informative sans alternative est un défaut, pas une préférence. Le champ est pré-rempli depuis le nom du fichier et reste éditable — une proposition n'est pas une invention. |
| M3  | Les dimensions sont **lues réellement** (décodage de l'image), `null` pour un document                      | Une dimension inventée se propagerait jusqu'au site public. Le document n'a pas de dimension intrinsèque : `null` est un état, pas un trou.                                                    |
| M4  | Filtres **dans l'URL** (recherche, type, dossier)                                                           | Un filtre non partageable oblige à rejouer un tri à la main à chaque visite (deep link, §Track A).                                                                                             |
| M5  | Vide filtré **distinct** du vide global                                                                     | « Aucun média » et « aucun média ne correspond à ce filtre » n'appellent pas la même action : importer contre réinitialiser.                                                                   |
| M6  | La suppression est un **archivage doux**, refusé tant que le média est utilisé, avec le compte              | Le back-office doit savoir où un fichier est utilisé avant de le retirer (§38) ; un refus sec sans nombre ne se vérifie pas.                                                                   |
| M7  | Le **cartouche technique** est construit ici et devient la signature des écrans de données                  | Le plan §9 l'annonce depuis le premier lot et il n'existait pas. Il est extrait en `components/ui/cartouche.tsx` : une seule signature, réutilisable, jamais dupliquée.                        |
| M8  | Aucune action destructive sans confirmation, aucune confirmation sur une action réversible                  | §20 du pack : la conséquence est énoncée, la portée chiffrée. Archiver un média se confirme ; enregistrer une légende ne se confirme pas.                                                      |
| M9  | Les jeux de démonstration sont des **photos réelles du site**, copiées dans `apps/admin/public/demo-medias` | Une grille de rectangles gris ne dit rien de la densité, du cadrage ni du point focal. Ce sont des actifs de démonstration (README dédié), remplacés par le stockage réel en Phase 6.          |
| M10 | Ordre d'affichage fixe : import le plus récent d'abord, nom en départage                                    | Une grille qui se réordonne à chaque visite oblige l'opérateur à relire toute la page (même règle que la file du tableau de bord).                                                             |

### Architecture des fichiers

```text
apps/admin/src/
├── domaine/media.ts                      # règles pures : types, tailles, format, point focal
├── schemas/media.ts                      # DTO + saisies Zod
├── repositories/medias-en-memoire.ts     # magasin + refus (erreurs typées)
├── fixtures/medias.ts                    # actifs de démonstration (lus par le seul mock)
├── public/demo-medias/                   # photos réelles de démonstration + README
└── features/medias/
    ├── ecran-medias.tsx                  # écran : cartouche, filtres, grille, états
    ├── barre-filtres.tsx                 # recherche + type + dossier, écrits dans l'URL
    ├── grille-medias.tsx                 # grille + squelettes + cartes
    ├── carte-media.tsx                   # carte : vignette, métadonnées, actions
    ├── vignette-media.tsx                # image ou planche technique (sans URL)
    ├── tiroir-import.tsx                 # dépôt de fichiers, alt obligatoire
    ├── dialogue-edition-media.tsx        # métadonnées + point focal
    ├── use-medias-ecran.ts               # machine d'états + actions
    ├── capacites.ts                      # media.read / upload / update / delete
    ├── filtres-url.ts                    # lecture/écriture des filtres (pur, testé)
    └── preparation-import.ts             # fichier déposé → saisie validée (pur, testé)
```

Aucune couleur, aucun rayon, aucune durée hors jetons : la planche technique
et la grille se composent avec `surface-2`, `ligne`, `bordure` et `accent`.

### Contrat repository (ajouté avec l'écran qui le consomme)

```text
listMedias(filtres?)          : MediaAsset[]
importMedias(saisies)         : MediaAsset[]   (lot atomique)
updateMedia(id, saisie)       : MediaAsset
archiveMedia(id)              : MediaAsset
```

### Matrice d'états de l'écran

| État         | Rendu                                                                    |
| ------------ | ------------------------------------------------------------------------ |
| chargement   | squelettes de cartes calés sur la grille finale                          |
| succès       | cartouche + filtres + grille                                             |
| vide global  | « Aucun média » + raison + action « Importer des fichiers » (si permise) |
| vide filtré  | « Aucun média ne correspond » + « Réinitialiser les filtres »            |
| erreur       | cause + « Réessayer »                                                    |
| interdit     | page de permissions motivée, sans bouton Réessayer                       |
| import       | tiroir accessible : dépôt, contrôle fichier par fichier, refus nommés    |
| confirmation | archivage : conséquence, nombre d'utilisations, sortie possible          |

### Plan de tests (écrits d'abord)

```text
Domaine     : MIME autorisés/refusés, taille par nature, formatage d'octets,
              libellé de format, point focal borné, alt requis, refus d'archivage
Schémas     : DTO (statut inconnu, taille négative, focal hors bornes),
              saisie d'import, saisie d'édition
Magasin     : tri, filtres, import atomique, clé unique, refus d'édition d'archive,
              refus d'archivage d'un média utilisé, archivage doux
Dépôt mock  : les quatre méthodes traversent le même contrat que l'API
Écran       : rendu, filtres depuis l'URL, vide filtré, interdit, import refusé,
              édition, archivage confirmé, annonces en région unique
Composants  : carte (statut écrit), tiroir (alt obligatoire, refus nommé),
              dialogue d'édition (préremplissage, point focal)
Navigation  : entrée « Médiathèque » livrée, route montée, fil d'Ariane
Non-régression : suite admin complète, `tsc`, `eslint`, `vite build`, suite racine
```

### Definition of Done du lot 3A — **livré le 2026-10-18**

- [x] `npm test` (admin) : 100 % vert, tests écrits avant le code — **571 tests / 61 fichiers**.
- [x] `npm run typecheck`, `npm run lint`, `npm run build` : zéro erreur.
- [x] Grille, filtres profonds, tiroir d'import, édition et archivage fonctionnels sur le mock.
- [x] Alt requis pour toute image, à l'import comme à l'édition.
- [x] Archivage refusé avec le nombre d'utilisations quand le média est utilisé.
- [x] Cartouche technique présent et réutilisable (`components/ui/cartouche.tsx`).
- [x] Navigation et fil d'Ariane à jour ; aucun module marqué livré sans route montée.
- [x] `Progression/etat_backoffice.md` et `evolution_backoffice.md` mis à jour.

---

# Phase 3 — Moteur de contenus (lot 3B)

## 22. Cadrage du lot

Deuxième écran de la Phase 3 : les contenus génériques (`/contenus`). Sources :
cahier §8 (modèle `ContentEntry`, typologie fermée), §18 (éditeur) et §15.2
(écran à deux colonnes). Le lot consomme la médiathèque livrée en 3A — c'est le
premier consommateur du sélecteur de média — et rend **réels** les compteurs
`nbContenus` que les écrans Sections et Catégories affichent depuis la Phase 2.

### Ce que le lot livre, et ce qu'il ne prétend pas

| Livré                                                                                            | Non livré, et pourquoi                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DTO `ContentEntry` conforme au cahier §8 (champs scalaires), schémas Zod de saisie et de filtres | `metadata` et `creeParId` : aucun écran ne les lit ni ne les écrit ; le cahier exige un schéma Zod **par type** avant tout usage de `metadata`, et l'auteur n'est affichable qu'avec le module Utilisateurs. Un champ JSON libre serait exactement le page-builder interdit (§8). |
| Typologie fermée des sept types, libellés et descriptions                                        | Champs propres à un type (galerie ordonnée, paires question/réponse) : ils arriveront avec le schéma de `metadata` du type, pas avant.                                                                                                                                            |
| Table dense : recherche, section, catégorie, type, statut — filtres dans l'URL                   | Pagination : le mock rend tout ; le service la recevra avec la Phase 6.                                                                                                                                                                                                           |
| Formulaire deux colonnes avec aperçu vivant (carte publique + référencement)                     | Éditeur WYSIWYG : le HTML libre n'est pas proposé ; `contenu` reste une zone de texte, l'assainissement est serveur (§ « contenus riches »).                                                                                                                                      |
| Sélecteur de couverture relié à la médiathèque (images prêtes uniquement)                        | Galerie multi-médias (`ContentEntryMedia`, §7) : elle demande la jointure serveur et un ordonnancement, hors de ce lot.                                                                                                                                                           |
| Publication, dépublication et archivage explicites, avec confirmation et annonces                | Restauration d'archive, historique et journal d'audit : constantes des lots précédents (Phase 6).                                                                                                                                                                                 |
| Compteurs `nbContenus` des sections et catégories recalculés à la lecture                        | Autres compteurs du tableau de bord : ils restent des valeurs de démonstration tant que le service ne les calcule pas.                                                                                                                                                            |

### Décisions verrouillées

| #   | Décision                                                                                        | Raison                                                                                                                                                                                                                                     |
| --- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| N1  | Typologie **fermée** dans le domaine (sept types), refusée à la frontière Zod                   | Un type libre rendrait impossible tout rendu public prévisible ; la liste est une donnée du domaine, pas une décoration de sélecteur.                                                                                                      |
| N2  | `metadata` et `creeParId` **absents du DTO admin**                                              | Le contrat s'étend avec l'écran qui le consomme : un conteneur JSON que personne ne lit serait de la dette, et le cahier interdit de l'ouvrir sans schéma par type.                                                                        |
| N3  | Statut tri-valué `BROUILLON` / `PUBLIE` / `ARCHIVE` avec invariants portés par le schéma        | `PUBLIE ⇔ publieLe` et `ARCHIVE ⇔ supprimeLe` : un statut sans sa date, ou une date sans son statut, est un état que l'écran ne saurait pas décrire. La création naît toujours brouillon.                                                  |
| N4  | Le **type est figé après création** ; section et catégorie restent modifiables                  | Le type décide de la forme publique (et, demain, du schéma de `metadata`) ; le rangement éditorial, lui, se corrige sans casser le contenu.                                                                                                |
| N5  | Unicité **`(sectionId, slug)`** : deux sections peuvent porter la même adresse                  | C'est la contrainte du cahier (§8). Le refus nomme le contenu occupant, sinon l'opérateur cherche à l'aveugle.                                                                                                                             |
| N6  | Couverture **facultative**, et seulement une **image non archivée**                             | Un PDF ne s'affiche pas comme une couverture ; un média archivé n'est plus publiable. Le sélecteur n'offre donc que des images prêtes.                                                                                                     |
| N7  | Toute pose/retrait de couverture **ajuste `nbUtilisations`** (+1 / −1) via le dépôt             | §7 : le back-office doit savoir où un fichier est utilisé. Archiver un contenu ne libère pas sa couverture (la référence subsiste, la ligne reste consultable) ; l'archivage d'un média utilisé devient réellement refusé avec son compte. |
| N8  | Filtres **profonds** : recherche, section, catégorie, type, statut dans l'URL                   | Un filtre non partageable oblige à rejouer une sélection à chaque visite (même règle que M4). La catégorie est **en cascade** : une catégorie sans section est ignorée à la lecture, elle appartient à une section.                        |
| N9  | **Publication depuis la liste uniquement**                                                      | On ne publie que ce qui est enregistré : un formulaire modifié publierait une version que l'aperçu ne montre pas. Le formulaire affiche le statut et renvoie à la liste.                                                                   |
| N10 | Tri : **dernière modification d'abord**, titre en départage                                     | `ContentEntry` n'a pas de champ `ordre` (cahier §8) : pas de réordonnancement. La file se lit comme une file de travail.                                                                                                                   |
| N11 | Le **sélecteur de média** est un dialogue de la médiathèque, réutilisable, remonté à la demande | Premier consommateur du « media-picker » annoncé en 3A ; il ne charge rien tant qu'il est fermé, et reçoit les médias lus une fois par l'écran.                                                                                            |
| N12 | Création → liste **complète** ; édition → liste avec les **filtres d'origine**                  | Un brouillon invisible derrière un filtre ferait croire à un échec ; à l'inverse, revenir d'une édition doit retrouver la file qu'on venait de quitter (les liens d'édition transportent la requête).                                      |
| N13 | Le **référentiel** sections + catégories est chargé une fois par écran, hors des DTO            | Le DTO reste celui du cahier (pas de `sectionNom` inventé) ; la cascade catégorie est instantanée. Le chargeur partagé changera seul quand le service exposera un arbre unique.                                                            |
| N14 | Les compteurs **`nbContenus`** des sections et catégories sont **recalculés à la lecture**      | Un compteur figé mentirait dès la première création. Les fixtures sont écrites pour que l'état initial soit identique (6 / 4 / 2 ; 3 / 2 / 1 / 0 ; 4 / 0).                                                                                 |
| N15 | L'aperçu affiche une **carte publique** et un bloc de référencement, sans URL inventée          | Aucune route publique ne sert encore ces contenus : afficher `/section/slug` serait une promesse que le site ne tient pas. Le cartouche le dit.                                                                                            |

### Architecture des fichiers

```text
apps/admin/src/
├── domaine/contenu.ts                     # types, statuts, longueurs, slug, filtres, tri, publication
├── schemas/contenu.ts                     # DTO + saisies + filtres Zod
├── repositories/contenus-en-memoire.ts    # magasin + refus typés + usages des couvertures
├── fixtures/contenus.ts                   # douze contenus de démonstration (lus par le seul mock)
└── features/contenus/
    ├── ecran-contenus.tsx                 # liste : cartouche, filtres, table, états
    ├── barre-filtres.tsx                  # recherche + section + catégorie + type + statut
    ├── table-contenus.tsx                 # table dense + statut écrit + liens d'édition
    ├── actions-contenu.tsx                # publier / dépublier / archiver (confirmations)
    ├── filtres-url.ts                     # lecture/écriture des filtres (pur, testé)
    ├── use-contenus-ecran.ts              # machine d'états + mutations, jamais optimiste
    ├── capacites.ts                       # content.read / create / update / publish / archive
    ├── references.ts                      # chargeur sections + catégories par section
    ├── ecran-contenu-nouvelle.tsx         # création → brouillon, retour liste complète
    ├── ecran-contenu-edition.tsx          # édition, type figé, retour avec filtres
    ├── formulaire-contenu.tsx             # deux colonnes : saisie + aperçu vivant
    ├── apercu-contenu.tsx                 # carte publique + bloc référencement
    ├── choix-couverture.tsx               # champ couverture : aperçu, sélecteur, retrait
    ├── valeurs-formulaire-contenu.ts      # valeurs frappées → saisies + aperçu (pur, testé)
    └── __tests__/                         # liste, formulaire, écrans, filtres, valeurs

apps/admin/src/features/medias/
└── selecteur-media.tsx                    # dialogue réutilisable (images prêtes, recherche)
```

### Contrat repository (ajouté avec l'écran qui le consomme)

```text
listContenus()                 : Contenu[]
createContenu(saisie)          : Contenu    (toujours BROUILLON)
updateContenu(id, saisie)      : Contenu
publishContenu(id)             : Contenu
unpublishContenu(id)           : Contenu
archiveContenu(id)             : Contenu
```

Les règles inter-entités (section connue, catégorie de la section, couverture
existante/image/non archivée) sont vérifiées par le dépôt — le service les
vérifiera par clés étrangères. Le magasin reçoit ces vérifications sous forme
de dépendances injectées, pour rester testable seul.

### Règles métier du domaine

- **Publication** : refusée si le contenu est archivé, sans titre, sans slug
  valide ou sans section ; refusée si déjà publié (conflit, pas succès muet).
- **Dépublication** : réservée à un contenu publié ; efface `publieLe`.
- **Archivage** : doux et définitif dans cette version ; efface `publieLe`,
  horodate `supprimeLe`, interdit toute modification ultérieure.
- **Édition** : refusée sur un contenu archivé ; ré-unicité du slug dans la
  section d'arrivée si le contenu change de section.
- **Couverture** : média existant, `image/*`, non archivé ; le retrait remet
  `couvertureMediaId` à `null` et libère un usage.

### Matrice d'états de l'écran

| État         | Rendu                                                                       |
| ------------ | --------------------------------------------------------------------------- |
| chargement   | squelettes de lignes calés sur la table finale                              |
| succès       | cartouche + filtres + table                                                 |
| vide global  | « Aucun contenu » + raison + action « Créer un contenu » (si permise)       |
| vide filtré  | « Aucun contenu ne correspond » + « Réinitialiser les filtres »             |
| erreur       | cause + « Réessayer »                                                       |
| interdit     | page de permissions motivée, sans bouton Réessayer                          |
| confirmation | archivage : conséquence (sort du site, reste consultable, plus modifiable)  |
| annonces     | région `role="status"` unique ; un refus de service s'y dit, sans optimisme |

### Plan de tests (écrits d'abord)

```text
Domaine     : typologie complète et libellés, slug dérivé du titre, erreurs par champ
              (titre, slug, extrait, contenu, SEO), refus de publication (archivé,
              titre, slug, section), filtres (recherche sans accents, section,
              catégorie, type, statut, combinés), tri (MAJ desc, titre en départage)
Schémas     : DTO (type/statut inconnus, PUBLIE sans date, ARCHIVE sans date, date sur
              un brouillon, identifiants invalides), saisie de création, saisie
              d'édition (type absent), filtres
Magasin     : création brouillon, unicité (section, slug) à la création et à
              l'édition, références (section inconnue, catégorie d'une autre section,
              couverture inconnue / non image / archivée), édition d'un archivé
              refusée, publication (archivé, sans titre, double), dépublication,
              archivage, usages média (+1/−1, pas de libération à l'archivage), tri
Dépôt mock  : les six méthodes, recomposition des compteurs sections et catégories,
              intégrité des fixtures (chaque référence existe), refus propagés
Écran liste : rendu, filtres depuis l'URL, cascade catégorie, vide global/filtré,
              interdit, actions permises seulement, publier/dépublier/archiver
              confirmés, annonces, liens d'édition qui transportent les filtres
Formulaire  : slug dérivé tant que non touché, type figé en édition, cascade
              section → catégorie avec réinitialisation, erreurs locales, aperçu
              vivant (titre, extrait, couverture, référencement), compteurs
Sélecteur   : images non archivées seulement, recherche, sélection, retrait,
              état vide, lecture média non permise
Écrans      : création → liste complète, édition → liste filtrée, préremplissage,
              conflit de slug remonté dans le formulaire, confirmation avant de quitter
Navigation  : entrée « Contenus » livrée, route montée, fil d'Ariane
Non-régression : suite admin complète, `tsc`, `eslint`, `vite build`, suite racine
```

### Definition of Done du lot 3B — **livré le 2026-10-24**

- [x] `npm test` (admin) : 100 % vert, tests écrits avant le code — **751 tests, 81 fichiers**.
- [x] `npm run typecheck`, `npm run lint`, `npm run build` : zéro erreur.
- [x] Liste, filtres profonds, création, édition, publication et archivage fonctionnels sur le mock.
- [x] Couverture choisie dans la médiathèque, usages des médias tenus à jour.
- [x] Compteurs `nbContenus` des sections et catégories cohérents après création.
- [x] Navigation et fil d'Ariane à jour ; aucun module marqué livré sans route montée.
- [x] Rendu réel contrôlé (captures) et `Progression/etat_backoffice.md` + `evolution_backoffice.md` mis à jour.

---

## 23. Lot 3C — Portfolio

> Cadré le 2026-10-24, avant tout code. Cahier de référence :
> `docs/Guide/STRUCTURA_BACKOFFICE_IMPLEMENTATION.md` §10.1 et §23.
> Suite de la Phase 3 après les lots 3A (médiathèque) et 3B (contenus).
>
> **Livré et vérifié le 2026-10-26.** Suite admin : 939 tests (101 fichiers),
> dont 181 tests portfolio (20 fichiers) ; 11 tests de permissions côté racine.
> `tsc`, `eslint` et `vite build` verts. Captures clair/sombre et audit
> axe-core : 0 violation sur 5 écrans × 2 thèmes, aucune erreur console.

### 23.1 Périmètre

Le lot livre la gestion complète des réalisations du portfolio dans le
back-office : liste filtrable, création, édition, couverture, galerie ordonnée,
contenus associés, publication et archivage. Il ne branche toujours pas le site
public : la projection Next.js reste un lot ultérieur, et l'interface l'écrit.

Le portfolio public actuel est statique dans `src/frontend/data/portfolio.ts`.
Le modèle `ProjetPortfolio` est donc introduit côté admin, avec un dépôt mock
qui tient les mêmes invariants que le futur service. Aucun fichier du site
public n'est modifié dans ce lot.

### 23.2 Décisions structurantes

- **N16 — La morphologie publique est une référence, pas un moteur de
  composition.** L'admin gère des champs et des médias ; il ne propose ni HTML
  libre ni page-builder. L'aperçu montre la carte éditoriale (couverture,
  titre, résumé, faits, galerie) et dit que le site public n'est pas branché.
- **N17 — Une seule saisie pour créer et modifier.** Le portfolio n'a pas de
  champ immuable comparable au `type` d'un contenu : `SaisieProjetPortfolio`
  sert aux deux opérations. Le service possède le statut et les dates.
- **N18 — Le slug est unique globalement.** L'adresse publique est
  `/portfolio/[slug]`, pas une adresse par section. Le magasin refuse un slug
  déjà pris et nomme le projet occupant. Le slug suit le titre tant que
  l'opérateur ne l'a pas corrigé.
- **N19 — La couverture est requise pour publier, facultative pour enregistrer.**
  Une carte de portfolio sans image n'est pas publiable ; un brouillon peut
  exister sans couverture. Le bouton Publier est désactivé avec son motif.
- **N20 — Galerie et couverture sont disjointes.** La couverture illustre la
  carte et l'en-tête de fiche ; la galerie est une sélection ordonnée d'images
  supplémentaires. Le schéma et le magasin refusent une couverture présente
  dans la galerie, les doublons et plus de 12 images. Les usages médias
  comptent les deux.
- **N21 — Les contenus associés sont une projection, pas un nouveau type de
  contenu.** Le DTO porte `contenusAssocies: string[]` (identifiants ordonnés,
  maximum 8). Le magasin refuse un contenu inconnu ou archivé. L'écran projette
  les titres depuis la liste des contenus ; le service utilisera une table de
  liaison.
- **N22 — La liste est une file de travail, pas un ordonnanceur.** Tri par
  `misAJourLe` décroissant puis titre. Filtres dans l'URL : recherche (titre,
  résumé, localisation, slug), section, catégorie, statut. Cascade
  section → catégorie appliquée à la lecture de l'URL. Aucun champ `ordre`
  n'est inventé.
- **N23 — Les permissions sont explicites.** Le catalogue partagé reçoit
  `portfolio.read`, `portfolio.create`, `portfolio.update`, `portfolio.publish`
  et `portfolio.archive`. `CHEF_DE_PROJET` ne reçoit que `portfolio.read` ;
  `ADMIN` reçoit tout sauf `users.manageRoles` ; `SUPER_ADMIN` tout ;
  `CLIENT` rien. L'entrée de navigation passe de `permission: null` à
  `portfolio.read` et devient disponible. C'est une extension assumée du
  §28.1, décidée avec le module qui la consomme — pas une permission inventée
  pour contourner une absence.
- **N24 — Le mock tient les invariants du futur service.** Validation des
  références, unicité du slug, publication, archivage, refus d'édition d'un
  archivé, diff des usages médias. Aucune mutation optimiste : la ligne affichée
  est la réponse du dépôt.
- **N25 — Les fixtures restent vraies.** Huit projets, dont quatre réalisations
  du site public dont la médiathèque possède la photo réelle ; quatre lignes
  exercent les états brouillon et archivé. Toutes les couvertures et images de
  galerie sont des images `READY` non archivées, les catégories appartiennent à
  leur section, les contenus associés existent et ne sont pas archivés. Les
  compteurs d'usages des médias sont ajustés ; un test vérifie qu'aucune
  référence n'est oubliée.
- **N26 — Pas de champs SEO inventés.** Le guide §10.1 ne définit pas de
  `seoTitre`/`seoDescription` pour `PortfolioProject`. Le formulaire ne les
  invente pas. La projection utilisera le titre, le résumé et la description
  avec les règles du site public ; un lot ultérieur pourra ajouter des champs
  dédiés avec leur schéma.
- **N27 — `metadata` reste hors du DTO.** Le guide le liste comme un conteneur
  borné et typé ; aucun schéma de métadonnées portfolio n'existe. L'ouvrir
  maintenant promettrait une forme que le service ne saurait pas valider.
- **N28 — Archivage doux, sans restauration.** Un projet archivé reste
  consultable dans la liste (filtre « Archivés ») et dans l'écran d'édition,
  mais ne se modifie plus et ne se publie plus. La confirmation dit ce qui est
  vrai ; aucune promesse de restauration.

### 23.3 Modèle et frontières

```text
ProjetPortfolio
  id, titre, slug, resume, description, localisation, annee, surface
  sectionId, categorieId, couvertureMediaId
  galerie: string[]            # identifiants de médias, ordonnés, disjoints de la couverture
  contenusAssocies: string[]   # identifiants de contenus, ordonnés
  statut, publieLe, creeLe, misAJourLe, supprimeLe
```

- `annee` est un entier 1900–2100 ou `null` ; `surface` est une chaîne
  d'affichage (« 340 m² ») ou `null`, jamais un nombre inventé.
- `resume` et `localisation` sont requis : la carte publique ne peut pas être
  muette sur ce qu'elle montre et où.
- `description` est un texte brut facultatif, assaini côté serveur plus tard.
- Invariants du DTO : `PUBLIE ⇔ publieLe`, `ARCHIVE ⇔ supprimeLe`,
  `PUBLIE ⇒ couvertureMediaId ≠ null`, galerie sans doublon et sans couverture,
  contenus associés sans doublon.

### 23.4 Architecture des fichiers

```text
apps/admin/src/
├── domaine/portfolio.ts                    # règles pures, filtres, tri, publication
├── schemas/portfolio.ts                    # DTO, saisie unique, filtres
├── fixtures/projets-portfolio.ts           # 8 projets, références et usages cohérents
├── repositories/projets-portfolio-en-memoire.ts
├── features/portfolio/
│   ├── capacites.ts                        # dérivées de peut()
│   ├── filtres-url.ts                      # lecture totale / écriture sans défaut
│   ├── valeurs-formulaire-projet.ts        # valeurs ↔ saisie, erreurs, aperçu
│   ├── galerie-projet.tsx                  # ajout, retrait, ordre, accessibilité
│   ├── contenus-associes.tsx               # sélection multiple recherchable
│   ├── apercu-projet.tsx                   # carte éditoriale + note de projection
│   ├── barre-filtres.tsx
│   ├── actions-projet.tsx                  # publier / dépublier / archiver
│   ├── table-projets.tsx                   # couverture, rattachement, galerie, statut
│   ├── use-projets-ecran.ts                # lecture + mutations sans optimisme
│   ├── donnees-formulaire.ts               # référentiel + médias + contenus
│   ├── formulaire-projet.tsx               # deux colonnes, aperçu vivant
│   ├── ecran-portfolio.tsx
│   ├── ecran-projet-nouveau.tsx
│   ├── ecran-projet-edition.tsx
│   └── __tests__/
├── features/references-editoriales.ts      # référentiel sections/catégories mutualisé
├── features/medias/choix-couverture.tsx    # composant média mutualisé
├── components/ui/badge-statut.tsx          # badge de statut mutualisé
└── components/etat/{annonce,squelette-formulaire,squelette-liste}.tsx
```

Mutualisations nécessaires pour ne pas dupliquer le lot 3B :

- `references.ts` quitte `features/contenus` pour `features/references-editoriales.ts` ;
  les contenus et le portfolio partagent la même lecture et les mêmes index.
- `choix-couverture.tsx` quitte `features/contenus` pour `features/medias` ;
  il reçoit un texte d'indice pour distinguer « facultative » (contenu) et
  « requise pour publier » (portfolio).
- `statut-contenu.tsx` devient `components/ui/badge-statut.tsx` (`BadgeStatut`) ;
  un seul vocabulaire de statut pour les deux modules.
- `Annonce`, `SqueletteFormulaire` et `SqueletteListe` passent dans
  `components/etat` ; les écrans de contenus les réutilisent.
- `schemaTexteOptionnel` passe dans `schemas/base.ts` ; les deux schémas
  partagent la même règle « absent ou réellement écrit ».
- `raisonRefusImage` passe dans `domaine/media.ts` ; `raisonRefusCouverture`
  délègue avec le même message, et le portfolio l'utilise pour la galerie.

### 23.5 Contrat repository

```text
listProjetsPortfolio()                 : ProjetPortfolio[]
createProjetPortfolio(saisie)          : ProjetPortfolio   (toujours BROUILLON)
updateProjetPortfolio(id, saisie)      : ProjetPortfolio
publishProjetPortfolio(id)             : ProjetPortfolio
unpublishProjetPortfolio(id)           : ProjetPortfolio
archiveProjetPortfolio(id)             : ProjetPortfolio
```

Le magasin reçoit ses dépendances inter-entités : `sectionExiste`,
`categorieDeSection`, `mediaPourImage`, `contenuPourAssociation` et
`ajusterUtilisation`. Il reste testable seul ; le dépôt mock les câble sur les
magasins réels.

### 23.6 Règles métier

- **Création** : toujours `BROUILLON`, `publieLe: null`, `supprimeLe: null`.
- **Édition** : refusée sur un archivé ; slug re-vérifié globalement ; les
  images et contenus associés sont re-vérifiés.
- **Publication** : refusée si archivé, déjà publié, sans titre, sans slug
  valide, sans section, sans résumé, sans localisation ou sans couverture.
- **Dépublication** : réservée à un publié ; repasse en brouillon et efface
  `publieLe`.
- **Archivage** : doux et définitif dans cette version ; efface `publieLe`,
  horodate `supprimeLe`, ne libère pas les images référencées.
- **Médias** : la couverture et chaque image de galerie doivent exister, être
  `READY`, être une image et ne pas être archivées. Les usages sont ajustés par
  différence d'ensembles à la création et à l'édition ; l'archivage ne libère
  rien.
- **Contenus associés** : chaque identifiant doit exister et ne pas désigner un
  contenu archivé.

### 23.7 Matrice d'états de l'écran

| État         | Rendu                                                                        |
| ------------ | ---------------------------------------------------------------------------- |
| chargement   | squelettes calés sur le cartouche, les filtres et les lignes réelles         |
| succès       | cartouche + filtres + table                                                  |
| vide global  | « Aucun projet pour l'instant » + raison + « Créer un projet » si permis     |
| vide filtré  | « Aucun projet ne correspond à ces filtres » + « Réinitialiser les filtres » |
| erreur       | cause + « Réessayer »                                                        |
| interdit     | page de permissions motivée, sans bouton Réessayer                           |
| confirmation | dépublication et archivage : conséquence vraie, sans restauration promise    |
| annonces     | région `role="status"` unique ; un refus du service s'y dit, sans optimisme  |

### 23.8 Plan de tests (écrits d'abord)

```text
Domaine     : slug dérivé, erreurs par champ (titre, slug, résumé, description,
              localisation, année, surface, section), galerie (doublon, couverture
              incluse, maximum), contenus associés (doublon, maximum), publication
              (archivé, titre, slug, section, résumé, localisation, couverture),
              filtres (recherche sans accents sur titre/résumé/localisation/slug,
              section, catégorie, statut, combinés), tri (MAJ desc, titre)
Schémas     : DTO valide, statut inconnu, PUBLIE sans date, ARCHIVE sans date,
              date sur un brouillon, PUBLIE sans couverture, galerie avec doublon,
              galerie contenant la couverture, contenus associés en doublon,
              année hors bornes, identifiants invalides, saisie qui ignore les
              champs de statut/dates, filtres
Magasin     : création brouillon, slug unique global, références (section inconnue,
              catégorie d'une autre section, couverture inconnue/non image/archivée,
              image de galerie inconnue/non image/archivée, couverture dans la
              galerie, doublon de galerie, contenu associé inconnu/archivé), édition
              d'un archivé refusée, publication (archivé, sans couverture, sans
              résumé/localisation, double), dépublication, archivage, usages médias
              (+1/−1, pas de libération à l'archivage), tri
Dépôt mock  : les six méthodes, câblage des dépendances, intégrité des fixtures,
              références et usages, refus propagés, création avec couverture et
              galerie, édition qui déplace une image de la couverture vers la galerie
Écran liste : rendu, cartouche, filtres depuis l'URL, cascade catégorie, vide global
              et filtré, interdit, actions permises seulement, publier/dépublier/
              archiver confirmés, annonces, liens d'édition qui transportent les
              filtres, absence de colonne Actions pour un lecteur
Formulaire  : slug dérivé tant que non touché, cascade section → catégorie avec
              réinitialisation, erreurs locales, année/surface converties, aperçu
              vivant, couverture requise pour publier, galerie (ajout, retrait,
              ordre, maximum, exclusion de la couverture), contenus associés
              (recherche, sélection, contenus archivés non proposés), confirmation
              avant de quitter un formulaire modifié
Sélecteur   : images prêtes seulement, recherche, sélection, retrait, état vide,
              lecture média non permise
Écrans      : création → liste complète, édition → liste filtrée, préremplissage,
              conflit de slug remonté dans le formulaire, projet introuvable,
              projet archivé consultable mais non modifiable, permissions
Navigation  : entrée « Portfolio » livrée et filtrée par `portfolio.read`, routes
              montées, fil d'Ariane, palette de commandes
Contrats    : les cinq permissions portfolio existent, sont étiquetées et sont
              attribuées aux bons rôles ; une permission inconnue échoue
Non-régression : suite admin complète, `tsc`, `eslint`, `vite build`, suite racine
```

### 23.9 Definition of Done du lot 3C

- [x] Tests écrits avant validation (socle domaine, schémas et magasin en TDD),
      suite admin 100 % verte.
- [x] `npm run typecheck`, `npm run lint`, `npm run build` : zéro erreur.
- [x] Liste, filtres profonds, création, édition, publication et archivage
      fonctionnels sur le mock.
- [x] Couverture et galerie choisies dans la médiathèque, usages tenus à jour,
      images disjointes et ordonnées.
- [x] Contenus associés sélectionnables et revalidés par le magasin.
- [x] Permissions `portfolio.*` ajoutées au contrat partagé, navigation et
      palette filtrées, chef de projet en lecture seule.
- [x] Aucune duplication : référentiel, choix de couverture, badge, annonces et
      squelettes mutualisés avec le lot 3B.
- [x] Rendu réel contrôlé (captures clair/sombre, liste, création, galerie,
      contenus associés, édition, fiche archivée), aucune erreur console.
- [x] `Progression/etat_backoffice.md` et `evolution_backoffice.md` mis à jour.

> **Vérification finale du 2026-10-26.** `npm run test:admin` : 939 tests
> (101 fichiers), dont 181 tests portfolio (20 fichiers) ; 11 tests de
> permissions dans la suite racine. `tsc` 0 erreur, `eslint` 0, `vite build`
> vert. Suite racine : 350 tests (74 fichiers). Captures 1440 × 1000 et
> 390 × 844 sans erreur console ; axe-core (WCAG 2 A/AA) : 0 violation sur
> 5 écrans × 2 thèmes. Lighthouse et zoom 200 % restent non exécutés.

---

# Phase 4 — Catalogues métier (lot 4A : Plans)

## 24. Cadrage du lot 4A

Premier module de la Phase 4 : les plans (`/catalogue/plans`), entité spécialisée
`Plan` du schéma Prisma (§20 du cahier) — jamais un `ContentEntry`. Le plan est
le produit vendu du catalogue : il porte une référence technique, un prix en
FCFA et un document complet livrable.

### Ce que le lot livre, et ce qu'il ne prétend pas

| Livré                                                                                       | Non livré, et pourquoi                                                                                         |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| DTO `Plan` (référence, type, mesures, prix, caractéristiques, couverture, fichier, galerie) | Vente, paiement, `nbVentes` modifiable : le domaine commerce arrive en Phase 5, le compteur reste une lecture  |
| Règles métier pures : référence, prix, mesures, caractéristiques, publication, filtres, tri | Projection publique : le cartouche et l'aperçu rappellent que le site n'est pas branché (2E)                   |
| Magasin en mémoire : unicité de référence, refus d'éditer un archivé, usages médias         | Stockage réel du fichier complet : le PDF de démonstration est un média READY de la médiathèque                |
| Écran dense : cartouche, filtres URL, table, création/édition 2 colonnes, fiche archivée    | Réordonnancement manuel : la liste se trie par dernière modification, puis titre (même règle que le portfolio) |

### Décisions verrouillées

| #   | Décision                                                                                                    | Raison                                                                                                                                                    |
| --- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | La **référence** est l'identité technique : proposée depuis le titre à la création, **figée ensuite**       | Le modèle Prisma la déclare `unique` ; la route publique est `/plans/[reference]`, renommer casserait les liens (même règle que le code des sections, B4) |
| P2  | Format de référence : majuscules, chiffres et tirets simples (`^[A-Z0-9]+(-[A-Z0-9]+)*$`, 2 à 40)           | Les références réelles du site suivent déjà ce format (`ST-VILLA-R1-PAD`) ; une convention lisible par une machine et dictable à voix haute               |
| P3  | `prixFcfa` requis, entier 0 à 10^12 ; superficie et compteurs entiers ≥ 0                                   | `Decimal(12,0)` côté Prisma ; un prix négatif ou fractionnaire n'existe pas dans le domaine commerce                                                      |
| P4  | `typeBatiment` en liste fermée (villa, immeuble, duplex, terrain) + libellés                                | Liste déjà fermée côté site ; un `string` libre produirait un modèle sans tracé                                                                           |
| P5  | La **couverture** est une image de la médiathèque, requise pour publier (§20 « image/illustration valide ») | La médiathèque est la source canonique depuis le lot 3A ; un champ URL libre contournerait les usages et l'alternative                                    |
| P6  | Le **fichier complet** est un **document** de la médiathèque, facultatif                                    | Le produit livré est un PDF ; le magasin refuse une image à cet emplacement, comme il refuse un document en couverture                                    |
| P7  | `nbVentes` porté par le DTO, jamais présent dans une saisie                                                 | §20 : alimenté par le domaine commerce, jamais éditable dans un écran de contenu normal                                                                   |
| P8  | Caractéristiques : liste bornée de 12 lignes de 80 caractères, sans doublon                                 | `Json?` côté Prisma est borné et typé côté admin, jamais un conteneur libre (§8)                                                                          |
| P9  | Statut BROUILLON/PUBLIE/ARCHIVE, mêmes invariants que le portfolio                                          | Convention admin établie ; le service mappera `publie` + `supprimeLe` en Phase 6                                                                          |

### Architecture des fichiers

```text
apps/admin/src/
├── domaine/plan.ts                         # règles pures, filtres, tri, publication
├── schemas/plan.ts                         # DTO, saisie création (référence) / édition, filtres
├── fixtures/plans.ts                       # 8 plans, couvertures et usages cohérents
├── repositories/plans-en-memoire.ts        # unicité référence, usages, refus nommés
└── features/plans/
    ├── capacites.ts                        # dérivées de peut("plans.*")
    ├── filtres-url.ts                      # recherche, type, statut dans l'adresse
    ├── valeurs-formulaire-plan.ts          # valeurs ↔ saisies, nombres, erreurs, aperçu
    ├── donnees-formulaire.ts               # référentiel + médias lus en parallèle
    ├── barre-filtres.tsx
    ├── actions-plan.tsx                    # publier / dépublier / archiver
    ├── table-plans.tsx                     # référence, mesures, prix, ventes, statut
    ├── apercu-plan.tsx                     # carte publique du plan
    ├── formulaire-plan.tsx                 # deux colonnes, aperçu vivant
    ├── fiche-plan-archivee.tsx
    ├── use-plans-ecran.ts
    ├── ecran-plans.tsx
    ├── ecran-plan-nouveau.tsx
    ├── ecran-plan-edition.tsx
    └── __tests__/
```

### Contrat repository

```text
listPlans()                : Plan[]        triée par dernière modification, puis titre
createPlan(saisie)         : Plan          toujours BROUILLON
updatePlan(id, saisie)     : Plan          la référence n'est pas dans la saisie
publishPlan(id)            : Plan          exige couverture, prix et type
unpublishPlan(id)          : Plan
archivePlan(id)            : Plan          doux, définitif dans cette version
```

Le magasin reçoit `mediaPourImage`, `mediaPourDocument` et `ajusterUtilisation`.
Il refuse une image en fichier complet et un document en couverture : un plan
publié avec un aperçu cassé serait un produit invendable.

### Plan de tests (écrits d'abord)

```text
Domaine  : référence dérivée du titre, format valide/invalide, erreurs par champ
           (référence, titre, type, prix, superficie, niveaux, chambres, sdb,
           description, caractéristiques doublonnées, couverture, fichier,
           galerie), publication (archivé, sans couverture, sans prix, sans
           type), filtres (recherche sans accents sur référence/titre/description,
           type, statut, combinés), tri (MAJ desc, titre)
Schémas  : DTO valide, invariants de statut, PUBLIE sans couverture, saisie de
           création avec référence, saisie d'édition sans référence, prix hors
           bornes, caractéristiques en doublon, filtres
Magasin  : création brouillon, unicité de référence (CONFLICT nommant l'occupant),
           édition d'un archivé refusée, référence jamais réécrite, publication
           (archivé, double, sans couverture, avec document en couverture),
           dépublication, archivage, usages médias (+1/−1, pas de libération),
           fichier complet (image refusée, document archivé refusé, inconnu),
           tri
Dépôt    : les six méthodes câblées, intégrité des fixtures (couvertures,
           galerie, usages), refus propagés
Écran    : liste (cartouche, filtres URL, vide global/filtré, interdit, actions
           permises seulement, confirmations, annonces), formulaire (référence
           dérivée puis figée, nombres convertis, erreurs locales, aperçu vivant,
           couverture requise, fichier document, galerie), création → liste,
           édition → liste filtrée, plan introuvable, fiche archivée
Navigation : entrée « Plans » livrée, routes montées, fil d'Ariane, palette
```

### Definition of Done du lot 4A

- [ ] Tests écrits avant implémentation, suite admin 100 % verte.
- [ ] `tsc`, `eslint`, `vite build` : zéro erreur ; suite racine intacte.
- [ ] Liste, filtres profonds, création, édition, publication et archivage
      fonctionnels sur le mock.
- [ ] Couverture et galerie choisies dans la médiathèque, fichier complet
      document, usages tenus à jour.
- [ ] Référence unique, proposée à la création, figée en édition.
- [ ] Navigation, palette et fil d'Ariane à jour ; chef de projet en lecture.
- [ ] Captures clair/sombre contrôlées, aucune erreur console.
- [ ] `etat_backoffice.md` et `evolution_backoffice.md` mis à jour.

---

## Tranche 30 — Socle Tauri Desktop (backend natif)

> Ouverte avant implémentation. Le frontend React reste sur ses dépôts
> en mémoire ; cette tranche ne supprime aucun mock et n'invente aucun
> endpoint métier.

### Périmètre

Construire le **shell Tauri 2** du back-office, conformément au cahier
`STRUCTURA_BACKOFFICE_IMPLEMENTATION.md` §60 et à
`implementation backend.md` §5.3 et §11.5 :

- authentification Supabase native, MFA TOTP, renouvellement et révocation ;
- jeton d'accès conservé **uniquement en mémoire Rust**, jeton de
  rafraîchissement dans le gestionnaire d'identifiants du système ;
- transport HTTP admin côté Rust, jamais exposé au WebView ;
- commandes IPC explicites, sans jeton ni secret dans les arguments ou les
  réponses ;
- fenêtre verrouillée sur les origines internes, CSP stricte, protocole
  d'assets désactivé, capacités minimales et ACL de commandes générée ;
- pont TypeScript typé pour les commandes, sans import Tauri en mode
  navigateur.

Le backend métier reste distant et souverain : Tauri est un client, pas une
autorité. Aucun accès Prisma, R2, service_role ou secret serveur n'entre dans
le bundle.

### Frontières et décisions

| #   | Décision                                                                             | Pourquoi                                                                                |
| --- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| T1  | Le refresh token va au trousseau OS, l'access token reste en RAM                     | un fichier JSON ou localStorage survit à une révocation et fuite au premier profil volé |
| T2  | Les appels admin passent par `admin_executer`, pas par `fetch` WebView               | le jeton ne traverse jamais le DOM, l'API reste la seule autorité                       |
| T3  | Toute requête admin est validée (méthode, chemin `/api/`, taille, clé d'idempotence) | un proxy générique non borné deviendrait un SSRF et un amplificateur                    |
| T4  | Un 401 déclenche **un seul** rafraîchissement, puis efface la session                | une boucle de refresh masquerait une révocation et martèlerait le serveur               |
| T5  | Les erreurs IPC sont un code et une phrase génériques                                | un corps amont ou un détail TLS peut contenir un jeton ou une adresse interne           |
| T6  | La navigation et les nouvelles fenêtres sont refusées hors origine interne           | un lien public ne doit pas charger du contenu distant dans un WebView privilégié        |
| T7  | MFA : challenge TOTP après mot de passe, cinq tentatives maximum                     | le rôle interne exige `aal2` ; une session `aal1` ne doit pas être persistée            |

### Structure

```text
apps/admin/src-tauri/
  Cargo.toml, build.rs, tauri.conf.json, capabilities/default.json
  src/configuration.rs   URLs, clé publiable, origines internes
  src/erreur.rs          codes IPC stables, aucune fuite amont
  src/stockage_secret.rs trousseau OS + double mémoire pour les tests
  src/transport.rs       reqwest sans redirection, corps borné
  src/authentification.rs login, MFA, refresh, logout, bootstrap
  src/api_admin.rs       proxy `/api/` authentifié, validation, retry 401
  src/commandes.rs       surface IPC minimale
  src/securite.rs        navigation interne, nouvelles fenêtres
  src/lib.rs             assemblage Tauri, état, plugins
```

### Tests écrits d'abord

```text
Configuration : HTTPS exigé hors dev, HTTP limité à localhost, refus des
                identifiants dans l'URL, des chemins, des requêtes et des
                fragments, clé publiable bornée, origines de navigation
Stockage      : aller-retour mémoire, effacement, valeur vide/colossale
Authentification : validation locale, succès sans jeton renvoyé, MFA exigée,
                challenge/verify, cinq tentatives, refresh rotatif, bootstrap,
                révocation, logout hors ligne, expiration
API admin     : validation méthode/chemin/traversée/encodage/taille/clé, port
                du Bearer, absence de refresh dans l'en-tête, 401 → un refresh
                et un retry, 401 final → session effacée, JSON invalide, corps
                trop gros, réseau coupé
Configuration Tauri : CSP, capabilité minimale, ACL des commandes, fenêtre
                sans devtools, incognito, nouvelles fenêtres refusées
Pont TypeScript : détection navigateur, refus sans Tauri, arguments exacts,
                normalisation des erreurs
```

### Definition of Done de la tranche 30

- [ ] Tests Rust et TypeScript écrits avant le code, puis verts.
- [ ] `cargo test`, `cargo clippy`, `cargo fmt --check`, `tsc`, `eslint` verts.
- [ ] `cargo check` puis `tauri build --debug --no-bundle` verts.
- [ ] Aucun secret, jeton ou identifiant personnel dans le dépôt ou les
      réponses IPC.
- [ ] Mocks admin conservés ; aucun endpoint métier inventé.
- [ ] `Progression/evolution_backoffice.md` mis à jour avec les preuves.
