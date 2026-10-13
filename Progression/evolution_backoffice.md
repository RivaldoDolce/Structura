# Back-office — Évolution

Journal chronologique des tranches du back-office. Chaque tranche suit le même
contrat : **tests écrits d'abord**, puis implémentation, puis vérification, puis
cette mise à jour. Les défauts trouvés sont notés avec leur cause réelle — c'est
la partie la plus utile de ce fichier.

---

## Tranche 01 — Contrats partagés

**Ce qui change.** `packages/contracts/roles.ts` et `permissions.ts` créés ;
`src/shared/constants/roles.ts` (orphelin) supprimé ; `src/shared/types/index.ts`
dérive désormais `role` de `RoleKey` au lieu de recopier l'union.

**Pourquoi.** Deux définitions des quatre rôles existaient déjà, et elles
pouvaient diverger. Un rôle renommé doit casser un build, pas disparaître
doucement d'un côté.

**Vérification.** 15 tests de contrat racine, plus la suite racine complète.

---

## Tranche 02 — Socle admin

Squelette Vite + TypeScript strict + Tailwind 4, schémas Zod, dépôt mock,
fixtures, formatage, filtrage de navigation.

**Choix structurant.** Le dépôt est une **interface** (`AdminRepository`) et les
écrans reçoivent l'instance par contexte (`FournisseurDepot`). Passer du mock à
l'API HTTP en Phase 6 ne demandera qu'une ligne dans `main.tsx`.

---

## Tranche 03 — Hooks et machine d'états

`useRessource` (chargement / succès / erreur / interdit), `useSession`,
`useDashboard`, `useTheme`.

**Deux défauts trouvés ici, tous deux invisibles sans test :**

1. **Boucle infinie de rechargement.** `useRessource` suivait la _référence_ de
   la fonction de chargement, recréée à chaque rendu : effet relancé en
   boucle, `setState` en cascade, worker tué en `SIGABRT`.
   → Le déclenchement passe par des **dépendances explicites**, et la fonction
   est lue via une référence interne.

2. **Cascade de rendus.** La remise à « chargement » au début de l'effet est
   signalée par `react-hooks/set-state-in-effect`.
   → L'état mémorise les dépendances du lancement ; l'affichage retombe sur
   « chargement » par **dérivation**, pas par écriture.

---

## Tranche 04 — Design system et états

Tokens des deux thèmes, primitives (bouton, champ, badge, panneau), états
non-happy (chargement, vide, erreur, interdit, introuvable).

**Décision.** Le contraste n'est pas estimé : `styles/__tests__/contraste.test.ts`
relit les valeurs **réellement écrites** dans `admin.css` et échoue si un texte
passe sous 4,5:1, un composant ou l'anneau de focus sous 3:1, dans les deux
thèmes. Les paires ont été calibrées par calcul avant d'être écrites.

**Deux choix discutables, assumés :**

- les os de chargement sont exemptés du critère 1.4.11 : ce sont des formes,
  pas des composants d'interface ;
- `--couleur-bordure` (composants) et `--couleur-ligne` (séparation de carte) sont
  deux valeurs distinctes, précisément parce qu'elles ne relèvent pas du même
  critère WCAG.

---

## Tranche 05 — Shell

Sidebar, topbar, fil d'Ariane, palette `⌘K`, tiroir mobile, routeur.

**Défauts trouvés :**

3. **Deux repères « banner »** : le `<header>` du panneau, imbriqué dans une
   section, est interprété comme un repère de page par les technologies
   d'assistance. → Conteneur neutre.

4. **Tests qui se contaminent** : avec `globals: false`, Testing Library
   n'installe pas son nettoyage et le DOM d'un test s'accumule dans le suivant.
   → `cleanup()` branché explicitement.

5. **Import Radix incorrect** : dans la version installée, `Dialog` est le
   composant racine, pas un namespace. → `import * as Dialog`.

6. **Permissions inventées** : la table de navigation référençait
   `devis.read`, `orders.read`… que le §28.1 ne définit pas. Plutôt que d'étendre
   le contrat, ces entrées portent `permission: null` et sont **réservées aux
   rôles d'administration** — échec par défaut, décision écrite dans le type.

---

## Tranche 06 — Tableau de bord

Quatre compteurs, file d'attente priorisée, publications, sections, alertes,
activité. Machine d'états explicite, relance par compteur de tentative.

**Tri de la file.** Priorité d'abord, identifiant en départage : une liste qui
se réordonne à chaque rechargement oblige l'opérateur à relire.

---

## Tranche 07 — Garde-fous et intégration racine

Neuf règles statiques sur le code source : séparation des couches, fixtures
confiées au seul dépôt mock, pas d'appel réseau hors dépôt, pas de variable
d'environnement embarquée, pas de Prisma, pas de HTML injecté, **aucune couleur
en dur hors des blocs de thème**.

**Régression corrigée.** `RoleKey` avait perdu son import lors du déplacement
du contrat : la suite de tests racine passait toujours (un import de type
n'existe pas à l'exécution), **`tsc` racine l'a détecté**. Leçon appliquée : pour
une modification de type, le type-checker est le test.

**Sécurité.** `npm audit` : une vulnérabilité `high` dans `source-map-js`
(dépendance transitive de Vite/jsdom) → `npm audit fix` → **0 vulnérabilité**.

---

## Tranche 08 — Documentation et état des vérifications

`Progression/etat_backoffice.md`, ce journal, mise à jour du plan, Annexe C du
cahier.

**Revue visuelle : Skipped.** Aucun navigateur n'était connecté à la session.
Aucune capture n'a été produite et aucune note n'est revendiquée ; la checklist
manuelle à exécuter est écrite dans `etat_backoffice.md` §5.

---

## Règles tenues sur tout le lot

- Tests écrits avant l'implémentation, sans exception.
- Commentaires en français, expliquant **pourquoi** plutôt que **quoi**.
- Aucune preuve inventée : ce qui n'a pas été exécuté est marqué `Skipped`.
- Chaque écart au cahier est écrit quelque part — ici ou en Annexe C — jamais
  laissé implicite.
