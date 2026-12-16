# Plan Backend — STRUCTURA

> **Lot : socle backend sécurisé (tranche 01)** — autorisation, session vérifiée,
> noyau HTTP, audit, jetons, demandes de devis et chantiers.
> Rédigé avant implémentation (TDD).

## 1. État constaté

- `docs/Guide/implementation backend.md` : Supabase Auth comme unique autorité
  d'identité, autorisation centralisée, audit, RLS, ordre par phases.
- `src/backend/` : cinq fichiers seulement, aucune route `src/app/api`.
- `prisma/schema.prisma` : modèles métier existants, mais aucune attribution
  de chantier, aucun jeton de réclamation, aucune clé d'idempotence.
- `packages/contracts/permissions.ts` : matrice destinée au filtrage de l'admin,
  plus permissive que le guide (devis pour le chef de projet, commerce pour
  l'administrateur). Elle ne peut pas servir d'autorité serveur.
- Champs d'authentification hérités (`motDePasseHash`, `twoFactorSecret`,
  `Session.token`) : à retirer dans une migration dédiée, jamais réutilisés.

### Décision structurante

Le backend applique sa propre politique, volontairement plus restrictive que
la matrice d'ergonomie. Le rôle est toujours chargé en base après vérification
du jeton ; aucune permission n'est lue depuis un corps, un cookie ou les
métadonnées Supabase.

## 2. Modèle de menace

| Menace                                                    | Contre-mesure testée                                                 |
| --------------------------------------------------------- | -------------------------------------------------------------------- |
| Jeton forgé, expiré, mauvais auditoire, algorithme `none` | Signature JWKS, liste blanche d'algorithmes, `iss`/`aud`/`exp`/`sub` |
| Rôle déclaré dans le jeton ou le corps                    | Rôle chargé en base, aucune permission lue depuis le jeton           |
| Compte interne en `aal1`                                  | Exigence `aal2` côté serveur                                         |
| Compte désactivé, email non confirmé                      | Contrôle du profil avant toute opération                             |
| IDOR                                                      | Périmètre par attribution active, propriété comparée côté serveur    |
| Attribution par un chef de projet                         | Permission `projects.assign` réservée au propriétaire                |
| Rejeu, double soumission                                  | Clé d'idempotence liée à une empreinte, conflit si différente        |
| Spam de devis                                             | Limitation par IP hachée, honeypot, schéma strict                    |
| Corps énorme, JSON invalide, type menteur                 | Taille contrôlée, `Content-Type` imposé, `.strict()`                 |
| CSRF                                                      | `Origin` et `Sec-Fetch-Site` sur mutation par cookie                 |
| Fuite de secrets dans les journaux                        | Rédaction récursive, IP hachée, troncature                           |
| Fuite d'erreur                                            | Enveloppe stable, message générique, identifiant de requête          |

## 3. Périmètre

**Inclus** : configuration validée, permissions, autorisation, session JWT
Supabase, noyau HTTP, audit, jetons, idempotence, devis public,
chantiers (liste, détail, avancement, attribution, révocation), routes API,
modèles Prisma associés.

**Exclu** : branchement des écrans (mocks conservés), téléversement effectif,
RLS, webhooks CinetPay, emails, activation MFA, suppression de l'auth héritée.

## 4. Ordre TDD

1. Permissions et interdictions du guide.
2. Autorisation (compte, MFA, permission, périmètre, propriété).
3. Session (signature, revendications, algorithmes).
4. Limitation de débit (fenêtre, indépendance, panne).
5. Audit (rédaction, hachage, troncature, panne).
6. Jetons (entropie, hachage, usage unique, expiration, réclamation).
7. Configuration (secrets publics, production).
8. Noyau HTTP (méthode, CSRF, corps, schéma, statuts, en-têtes).
9. Devis (validation, honeypot, référence, idempotence, audit).
10. Chantiers (périmètre, avancement, attribution, révocation).

## 5. Codes d'erreur

| Code                      | Statut |
| ------------------------- | ------ |
| `UNAUTHORIZED`            | 401    |
| `COMPTE_DESACTIVE`        | 403    |
| `EMAIL_NON_VERIFIE`       | 403    |
| `MFA_REQUIRED`            | 403    |
| `FORBIDDEN`               | 403    |
| `INTROUVABLE`             | 404    |
| `CONFLIT`                 | 409    |
| `TROP_DE_REQUETES`        | 429    |
| `CHARGE_TROP_VOLUMINEUSE` | 413    |
| `TYPE_NON_SUPPORTE`       | 415    |
| `METHODE_NON_AUTORISEE`   | 405    |
| `CSRF_REFUSE`             | 403    |
| `VALIDATION`              | 400    |
| `INTERNE`                 | 500    |

## 6. Critères de sortie

- Tests backend verts, `tsc`, `eslint`, `next build` verts.
- Mocks conservés, frontend inchangé.
- Toute route protégée répond 401 sans session et 403 sans permission.
- Aucun secret, jeton ou IP brute dans les journaux.

## 7. À fournir par le client

Projet Supabase et clés, domaine définitif, stockage objet et rétention,
politique de conservation des journaux et données personnelles.

## 8. État d’avancement après implémentation

La tranche 01 et son durcissement sont implémentés. Les mocks ne sont pas
supprimés : le backend est prêt à les remplacer sans changer les contrats d’écran.

### Routes livrées

| Route                                             | Méthode | Accès                          | Limite  | Corps |
| ------------------------------------------------- | ------- | ------------------------------ | ------- | ----- |
| `/api/sante`                                      | GET     | public                         | 60/min  | —     |
| `/api/public/devis`                               | POST    | public, idempotent             | 5/min   | 32 Ko |
| `/api/devis/reclamation`                          | POST    | client authentifié, idempotent | 10/min  | 2 Ko  |
| `/api/chantiers`                                  | GET     | authentifié                    | 120/min | —     |
| `/api/chantiers/[id]`                             | GET     | authentifié, périmètre         | 120/min | —     |
| `/api/chantiers/[id]/avancement`                  | PATCH   | `projects.progress.update`     | 30/min  | 4 Ko  |
| `/api/admin/chantiers/[id]/attributions`          | POST    | `projects.assign`              | 20/min  | 4 Ko  |
| `/api/admin/chantiers/[id]/attributions/[chefId]` | DELETE  | `projects.assign`              | 20/min  | —     |

Toutes les routes exposent `OPTIONS` pour le préflight CORS Tauri, forcent
`runtime = "nodejs"`, refusent les méthodes non prévues et renvoient
`X-Request-Id`.

### Durcissements de la tranche 02

- **Portée vérifiée dans la transaction** : l’avancement d’un chef de projet
  relit son attribution active sous le même verrou consultatif que
  l’attribution et la révocation. Une révocation concurrente ne peut plus se
  glisser entre le contrôle et l’écriture. L’attribution relit également la
  cible sous ce verrou : une désactivation ou un changement de rôle concurrent
  ne peut plus produire une attribution à un compte inactif.
- **Contraintes PostgreSQL** : une migration ajoute l’unicité logique de
  l’attribution active (`active` + `cle_active`), la borne 0–100 de
  l’avancement et l’index de purge de l’audit. La migration déduplique les
  données historiques avant de poser les contraintes.
- **Idempotence liée à la réservation** : la réponse n’est écrite que si la
  date d’expiration de la réservation correspond encore. Un traitement qui
  dépasse le TTL ne peut plus écraser la tentative suivante.
- **Origines** : les URL `APP_ORIGIN`, Supabase et Upstash doivent être des
  origines exactes, sans chemin ni identifiants. Le loopback IPv6 et les hôtes
  locaux sont refusés en production pour `APP_ORIGIN`, Supabase et Upstash ; les
  origines Tauri locales restent admises pour l’application de bureau.
  `DATABASE_URL` refuse un `sslmode` dupliqué ou ambigu, et Upstash impose
  HTTPS en production.
- **Upstash** : URL et jeton vont ensemble ; une clé Redis sans TTL est
  réparée atomiquement par le script Lua. La production refuse de démarrer
  sans Upstash : le magasin mémoire est réservé au développement et aux tests.
- **Proxy Next.js** : la convention `proxy.ts` remplace `middleware.ts`, sans
  changement de politique. Les pages de connexion ne bouclent plus vers
  elles-mêmes, les préfixes de chemin ne protègent plus des routes voisines et
  un point dans un chemin protégé ne contourne plus la redirection.
- **Journaux et limitation** : l’IP est canonicalisée avant le HMAC (IPv4
  mappée, formes IPv6 équivalentes), les zones IPv6 sont refusées et les formes
  équivalentes partagent désormais la même empreinte. Une IP illisible reste
  une clé commune, donc un refus par défaut et non un contournement.
- **Dépendances** : Node.js 22.12 minimum, Next.js 16.5.0 et
  `npm audit --omit=dev` comme garde de production. Next.js
  passe de 15 à 16.5.0 (correctif critique de l’optimiseur d’images), Zod de 3
  à 4.6.7, Sharp de 0.33 à 0.35.6, et Prisma reste épinglé à 6.12.0 car les
  versions 6.19.x tirent des dépendances de configuration vulnérables. Le
  banc de test passe à Vitest 5.1.2 et Vite 7 ; l’audit complet ne signale plus
  aucune vulnérabilité connue.
- **Journalisation** : Prisma ne journalise plus aucun paramètre SQL et l’acteur
  d’audit n’est persisté que s’il est un UUID valide.
- **Invariants de fabrique** : une route qui déclare une permission sans être
  authentifiée est refusée à la construction, au lieu d’ignorer silencieusement
  le contrôle. Une configuration future ne peut pas transformer une route
  publique en route à permission inopérante.
- **Données structurées** : le JSON-LD est sérialisé en échappant `<`, `>`,
  `&`, U+2028 et U+2029. Une valeur contenant `</script>` ne peut plus fermer
  la balise et injecter du HTML.
- **CSP** : le SDK JavaScript CinetPay, inutilisé, est retiré de `script-src` ;
  seules les sources de cadre et de connexion du prestataire restent
  autorisées. Un test de configuration verrouille HSTS, l’absence d’`unsafe-eval`
  en production et l’absence de script tiers.
- **Configuration** : la base de production exige TLS (`sslmode`), le secret
  JWT doit être distinct des clés Supabase, et la matrice serveur suit le guide :
  l’administrateur technique n’accède ni aux chantiers ni aux comptes, le chef
  de projet ne reçoit que `projects.progress.update`, jamais `projects.update`.
- **Réclamation de devis** : la route authentifiée `/api/devis/reclamation`
  accepte uniquement un client, un jeton opaque de 43 caractères et un corps
  strict de 2 Ko. La consommation est transactionnelle et conditionnelle :
  inconnu, expiré, déjà utilisé ou en conflit renvoie le même 404, sans oracle.
  Le rattachement du devis utilise un `updateMany` conditionnel sur un devis
  encore sans propriétaire ; un conflit force le rollback de la consommation et
  un jeton déjà utilisé n’est déclaré lié que si le jeton et le devis
  appartiennent au même compte. L audit ne contient ni jeton ni donnée
  personnelle.

### Divergences assumées par rapport au guide

1. **Chemins français** `/api/chantiers` au lieu de `/api/projects` : alignement
   sur le vocabulaire métier et les modèles Prisma existants.
2. **Un seul chef de projet actif par chantier** : le guide autorise plusieurs
   attributions actives ; la politique retenue est volontairement plus stricte.
   L invariant est garanti par `AttributionChantier.cleActive` (unique) et par un
   verrou consultatif PostgreSQL dans la transaction.
3. **Révocation par identifiant de chef** et non par identifiant d’attribution :
   l’API ne divulgue pas les identifiants d’attribution et reste idempotente.
4. **Matrice de permissions serveur plus restrictive** que
   `packages/contracts/permissions.ts` : la matrice d’interface ne sert qu’au
   filtrage visuel, jamais à l’autorisation.
5. **RLS non implémentée** : Prisma utilise une connexion privilégiée qui la
   contournerait. L autorisation applicative est aujourd hui l’unique barrière ;
   la RLS reste une défense en profondeur à ajouter avec un rôle PostgreSQL
   distinct.

### Écarts fonctionnels restants

- Livraison sécurisée du jeton de réclamation d’un devis : la route de
  réclamation est livrée, mais le jeton est généré et haché sans qu’aucun email
  ne le transmette encore. La route publique ne le renvoie pas.
- Branchement du client Supabase côté écrans, du proxy et du rafraîchissement
  de session : le backend accepte déjà les cookies Supabase SSR.
- Téléversement de fichiers, webhooks CinetPay, emails transactionnels,
  activation MFA et suppression des champs d’authentification hérités.
- Tests d’intégration PostgreSQL et application des migrations sur une base
  réelle.
- RLS, politique de rétention des journaux et supervision des échecs d’audit.

## 9. Prérequis de mise en production

- Node.js 22.12 minimum (exigence de Vitest 5 pour le banc de test) et Next.js
  16.5.0. `DATABASE_URL` avec un rôle PostgreSQL dédié, jamais le rôle
  propriétaire Supabase ; TLS actif (`sslmode=require`, `verify-ca` ou
  `verify-full`) et migrations appliquées avant démarrage.
- `APP_ORIGIN`, `JOURNAL_IP_PEPPER`, `NEXT_PUBLIC_SUPABASE_URL` et
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` renseignés. `SUPABASE_SECRET_KEY`
  reste optionnel : aucun code backend actuel ne le consomme, il ne doit donc
  pas être présenté comme obligatoire. Si `SUPABASE_JWT_SECRET` est utilisé, il
  doit être distinct des deux clés Supabase.
- Upstash configuré sur toutes les instances : la production refuse de démarrer
  sans magasin partagé, afin qu’un redémarrage ou une instance supplémentaire ne
  réinitialise pas les compteurs.
- Vérifier que le reverse proxy écrase `X-Forwarded-For` et `X-Real-IP` et
  que l’application n’est joignable qu’à travers lui. Le code lit le premier
  `X-Forwarded-For` puis `X-Real-IP` ; sans cette topologie, un client peut
  usurper son IP et contourner la limitation anonyme comme l’empreinte d’audit.
- `TAURI_ORIGINS` limité aux origines exactes du back-office Tauri.
- Base neuve : `prisma migrate deploy` applique l’initiale puis
  `20250914000000_invariants_metier`. Cette seconde migration déduplique les
  attributions actives, réaligne `cle_active`, borne les avancements et ajoute
  les contraintes CHECK et l’index d’audit.
- Base déjà créée par `prisma db push` : sauvegarde, vérification du schéma,
  baseline de l’initiale avec
  `prisma migrate resolve --applied 20250913000000_init`, puis
  `prisma migrate deploy`. Si la colonne `cle_active` ou son index manque,
  les ajouter manuellement avant la migration d’invariants ; sinon elle échoue
  volontairement plutôt que de masquer une incohérence.
- Vérifier après migration qu’une seule attribution active subsiste par chantier
  et que les contraintes `attributions_chantier_coherence_active` et
  `chantiers_avancement_borne` existent.

## 10. Tranche 02 — branchement du tunnel de devis et hygiène du dépôt

Date : 2026-12-05. Statut : terminé, tests écrits avant le code.

### Objectif

Le tunnel public `/devis` ne doit plus simuler un succès ni fabriquer une
référence côté navigateur. Il appelle `POST /api/public/devis`, transmet une
clé d'idempotence stable pour la session de saisie et affiche uniquement la
référence validée par le serveur. Les échecs de validation, de limitation et
de réseau restent sur le formulaire avec un message actionnable, sans perdre
la saisie.

### Contrat public

- Le client envoie `type`, `nom`, `telephone`, `email` facultatif,
  `description` et des `details` strictement bornés (`typeProjet`,
  `whatsapp`) ; le serveur reste seul juge du schéma.
- `details` est validé par liste blanche, stocké dans le JSONB `Devis.details`
  et ne contient aucune donnée d'autorisation.
- La clé `Idempotency-Key` est générée par le client, conservée pendant les
  nouvelles tentatives et jamais réutilisée après un succès.
- Aucune référence n'est générée côté client ; le succès affiche la référence
  du serveur.

### Étapes TDD

1. Client API : enveloppe, en-têtes, clé d'idempotence, messages 400/413/429/5xx,
   panne réseau et réponse illisible.
2. Schéma backend : acceptation et refus des `details`, absence de champ
   d'autorisation, persistance du JSONB.
3. Tunnel : nom requis, reprise de saisie, envoi réel, erreur serveur,
   succès et suppression de la saisie locale.
4. Suppression des promesses mortes : téléversement non implémenté et faux
   succès de la page contact laissé hors de cette tranche.

### Hygiène vérifiée

- Suppression des schémas partagés jamais importés, des constantes et du CSS
  de l'ancienne charte, des tonneaux d'export morts et des dépendances
  Radix/date-fns-tz non utilisées.
- Les migrations Prisma redeviennent versionnées : `prisma/migrations/` ne
  doit plus être ignoré par Git.
- Les primitives UI et les mocks restent en place tant qu'ils servent les
  écrans prévus ; aucun fichier actif n'est supprimé sur la seule foi d'un
  analyseur statique.

### Critères de sortie

- Tests unitaires du client et du tunnel verts.
- `npx vitest run`, `npx tsc --noEmit`, `npx eslint .`, `npm run build`,
  `npm run format:check`, `npm audit --omit=dev` verts.
- Aucune référence ou succès simulé dans le tunnel public.

### Résultat

- Client API et tunnel couverts par 17 tests (8 client, 9 composant), schéma et
  service de devis couverts par 19 tests supplémentaires.
- Validation complète : 100 fichiers et 576 tests verts, TypeScript sans erreur,
  ESLint à 0 erreur et 4 avertissements connus, build de 25 pages statiques et
  8 routes API.
- Le faux serveur action de `/devis` a été supprimé ; la page utilise le client
  réel et la clé d'idempotence de la session de saisie.
- CSP resserrée sur les seules origines réellement utilisées : CinetPay, R2 et
  les cadres tiers ont été retirés, avec `frame-src 'none'`.
- Primitives UI élaguées : seuls les sous-composants réellement importés
  restent exportés ; aucun export inutilisé ne subsiste dans l'application
  principale. La surface de mock `apps/admin` reste intacte.
- Répertoires backend vides supprimés ; les fonctionnalités sans code ne
  laissent plus de structure trompeuse.
- Hygiène : 9 schémas partagés morts, `statuts.ts`, `types/index.ts`, trois
  tonneaux, le CSS de l'ancienne charte, `tsx`, `date-fns-tz`, les scripts
  `db:push`/`db:seed` (cible absente) et la configuration Playwright sans test
  E2E retirés. Les migrations Prisma ne sont plus ignorées.
- Les mocks d'écrans, les primitives UI et la source publique de démonstration
  restent en place : ce sont des dépendances assumées tant que les écrans
  correspondants ne sont pas livrés.
- La page contact conserve son succès simulé, explicitement hors de cette
  tranche ; elle ne doit pas être considérée comme branchée.
