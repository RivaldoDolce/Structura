# STRUCTURA

Plateforme numérique du groupe STRUCTURA : vitrine publique, tunnel de
conversion, espace client et back-office d'exploitation. Le dépôt contient
aujourd'hui le site public, une base backend de production et un back-office
administratif encore isolé dans `apps/admin`.

## État du dépôt

- **Site public** : pages Ingénierie, Ébénisterie, Plans et Immobilier,
  portfolio, contact, devis et rendez-vous. Le tunnel `/devis` appelle désormais
  l'API réelle et n'invente plus de référence côté navigateur.
- **Backend** : API Next.js, authentification Supabase vérifiée côté serveur,
  autorisation par permissions, validation Zod, idempotence, limitation de
  débit partagée et journal d'audit sans donnée personnelle.
- **Base de données** : PostgreSQL avec Prisma 6.12 et migrations versionnées.
- **Back-office** : application Vite indépendante dans `apps/admin`, alimentée
  par des données de démonstration. Elle n'est pas encore branchée sur l'API.
- **Mocks** : les écrans de démonstration et la source publique de démonstration
  restent volontairement en place tant que leur remplacement n'est pas livré.

## Stack

| Couche              | Choix                                                               |
| ------------------- | ------------------------------------------------------------------- |
| Framework           | Next.js 16.5, App Router, runtime Node.js                           |
| Langage             | TypeScript strict                                                   |
| Interface           | React 19, Tailwind CSS 4, primitives Radix                          |
| Animations          | Motion, GSAP, Lenis                                                 |
| Formulaires         | React Hook Form et Zod                                              |
| Base de données     | PostgreSQL, Prisma 6.12                                             |
| Authentification    | Supabase Auth, JWT vérifié par JWKS ou HS256                        |
| Limitation de débit | Upstash Redis REST en production, mémoire en développement          |
| Tests               | Vitest 5 et Testing Library ; Playwright pour l'audit visuel manuel |
| Qualité             | ESLint, Prettier, Husky                                             |

Les paiements, le stockage de fichiers, les emails transactionnels et le
monitoring ne sont pas branchés. Aucune variable d'environnement ne doit être
ajoutée pour ces intégrations avant que leur code n'existe.

## Architecture

```text
src/app/                 Routes Next.js, API et pages
src/backend/             Logique serveur, jamais importée par le navigateur
  audit/                 Journal d'audit, hachage d'IP, rédaction
  core/                  Environnement, erreurs, conteneur
  features/              Cas d'usage par domaine
  http/                  Pipeline HTTP, corps, CORS, idempotence, réponses
  security/              JWT, session, permissions, limitation de débit
src/frontend/            Composants, hooks et clients du site public
src/shared/              Contrats réellement partagés
packages/contracts/      Contrats de rôles et permissions pour l'interface
prisma/                  Schéma et migrations versionnées
apps/admin/              Back-office Vite autonome, encore sur mocks
```

Règles de dépendance :

```text
src/app/      -> src/frontend/ et src/backend/
src/frontend/ -> src/shared/ uniquement
src/backend/  -> src/shared/ uniquement
src/shared/   -> aucune dépendance applicative
```

Le navigateur ne parle jamais Prisma ni aux services internes : il appelle les
routes `/api/*`. La matrice de permissions de `packages/contracts` sert
uniquement à l'affichage ; l'autorité serveur est
`src/backend/security/permissions.ts`.

## Sécurité

Chaque route traverse un pipeline ordonné : méthode, limitation de débit,
jeton, contrôle CSRF, authentification, permission, corps borné, validation
Zod, idempotence, traitement, audit et réponse. Les erreurs sont génériques et
portent un identifiant de requête.

- Le rôle, le statut du compte et l'appartenance sont relus en base après le
  JWT ; les métadonnées du jeton ne font jamais autorité.
- Les rôles internes exigent un second facteur (`aal2`). Un client doit avoir
  une adresse vérifiée.
- Les mutations par cookie exigent une origine exacte et
  `Sec-Fetch-Site: same-origin`. Les clients Bearer/Tauri sont contrôlés par
  leur origine CORS déclarée.
- Les corps sont bornés avant lecture, les schémas sont stricts, et les clés
  d'idempotence sont hachées avec un poivre serveur.
- Les ressources d'un autre client répondent 404 ; un chef de projet hors
  périmètre reçoit 403 ; un administrateur ne contourne pas les périmètres
  métier.
- La production refuse de démarrer sans TLS PostgreSQL, HTTPS Supabase,
  `APP_ORIGIN`, poivre d'au moins 32 caractères et Upstash partagé.

Limites connues, à traiter avant une exposition à grande échelle :
aucune politique RLS PostgreSQL, confiance dans les en-têtes d'IP du reverse
proxy, livraison du jeton de réclamation par email non branchée, absence de
téléversement antivirus, de webhook de paiement, de MFA activable et de
rétention automatique des journaux. La CSP conserve `unsafe-inline` pour les
scripts et styles générés par Next.js.

## Démarrage

Prérequis : Node.js 22.12 minimum, npm et une base PostgreSQL accessible.

```bash
npm ci
cp .env.example .env
npm run db:generate
npx prisma migrate deploy
npm run dev
```

Le site est servi sur `http://localhost:3000`. `.env` est lu à la fois par
Next.js et par la CLI Prisma ; ce fichier ne doit jamais être versionné. Les
migrations doivent être appliquées avant tout démarrage qui interroge la base. Une base créée
autrefois avec `prisma db push` doit être baselinée avant `migrate deploy` ;
la procédure est décrite dans `Progression/plan_backend.md`.

Back-office de démonstration :

```bash
npm --prefix apps/admin install
npm run dev:admin
```

## Variables critiques

```env
DATABASE_URL=postgresql://user:password@host:5432/structura?sslmode=require
NEXT_PUBLIC_SUPABASE_URL=https://projet.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
APP_ORIGIN=http://localhost:3000
JOURNAL_IP_PEPPER=openssl-rand-hex-32
UPSTASH_REDIS_REST_URL=https://...upstash.io
UPSTASH_REDIS_REST_TOKEN=...
NEXT_PUBLIC_WHATSAPP_NUMBER=+237600000000
```

`NEXT_PUBLIC_SUPABASE_URL` est nécessaire au build : la CSP fige cette
origine. `SUPABASE_JWT_SECRET` reste facultatif et ne doit être renseigné que
si le projet émet encore des JWT HS256. `SUPABASE_SECRET_KEY` n'est consommé
par aucun code actuel et ne doit jamais être préfixé par `NEXT_PUBLIC_`.
`TAURI_ORIGINS` liste les origines exactes du back-office Tauri, séparées par
des virgules.

## Scripts

```bash
npm run dev              # Serveur de développement
npm run build            # Build de production
npm start                # Serveur de production
npm run lint             # ESLint
npm run typecheck        # TypeScript
npm test                 # Tests unitaires et d'intégration
npm run format:check     # Vérification Prettier
npm run db:generate      # Client Prisma
npm run db:migrate       # Nouvelle migration en développement
npm run dev:admin        # Back-office Vite
npm run build:admin      # Build du back-office
npm run test:admin       # Tests du back-office
npm run audit:prod       # Audit des dépendances de production
```

Le hook Husky `.husky/pre-commit` exécute `lint-staged` sur les fichiers
indexés avant chaque commit. `format:check` couvre le socle Next.js ;
`apps/admin`, application Vite autonome, est formaté dans son propre
périmètre.

## Validation avant livraison

```bash
npx prisma validate
npx prisma generate
npx vitest run
npm run typecheck
npm run lint
npm run build
npm run audit:prod
npm run test:admin
npm run typecheck:admin
```

`prisma validate` exige une `DATABASE_URL` PostgreSQL syntaxiquement valide.
`prisma generate` n'ouvre aucune connexion et reste utilisable hors ligne.

## Migrations

Les migrations de `prisma/migrations/` sont versionnées et font partie du
code relu. En production :

```bash
npx prisma migrate deploy
```

Ne jamais utiliser `prisma db push` sur une base de production. La migration
`20250914000000_invariants_metier` ajoute les contraintes d'attribution et
d'avancement ; elle échoue volontairement si les données existantes violent
ces invariants.

## Déploiement

Le projet se déploie comme une application Next.js Node.js avec PostgreSQL.
Le build Netlify de prévisualisation utilise
`npm run db:generate && npm run build`. En production, le reverse proxy doit
écraser `X-Forwarded-For` et `X-Real-IP`, et l'application ne doit être
joignable qu'à travers lui. Upstash est obligatoire : sans magasin partagé,
la limitation de débit serait remise à zéro à chaque instance.

Services nécessaires aujourd'hui : PostgreSQL, Supabase Auth et Upstash.
Cloudflare R2, CinetPay, Resend et Sentry ne sont pas intégrés.

## Documentation

- [Guide de développement](./docs/Guide/GUIDE_DEVELOPPEMENT_APP.md)
- [Cahier des charges technique](./docs/cahier_des_charges_technique.md)
- [Implémentation backend](./docs/Guide/implementation%20backend.md)
- [Plan backend](./Progression/plan_backend.md)
- [Évolutions backend](./Progression/evolution_backend.md)

## Licence

Propriétaire. Tous droits réservés.

_STRUCTURA — L'ingénierie qui construit en confiance. Yaoundé, Cameroun._
