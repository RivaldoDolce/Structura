# Plan — Déploiement preview du frontend sur Netlify

Date : 2026-09-29
Branche : `feat/backoffice` (branche de production du site preview)
Objectif : donner au client une URL publique à jour à chaque push, **sans** mettre en place le
backend (base, auth, paiements restent hors périmètre).

## Constats de départ (vérifiés, pas supposés)

- `npm run build` passe en local : **28 routes générées, toutes statiques** (`○` / `●`), aucune
  page serveur dynamique, aucun `fetch` ni appel Prisma dans `src/app`.
- `src/app/api/**` ne contient aucun `route.ts` : le runtime Next.js n'a pas de fonction serveur
  à provisionner à ce jour, seul le **middleware** (redirections d'auth, en-têtes) doit tourner.
- Tous les liens de `NAVIGATION.public` pointent vers des pages existantes : aucun lien mort
  exposé au client.
- `.env` n'expose **aucune** variable `NEXT_PUBLIC_*` : `SITE_URL` retombe sur
  `https://structura-cm.com` et le bouton WhatsApp ne se rend pas sans numéro.
- `.env` est bien gitignoré : aucun secret ne part vers GitHub ni vers Netlify.

## Décisions

| Sujet                 | Décision                                                            | Pourquoi                                                                                         |
| --------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Runtime               | Adaptateur OpenNext installé **automatiquement** par Netlify        | recommandation officielle : ne pas épingler `@netlify/plugin-nextjs`                             |
| Mode                  | Connexion GitHub (pas de CLI)                                       | build reproductible à chaque push, l'ancien site reste en ligne si un build échoue               |
| Branche de production | `feat/backoffice`                                                   | c'est l'état réel à montrer au client                                                            |
| Build                 | `npm run db:generate && npm run build`                              | client Prisma prêt dès que des Server Components l'importeront ; idempotent, sans `DATABASE_URL` |
| Publish               | `.next`                                                             | consommé par l'adaptateur Next.js, jamais `out/`                                                 |
| Node                  | `22`                                                                | même version que l'environnement local (`v22.23.2`)                                              |
| En-têtes              | laissés dans `next.config.ts`                                       | source unique, l'adaptateur les applique — pas de duplication dans `netlify.toml`                |
| Variables             | `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_WHATSAPP_NUMBER` côté dashboard | seules variables lues au build, aucune secrète en `NEXT_PUBLIC_`                                 |

## Étapes

1. **Préparer le dépôt** (ce plan) :
   - `netlify.toml` : build, publish, Node version.
   - `README.md` : section déploiement alignée sur Netlify (le doc annonçait Vercel).
2. **Valider en local** la commande exacte de Netlify :
   `npm run db:generate && npm run build` → doit sortir 28 routes statiques.
3. **Étapes manuelles côté Netlify** (dashboard, non automatisables depuis la machine) :
   1. `app.netlify.com` → _Add new site_ → _Import an existing project_ → GitHub →
      `RivaldoDolce/Structura`.
   2. Production branch = `feat/backoffice`, base directory `/`, build et publish repris du
      `netlify.toml` (`npm run db:generate && npm run build` / `.next`).
   3. _Site configuration_ → _Environment variables_ : `NEXT_PUBLIC_APP_URL` (URL du site),
      `NEXT_PUBLIC_WHATSAPP_NUMBER`. Les `NEXT_PUBLIC_*` sont inlinées à la compilation :
      **un changement de valeur impose un rebuild**, pas seulement un redéploiement.
   4. Premier build, puis contrôle : `/`, `/portfolio`, `/plans/ST-VILLA-R1-PAD`, `/devis`,
      `robots.txt`, `sitemap.xml`.
   5. Chaque push sur `feat/backoffice` met à jour le site ; toute autre branche reçoit une
      URL de Deploy Preview dédiée.
4. **Documenter** le bilan dans `Progression/evolution_deploiement.md`.

## Hors périmètre (rappel)

- Pas de backend : aucune variable `DATABASE_URL`, `AUTH_SECRET`, `CINETPAY_*`, `R2_*`,
  `UPSTASH_*`, `RESEND_*` n'est posée sur Netlify à ce stade.
- Les routes `/compte`, `/gestion`, `/admin`, `/blog`, `/lp/[campagne]`, `/rendez-vous`
  n'existent pas encore : elles rendront le `not-found` — aucun lien du site public n'y mène.
- Domaine custom (`structura-cm.com`) : à brancher plus tard, en fin de projet.

## Risques identifiés

| Risque                                         | Impact                                                    | Parade                                                                    |
| ---------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL` absent                   | sitemap, canonical et OG pointent vers `structura-cm.com` | variable posée au build + rebuild après changement                        |
| Cache `.next` Netlify                          | build périmé                                              | Netlify invalide le cache automatiquement ; sinon _Clear cache and retry_ |
| `npm ci` / `husky` en CI                       | `prepare` échoue si `.git` absent                         | connexion GitHub → `.git` présent, aucun risque                           |
| Push sans rebuild après changement de variable | valeurs inlinées périmées                                 | rebuild obligatoire (les `NEXT_PUBLIC_*` sont inlinées à la compilation)  |
