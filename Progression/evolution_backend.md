# Évolution — Socle backend sécurisé

Date : 2026-12-05
Branche : `feat/backoffice`
Plan associé : `Progression/plan_backend.md`

## Périmètre livré

Le backend global du site public et du back-office repose désormais sur un noyau
unique. Les mocks frontend sont conservés : aucune route n’a été branchée sur les
écrans et aucun mock n’a été supprimé. Aucun helper non branché n’est conservé :
les primitives de téléversement seront réintroduites avec leur route et leur
stockage, dans une tranche dédiée.

### Identité et autorisation

- Vérification des JWT Supabase par JWKS (RS256/ES256) avec liste blanche
  d’algorithmes, contrôle de l’émetteur, de l’auditoire, de l’expiration et du
  sujet. HS256 reste possible uniquement si `SUPABASE_JWT_SECRET` est fourni.
- Le rôle, l’activité et la vérification d’email sont toujours relus en base.
  Aucun rôle n’est accepté depuis le jeton, le corps ou les métadonnées Supabase.
- MFA `aal2` obligatoire pour `CHEF_DE_PROJET`, `ADMIN` et `SUPER_ADMIN` ; les
  clients doivent avoir un email vérifié.
- Périmètre chantier : vision globale pour `SUPER_ADMIN`, attributions actives
  pour le chef de projet, propriété pour le client. L’administrateur technique
  n’a aucun accès aux chantiers, aux comptes ni aux données commerciales. Un
  accès client hors périmètre renvoie 404, une mutation hors périmètre renvoie 403.
- 23 permissions serveur, distinctes de la matrice d’interface. Le chef de projet
  ne dispose que de `projects.progress.update` pour l’avancement, jamais de
  `projects.update`.

### Noyau HTTP

- Ordre non contournable : méthode, limitation, extraction du jeton, CSRF,
  authentification, permission, lecture bornée du corps, schéma Zod, idempotence,
  gestionnaire, audit, réponse.
- Enveloppes stables `{ ok: true, data }` et
  `{ ok: false, error: { code, message, requestId, fields? } }`.
- Corps JSON lu en flux, taille vérifiée à chaque morceau ; un `Content-Length`
  mensonger ne permet pas de saturer la mémoire.
- En-têtes de sécurité imposés par le noyau et non surchargeables par un
  gestionnaire : `Cache-Control: no-store`, `nosniff`, `DENY`, `no-referrer`,
  `Cross-Origin-Resource-Policy: same-origin`, `X-Request-Id`.
- CSRF par `Origin` exact et `Sec-Fetch-Site` uniquement pour les mutations
  authentifiées par cookie ; un jeton Bearer Tauri en est dispensé.
- CORS sans credentials : origine du site pour le CSRF, origines Tauri exactes
  pour le back-office. Préflight 204 pour une origine autorisée, 403 sinon.
- Idempotence HMAC sur clé + portée + poivre, réserve atomique en base, rejeu
  signalé par `Idempotency-Replayed`, conflit 409 si une requête identique est en
  cours, libération de la réservation en cas d’échec du gestionnaire. La réponse
  n’est enregistrée que si la date d’expiration de la réservation correspond
  encore : un ancien traitement ne peut pas écraser une nouvelle tentative.

### Limitation, audit et jetons

- Limiteur Upstash atomique en Lua avec expiration, réparation d’une clé sans
  TTL, échec fermé et délai maximal. Le repli mémoire borné est réservé au
  développement et aux tests : en production, l’absence d’Upstash empêche le
  démarrage plutôt que d’affaiblir silencieusement la limitation.
- Journal d’audit résistant aux pannes : rédaction récursive, troncature, IP
  uniquement hachée en HMAC-SHA256, identifiant de requête et agent utilisateur.
- Jetons opaques de 256 bits, empreinte HMAC en base, consommation
  transactionnelle et conditionnelle. La route authentifiée de réclamation ne
  révèle rien sur l’état du jeton : inconnu, expiré, déjà utilisé et conflit
  renvoient le même 404.

### Devis public

- Schéma strict : type contrôlé, nom nettoyé, email normalisé, téléphone
  normalisé, refus des caractères de contrôle, bornes de surface et de niveaux,
  email ou téléphone obligatoire, champ piège `siteWeb`.
- Référence non séquentielle `DV-AAAAMM-XXXXXXXX` à 40 bits effectifs, trois
  tentatives en cas de collision.
- Création transactionnelle du devis, du lead et du jeton de réclamation ; audit
  sans donnée personnelle.
- Réponse identique pour un robot piégé, afin de ne pas révéler la détection.

### Réclamation de devis

- `POST /api/devis/reclamation` réservée au rôle `CLIENT`, authentifiée,
  idempotente, limitée à 10 requêtes par minute et à un corps strict de 2 Ko.
- Le jeton est vérifié par son format, puis par son empreinte HMAC. La
  consommation et le rattachement du devis se font dans une transaction : une
  mise à jour conditionnelle empêche un double usage concurrent.
- Un devis déjà rattaché au même profil est idempotent ; un jeton inconnu,
  expiré, déjà consommé par un autre compte ou en conflit produit un 404
  générique. Le rattachement exige que le devis soit encore sans propriétaire
  (`updateMany` conditionnel) : une course avec un autre rattachement force le
  rollback, et un jeton déjà utilisé n’est déclaré lié que si le jeton et le
  devis appartiennent au même compte. L audit enregistre l’action et le devis,
  jamais le jeton.

### Chantiers et attributions

- Liste, détail, avancement, attribution et révocation.
- Politique d’un seul chef actif par chantier, garantie par la colonne unique
  `cle_active` et par un verrou consultatif PostgreSQL dans la transaction.
- L’avancement d’un chef de projet revérifie son attribution active dans la même
  transaction verrouillée : une révocation concurrente ne peut plus se glisser
  entre le contrôle d’autorisation et l’écriture.
- L’attribution désactive les autres chefs, réactive une attribution existante et
  audite l’opération. Elle revérifie la cible sous le verrou : rôle
  `CHEF_DE_PROJET`, compte actif et non supprimé. Une désactivation ou un
  changement de rôle concurrent ne peut pas produire une attribution invalide.
  La révocation est idempotente et auditée seulement si une attribution active a
  réellement été retirée.

### Configuration et surface web

- Validation Zod de l’environnement au démarrage, refus des secrets préfixés par
  `NEXT_PUBLIC_`, exigences HTTPS hors développement, origines Tauri validées.
- En production, la base exige TLS (`sslmode=require`, `verify-ca` ou
  `verify-full`), refuse un `sslmode` dupliqué et Upstash est obligatoire.
  `SUPABASE_JWT_SECRET`, s’il est utilisé, doit être distinct de la clé
  publishable. `SUPABASE_SECRET_KEY` n’est plus exigé en production : aucun
  code backend actuel ne le consomme ; il reste documenté comme option de
  provisionnement future.
- Les URL `APP_ORIGIN`, Supabase et Upstash doivent être des origines exactes ;
  le loopback IPv6 et les hôtes locaux sont refusés en production pour ces URL
  web. Les origines Tauri locales restent admises pour l’application de bureau.
  Upstash exige HTTPS, ainsi que l’URL et le jeton ensemble, pour ne pas
  retomber silencieusement sur le limiteur mémoire.
- Les variables optionnelles vides sont traitées comme absentes.
- Les variables `NEXT_PUBLIC_*` sont figées à la construction. En particulier,
  `NEXT_PUBLIC_SUPABASE_URL` doit être fournie au build, car la CSP calcule son
  `connect-src` à ce moment ; la fournir uniquement au démarrage laisserait
  Supabase hors de la politique du navigateur.
- Proxy Next.js (`src/proxy.ts`, convention Next 16) aligné sur les cookies
  Supabase, y compris les fragments de session ; il ne fait qu’une redirection
  ergonomique, jamais une autorisation. Les routes de connexion ne bouclent plus
  vers elles-mêmes, les préfixes de chemin ne protègent plus des routes voisines
  et un point dans un chemin protégé ne contourne plus la redirection.
- Prisma ne journalise plus aucun paramètre SQL, qui peut contenir des données
  personnelles.
- CSP complétée (`object-src`, `base-uri`, `form-action`, `frame-ancestors`),
  HSTS en production, origine Supabase exacte dans `connect-src`. Seules les
  sources de cadre et de connexion CinetPay sont conservées : le SDK JavaScript
  inutilisé est retiré de `script-src`, et un test de configuration verrouille
  HSTS, l’absence d’`unsafe-eval` en production et l’absence de script tiers.
  L’en-tête `X-Powered-By` est supprimé.
- JSON-LD sérialisé avec échappement des chevrons, de l’ampersand et des
  séparateurs U+2028/U+2029 : une valeur contenant `</script>` ne ferme plus la
  balise. La fabrique de route refuse toute permission déclarée sur une route
  publique.

### Chaîne de dépendances

- `npm audit --omit=dev` est la garde de production et doit rester à zéro avant
  chaque déploiement. `npm audit` complet l’est également après cette tranche.
- Next.js 16.5.0 remplace 15.5.x : la version précédente cumulait une RCE de
  l’optimiseur d’images, des empoisonnements de cache et une fuite de cookie
  HttpOnly. La convention `middleware.ts` a été migrée vers `proxy.ts`.
- Zod 4.6.7 remplace Zod 3.25, Sharp 0.35.6 remplace 0.33.5, et le résolveur de
  formulaires passe en version 7. Le schéma `z.record` a été aligné sur l’API
  Zod 4 (clé explicite).
- Prisma reste épinglé à `6.12.0` : les versions 6.19.x tirent `deepmerge-ts` et
  `effect` vulnérables dans la chaîne de configuration. Le client et la CLI sont
  alignés sur la même version exacte, puis le client est régénéré.
- Vitest 5.1.2 et Vite 7 remplacent Vitest 2/Vite 5. La configuration utilise
  deux projets explicites (`backend` en node, `frontend` en jsdom), car
  `environmentMatchGlobs` a disparu.
- `allowScripts` est limité aux paquets qui en ont besoin (`sharp`, Prisma,
  `unrs-resolver`). Les correctifs transitifs `cross-spawn`, `ws` et
  `brace-expansion` sont appliqués par `npm audit fix`.

### Base de données

- Migration initiale PostgreSQL générée dans
  `prisma/migrations/20250913000000_init/`.
- Modèles ajoutés : attributions de chantier, jetons de réclamation, clés
  d’idempotence, champs d’audit `requestId` et `userAgent`.
- Index unique `attributions_chantier_cle_active_key` : un seul chef actif par
  chantier, tout en conservant un historique illimité.
- Migration `20250914000000_invariants_metier` : déduplication des attributions
  actives, réalignement de `cle_active`, contraintes CHECK de cohérence et de
  borne d’avancement, index de purge de l’audit. Elle n’a pas encore été
  appliquée contre une instance PostgreSQL réelle.

## Preuves

| Vérification                          | Résultat                                                                                               |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `npx vitest run`                      | 99 fichiers, 564 tests verts (projets backend et frontend)                                             |
| `npx tsc --noEmit`                    | vert                                                                                                   |
| `npx eslint .`                        | 0 erreur, 4 avertissements (3 `console` préexistants dans `scripts/`, 1 compatibilité React Hook Form) |
| `npm run build`                       | vert, 25 pages statiques générées, 8 routes API et proxy Next.js                                       |
| `npm audit` et `npm audit --omit=dev` | 0 vulnérabilité connue                                                                                 |
| `prisma validate`, `prisma generate`  | verts, Prisma 6.12.0                                                                                   |

## Points de sécurité résiduels

1. **IP de confiance** : `X-Forwarded-For` puis `X-Real-IP` sont lus sans
   vérification du proxy. Si l’infrastructure ne les écrase pas, la limitation
   anonyme est contournable. À fixer côté déploiement ou à rendre configurable
   avant exposition publique.
2. **RLS absente** : la connexion Prisma est privilégiée. Une erreur
   d’autorisation applicative ne serait pas rattrapée par PostgreSQL.
3. **Vérification email locale** : `emailVerifieLe` est lu en base mais aucun
   mécanisme ne le synchronise depuis `email_confirmed_at` Supabase. Le
   provisionnement doit le renseigner, sinon un client légitime reçoit
   `EMAIL_NON_VERIFIE` ; un webhook ou une réconciliation est à ajouter.
4. **CSP** : `script-src` et `style-src` conservent `unsafe-inline` pour
   compatibilité Next.js. Une CSP à nonce est souhaitable après stabilisation
   des scripts tiers.
5. **Champs d’authentification hérités** : `motDePasseHash`,
   `twoFactorSecret` et la table `sessions` ne sont plus utilisés mais restent au
   schéma. Ils doivent être supprimés dans une migration dédiée, après retrait des
   mocks.
6. **Jeton de réclamation** : la route de réclamation est livrée, mais aucun
   canal de livraison email n’existe encore. Le jeton reste donc inaccessible au
   client final et la route publique ne l’expose pas.
7. **Tests d’intégration** : les tests actuels utilisent des ports et des
   doublures. Aucun test ne s’exécute contre PostgreSQL, Supabase ou Upstash.
8. **Baselining** : une base déjà créée par `prisma db push` doit être baselinée
   et la migration d’invariants appliquée après vérification des données. La
   migration n’a pas encore été exécutée sur PostgreSQL dans cet environnement.
9. **Idempotence longue** : la réponse d’un gestionnaire qui dépasse le TTL ne
   peut plus écraser la réservation suivante, mais ses effets métier ont déjà eu
   lieu. La durée par défaut de 24 h impose de garder les gestionnaires courts.
10. **Audit non bloquant** : une panne de journalisation n’annule pas l’action
    métier. C’est un choix de disponibilité à confronter à la politique de
    rétention et de preuve.
11. **Révocation des access tokens** : un JWT Supabase reste valide jusqu’à son
    expiration, même après déconnexion ; la désactivation du compte est bien
    contrôlée en base à chaque requête. Une révocation immédiate par session
    demanderait un magasin de sessions ou une liste de révocation.

## Prochaines tranches

1. Brancher le client Supabase, le rafraîchissement de session et les écrans sur
   les routes réelles, puis retirer les mocks.
2. Ajouter la livraison email du jeton de réclamation et la page client qui
   appelle la route authentifiée.
3. Implémenter les téléversements signés, les webhooks CinetPay et les emails
   transactionnels avec vérification de signature.
4. Ajouter la RLS, un rôle PostgreSQL restreint et les tests d’intégration.
5. Supprimer l’authentification héritée et les colonnes de mot de passe.
6. Décider du mode de confiance proxy et documenter la topologie de déploiement.

## Variables et fournisseurs à fournir

Projet Supabase, clé publishable, URL du site, pepper de journalisation,
Upstash, domaine définitif, stockage objet, fournisseur email et identifiants
CinetPay. La clé serveur Supabase reste optionnelle et n’est pas consommée par
le backend actuel. Voir `.env.example`.

## Tranche 02 — tunnel de devis réel et hygiène du dépôt

Date : 2026-12-05.

### Tunnel public

- `POST /api/public/devis` est désormais appelé par un client navigateur
  dédié (`src/frontend/lib/api-devis.ts`), avec en-têtes explicites,
  `credentials: same-origin`, cache désactivé et clé d'idempotence générée
  une fois par session de saisie.
- Le contrat `DemandeDevisPublique` vit dans `src/shared/contracts/devis.ts`.
  Les listes de types et de projets sont partagées, mais le serveur reste seul
  juge du schéma strict et des valeurs admises.
- Le champ `details` (`typeProjet`, `whatsapp`) est validé en liste blanche,
  stocké dans le JSONB `Devis.details` et ne contient aucune donnée
  d'autorisation.
- Le tunnel exige un nom, normalise le téléphone et l'email, affiche les
  erreurs serveur sans quitter le formulaire et n'affiche que la référence
  validée par le serveur. Le faux téléversement et la fausse Server Action
  ont été supprimés.
- Les échecs 400, 413, 429, 5xx, réseau et réponse illisible ont des messages
  distincts et sûrs ; aucune référence n'est fabriquée côté client.

### Suppressions confirmées

- Neuf schémas partagés jamais importés (`auth`, `commande`,
  `demande-achat`, `devis`, `incident-hse`, `lead`, `plan`, `rapport`,
  `simulateur`), `src/shared/constants/statuts.ts` et
  `src/shared/types/index.ts`.
- Trois tonneaux sans consommateur (`components/sections`,
  `components/signature`, `components/ui`) et le CSS
  `public/textures/fonds.css`.
- Dépendances `@radix-ui/react-accordion`, `date-fns-tz` et `tsx` ; scripts
  `db:push` et `db:seed` (le fichier `prisma/seed.ts` n'existait pas) ;
  `playwright.config.ts` et `test:e2e` sans aucun test E2E. L'audit visuel
  utilise désormais directement `@playwright/test`.
- Exports morts retirés de `tokens.ts`, `site.ts`, `jalon-timeline.tsx`,
  `journal.ts`, `authorization.ts`, `permissions.ts` et
  `source-publique-demo.ts`.
- `prisma/migrations/` n'est plus ignoré : l'initiale et la migration
  d'invariants sont désormais versionnées.
- `README.md` et `.env.example` ne promettent plus CinetPay, R2, Resend,
  Sentry, Auth.js ni `NEXT_PUBLIC_APP_NAME`. Les fournisseurs futurs seront
  documentés avec leur code, pas avant.
- Dépendances admin inutilisées retirées et `npm audit fix` appliqué :
  l'application admin repasse à 0 vulnérabilité, avec 197 fichiers et 1 800
  tests toujours verts.
- CSP resserrée : plus aucune origine CinetPay ni R2, `frame-src 'none'` et
  aucun proxy d'image distant. Les intégrations futures devront déclarer leurs
  origines exactes.
- Primitives UI réellement utilisées : les sous-composants Card, Dialog, Select,
  Sheet et Table jamais importés ont été retirés, et les variantes de Badge et
  Button ne sont plus exportées. Le code applicatif ne conserve plus aucun
  export inutilisé ; les quatre-vingts exports restants appartiennent à la
  surface de démonstration `apps/admin`.
- Répertoires vides de l'ancien échafaudage backend supprimés : seuls
  `features/chantiers` et `features/devis` portent du code.

Les mocks d'écrans, les primitives UI et la source publique de démonstration
restent en place. L'analyse séparée de `apps/admin` ne signale aucun fichier
orphelin ; ses exports surdimensionnés restent une surface de mock assumée.

### Preuves de la tranche

| Vérification                         | Résultat                                      |
| ------------------------------------ | --------------------------------------------- |
| `npx vitest run`                     | 100 fichiers, 576 tests verts                 |
| `npx tsc --noEmit`                   | vert                                          |
| `npx eslint .`                       | 0 erreur, 4 avertissements connus             |
| `npm run format:check`               | vert                                          |
| `npm run build`                      | vert, 25 pages statiques, 8 routes API, proxy |
| `npm run audit:prod`                 | 0 vulnérabilité                               |
| `npm run test:admin`                 | 197 fichiers, 1 800 tests verts               |
| `npm run typecheck:admin`            | vert                                          |
| `prisma validate`, `prisma generate` | verts, Prisma 6.12.0                          |

### Limites maintenues

- La page `/contact` conserve un succès simulé : elle est explicitement hors
  de cette tranche et ne doit pas être présentée comme branchée.
- Les limites de sécurité listées plus haut restent ouvertes : RLS absente,
  confiance dans les en-têtes d'IP, livraison email du jeton de réclamation,
  téléversements, webhooks de paiement, MFA activable, rétention d'audit et
  tests d'intégration PostgreSQL/Upstash.

---

## Tranche du 2026-12-16 — Tâches payantes, notifications J-14, pièces de devis, espace client

Plan associé : `Progression/plan_notifications_espace_client.md` (lots A à G).
Résultat : 105 fichiers de tests, **608 tests verts** ; `tsc --noEmit` et
`eslint` sans erreur (1 avertissement préexistant sur react-hook-form).
`next build` volontairement non relancé sur cette session (consigne de
restriction mémoire) — à valider avant déploiement.

### Données (lot A)

- `Tache.montantFcfa` (`Decimal(12,0)` nullable) : une tâche devient une
  échéance de paiement quand un montant est posé.
- Nouveau modèle `FichierDevis` (nom d'affichage, chemin de stockage unique,
  MIME, taille, `devisId` nullable) avec index unique partiel de déduplication
  des notifications `PAIEMENT_TACHE` sur `(user_id, metadata->>'tacheId')`.
- Migration manuelle `20251216000000_taches_et_pieces_devis`.

### Gestion des tâches côté chef de projet (lot B)

- Nouvelle permission `projects.tasks.manage` (CHEF_DE_PROJET + SUPER_ADMIN).
- `features/taches` : schéma strict (dates ISO en chaîne, conversion en `Date`
  dans le service pour une double validation idempotente), service avec
  périmètre chantier et audit, dépôt Prisma, routes
  `/api/admin/chantiers/[id]/taches` (GET, POST) et `[tacheId]` (PATCH, DELETE).

### Notifications d'échéance J-14 (lot C)

- `features/notifications` : service de notifications `PAIEMENT_TACHE` adressées
  au client propriétaire, dédupliquées par index unique **et** re-vérification
  service ; dépôt Prisma borné (200 tâches max, statuts actifs uniquement).
- Cron `POST /api/cron/notifications-paiement` : secret partagé comparé à temps
  constant (`timingSafeEqual`), 503 si non configuré, horizon 14 jours.
- `ApiErrorCode` étendu (`SERVICE_INDISPONIBLE`) ; `CRON_SECRET` et
  `STOCKAGE_PIECES_CHEMIN` requis en production (`verifierProduction`).

### Pièces jointes du devis (lot E)

- **Upload binaire, pas multipart** : `POST /api/devis/fichiers?nom=...` avec le
  fichier en corps brut ; lecture en flux bornée (10,5 Mo) réutilisée par
  `readJsonBody` ; rate-limit strict (10/heure/IP) ; accès public (le visiteur
  n'a pas encore de compte), CSRF neutralisé car aucun jeton n'est émis.
- Le type MIME est décidé par **octets magiques** (PDF, PNG, JPEG, WEBP) —
  jamais par le client ; exécutables ELF/MZ, HTML et scripts refusés.
- Nom d'affichage aseptisé (anti-traversée, anti-caractères de contrôle) ;
  stockage privé sous `fichiers-devis/<uuid>.<ext>`, écriture atomique,
  répertoire hors `public/`, jamais servi en direct ; pièce orpheline
  rattachable 24 h (défense : revalidation en service du lot entier).
- Soumission du devis : `details.pieces` (≤ 5 UUID) et `details.fraisDemande`
  (littéral 25 000 FCFA imposé serveur, non bloquant) ; liaison après création
  du devis, demande entière refusée si une pièce manque.

### Espace client de suivi (lot D)

- `features/suivi-client` : lecture seule, scoping strict `userId` ; un chantier
  d'autrui renvoie 404 (jamais 403, qui révélerait l'existence).
- Pages RSC `/compte/chantier` (liste, avancement, échéance) et
  `/compte/chantier/[id]` (échéance mise en évidence à ≤ 14 jours, programme des
  tâches) ; identité via cookie de session vérifié cryptographiquement
  (`identiteClient` réutilisant le vérificateur JWT du conteneur), redirection
  vers `/compte/connexion?callbackUrl=...` sinon ; `/compte` redirige vers la
  liste.

### Divers (lot F)

- `site-header.tsx` : conteneur `max-w-content` pour l'aplomb exact avec le
  hero ; test de géométrie ajouté.

### Restes ouverts

- Purge cron des pièces orphelines de plus de 24 h (la fenêtre est appliquée à
  la liaison ; la suppression disque reste à programmer).
- Livraison des notifications (email/WhatsApp) : seule la persistance existe.
- Adaptateur HTTP du back-office Tauri vers ces nouvelles routes (l'UI tâches
  admin reste sur les mocks, conformément à la consigne).
- Paiement en ligne des échéances (hors périmètre, frais non bloquants).
