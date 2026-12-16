# Évolution — Déploiement preview du frontend (Netlify)

Date : 2026-09-29
Branche : `feat/backoffice` (branche de production du site Netlify)
Plan associé : `Progression/plan_deploiement_netlify.md`

## Ce qui a été livré

- **`netlify.toml`** (nouveau) : build `npm run db:generate && npm run build`, publish `.next`,
  `NODE_VERSION = 22`. Aucun pin de l'adaptateur Next.js (recommandation officielle : Netlify
  installe et met à jour automatiquement l'adaptateur OpenNext, qui provisionne le middleware en
  edge function et les pages en functions). Les en-têtes de sécurité restent déclarés **une seule fois**
  dans `next.config.ts` — pas de duplication ici.
- **`README.md` §Déploiement** : section « Netlify (prévisualisation du frontend) » ajoutée
  au-dessus du plan Vercel restant, pour que la doc reflète le canal de publication réel.
- **Périmètre du projet racine** (le monorepo `apps/` et `packages/` arrivait de l'extérieur) :
  - `tsconfig.json` : `apps/` exclu du typecheck racine — c'est une app Vite autonome avec ses
    propres alias (`@/*`, `@contracts/*`) ; la checker depuis la racine cassait `next build`.
    `packages/` reste inclus : les contrats sont partagés et doivent rester vérifiés.
  - `eslint.config.mjs` : `apps/**` ajouté aux `ignores` (config ESLint dédiée dans `apps/admin`).
  - Résultat : `npm run lint` → **0 erreur** (6 warnings préexistants sur `scripts/`), contre
    1 erreur avant (dans `apps/admin`).
- **`Progression/plan_deploiement_netlify.md`** : constats, décisions, étapes dashboard, risques.

## Preuves (mesurées, non déduites)

| Vérification                                                                                                            | Résultat                                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run db:generate` sans `DATABASE_URL`                                                                               | OK, 429 ms (client Prisma généré)                                                                                                                                               |
| `npm run build` (arbre de travail initial de la session)                                                                | OK — 28 routes, toutes statiques (`○`/`●`), `ƒ Middleware`                                                                                                                      |
| `npm run build` sur **HEAD `6dfb152`** (copie isolée `git archive` dans `/tmp/opencode`, hors arbre de travail partagé) | **OK** — même 28 routes, c'est exactement ce que Netlify build                                                                                                                  |
| `npm run lint`                                                                                                          | 0 erreur / 6 warnings préexistants                                                                                                                                              |
| `npm run typecheck`                                                                                                     | 1 erreur : `src/shared/types/index.ts(7,9) RoleKey` — migration back-office en cours dans une session parallèle, hors périmètre de ce lot (décision validée : ne pas y toucher) |

## Ce qui reste à faire (manuel, dashboard Netlify)

1. `app.netlify.com` → _Add new site_ → _Import an existing project_ → GitHub →
   `RivaldoDolce/Structura` (le repo est déjà synchronisé : HEAD = `origin/feat/backoffice`).
2. Branche de production `feat/backoffice`, base directory `/`, build et publish lus dans
   `netlify.toml`.
3. Variables de build : `NEXT_PUBLIC_APP_URL` (canonical, `metadataBase`, sitemap, JSON-LD) et
   `NEXT_PUBLIC_WHATSAPP_NUMBER` (sinon le bouton WhatsApp ne se rend pas — comportement voulu).
4. Publication : sur l'offre gratuite, un projet est **privé par défaut** jusqu'à publication
   explicite — bouton _Publish site_ à ne pas rater, sinon le client ne peut pas voir l'URL.
5. Contrôle de recette : `/`, `/portfolio`, `/plans/ST-VILLA-R1-PAD`, `/devis`, `robots.txt`,
   `sitemap.xml`, puis mobile 360 px.

## Point d'attention pour la suite

- Netlify build **ce qui est poussé**, pas l'arbre de travail local : le build vert ci-dessus
  porte sur `6dfb152`, sans les fichiers non suivis de la session back-office (`apps/`,
  `packages/`, migration `roles.ts`).
- Conséquence : la migration back-office doit être **verte en typecheck avant d'être poussée**,
  sinon le build Netlify échouera — l'ancien site restera en ligne (Netlify conserve le dernier
  déploiement valide), aucun risque pour le client.
- Aucune variable secrète posée : le socle backend est développé mais non déployé
  (`DATABASE_URL`, Supabase, `JOURNAL_IP_PEPPER`, `CINETPAY_*`, `R2_*`, `UPSTASH_*`,
  `RESEND_*` hors périmètre de la preview Netlify). Voir `.env.example` et
  `Progression/evolution_backend.md`.
- `.env` reste gitignoré : rien ne part vers GitHub ni vers Netlify.
