# Plan — Notifications d'échéances, espace client, devis avec pièces

Date : 2026-12-16. **Statut : lots A à G réalisés et vérifiés (608 tests verts, tsc et eslint propres).** Base constatée (audit réel, pas supposé) :

- `src/app/(compte)/` et `src/app/(auth)/` : **dossiers vides** — aucun espace
  client n'existe. L'affirmation « implémenté la dernière fois » est fausse ;
  seuls le backend (chantiers, devis, sécurité) et le back-office admin
  (UI tâches complète mais moquée) existent.
- Backend sérieux et testé : `src/backend/` (authorization par rôles, MFA aal2
  exigée pour les rôles internes, rate-limit, audit journal, runRoute).
- `Tache` (Prisma) : titre, description, statut, priorité, dates, assigné,
  parent — **aucun montant**.
- `Notification` (Prisma) : userId, type, titre, message, lu, lien, metadata —
  aucun producteur câblé.
- Devis : service public durci (champ piège, idempotence, référence opaque) —
  **aucune pièce jointe**.
- Header : `max-w-[112rem]` contre `max-w-content` (75rem) pour toutes les
  sections — c'est le décalage constaté sur le CTA de l'accueil.

## Lot A — Données (Prisma) — RÉALISÉ

1. `Tache.montantFcfa Decimal? @map("montant_fcfa")` : le montant à réunir pour
   la tâche. Facultatif : toutes les tâches ne sont pas des échéances client.
2. `FichierDevis` : id, devisId (nullable — lié à la soumission), nomOriginal,
   cheminStocké (uuid), taille, mime détecté, créés à l'upload.
3. Migration SQL écrite à la main dans `prisma/migrations/` (pas de `migrate
dev` en session — la base n'est pas provisionnée ici).

## Lot B — CRUD tâches pour le chef de projet (TDD) — RÉALISÉ

- Nouvelle permission serveur `projects.tasks.manage` → `CHEF_DE_PROJET` et
  `SUPER_ADMIN` uniquement (jamais `CLIENT`, jamais `ADMIN`).
- Service `createTaskService` : create/update/delete/list, périmètre par
  attribution active (`requireProjectScope`), validation Zod stricte (dates
  cohérentes, montant ≥ 0 et plafonné), audit journal sur chaque mutation.
- Routes `/api/admin/chantiers/[id]/taches` (GET, POST) et
  `/api/admin/chantiers/[id]/taches/[tacheId]` (PATCH, DELETE), rate-limitées.
- Le back-office admin reste sur ses mocks (consigne) : les écrans existants
  brancheront ces routes à la tranche « adapter HTTP ».

## Lot C — Notifications d'échéance à J-14 (TDD) — RÉALISÉ

- `features/notifications/` : schema Zod, service `notifierEcheances` (scan des
  tâches payantes commençant sous 14 jours, dédupliquées par tâche), dépôt
  Prisma, tests unitaires sur dépôt factice.
- Cron `/api/cron/notifications-paiement` : protégé par secret partagé
  (`Authorization: Bearer $CRON_SECRET`), idempotent, réponse comptée.
- Le message prépare l'argent : « tâche X — 25 000 FCFA attendus le … ».

## Lot D — Espace client de suivi (minimum réel) — RÉALISÉ

- `/compte/chantier` : liste des chantiers de l'utilisateur (scoping serveur).
- `/compte/chantier/[id]` : phase, avancement, prochaine échéance à payer en
  évidence, tâches à venir, pièce propriétaire vérifiée côté service.
- Authentification serveur : contexte depuis le cookie de session via le
  vérificateur JWT existant ; redirection vers `/compte/connexion` sinon.

## Lot E — Devis avec pièces et frais (TDD) — RÉALISÉ (upload binaire, pas multipart : voir evolution_backend.md)

- Upload `/api/devis/fichiers` (multipart, public, rate-limité) : liste
  blanche MIME par octets magiques (PDF, PNG, JPEG, WEBP), 10 Mo/pièce, 5
  pièces max, nom d'affichage aseptisé, stockage privé sous nom aléatoire —
  jamais servi en direct.
- Soumission : `details.pieces` (ids validés : existants, non liés, < 24 h) ;
  frais de dossier 25 000 FCFA **affichés et persistés, non bloquants**
  (`details.fraisDemande`), le paiement viendra plus tard.
- Wizard : étape « Vous avez déjà des plans » (glisser-déposer, suppressions)
  - encart frais.

## Lot F — Alignement CTA / barre de navigation — RÉALISÉ

- `site-header.tsx` : conteneur `max-w-[112rem]` → `max-w-content`, pour que
  le verrou de marque et l'appel à l'action s'alignent exactement sur le titre
  et le CTA du hero (et sur toutes les sections). Tests mis à jour.

## Lot G — Documentation — RÉALISÉ (voir evolution_backend.md et etat_frontend.md)

- `evolution_frontend.md`, `etat_frontend.md`, `plan_backoffice.md` si utile,
  et réponse à « le back-office peut-il modifier le site ? » (non : mocks côté
  admin, données statiques côté vitrine ; il manque l'adaptateur HTTP, la
  provision de base et les écrans de contenu).
