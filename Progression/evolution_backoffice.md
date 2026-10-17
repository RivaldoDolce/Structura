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

---

# Phase 2 — Sections (lot 2A)

## Tranche 09 — Domaine et contrat des sections

Avant l'écran : ce que « publier une section » veut dire, et ce que le service
doit accepter ou refuser.

**Règles déplacées au domaine, pas dans la feature.** `peutPublierSection`,
`slugValide` et `ordreEstComplet` ont d'abord été écrites dans
`features/sections/`. Le garde-fou de séparation des couches les a refusées :
le magasin de données les importait, et un module de feature dans le socle est
précisément ce qu'il interdit. Elles vivent donc dans `src/domaine/sections.ts`
— qui est leur place : « cette section est-elle publiable ? » doit répondre
pareil pour l'écran, pour le dépôt et, demain, pour le service. **Correction,
pas contournement** : la règle de layering n'a pas été assouplie.

**Le magasin ne lit plus de fixture.** `SectionsEnMemoire` recevait
`SECTIONS_DEMO` par défaut ; le second garde-fou l'a refusé (les fixtures sont
la propriété du dépôt mock). La donnée est maintenant injectée par
`MockAdminRepository` : le magasin est générique, le mock câble la
démonstration. Meilleure architecture, obtenue en obéissant au garde-fou.

**Aucune surface morte.** `archiveSection` est au contrat parce que la colonne
d'actions la consomme ; `reorderSections` parce que les commandes de
déplacement l'appellent ; le contrat ne contient rien d'autre que ce que
l'écran utilise.

## Tranche 10 — Écran des sections

**Un faux de test recopié à la main casse à chaque ajout.** Cinq tests
construisaient un `AdminRepository` littéral ; l'arrivée de six méthodes les a
tous cassés d'un coup. Ils dérivent maintenant du dépôt réel
(`Object.assign(new MockAdminRepository(), { … })`) : le contrat est toujours
satisfait sans être recopié, et un test ne peut plus mentir sur sa forme.

**Contexte de session.** Les écrans doivent décider ce qu'ils affichent avant
de le demander au service. `FournisseurSession` porte la session validée, et
le routeur l'installe autour du shell — sans ce câblage, l'écran des sections
levait une erreur de contexte. Le test de route l'a révélé : un écran vide à
l'écran, faute d'erreur visible.

**Trois boutons par ligne, deux confirmations.** Publier/dépublier, activer et
archiver selon les capacités du rôle ; dépublier et archiver passent par une
confirmation qui énonce la conséquence, activer et déplacer s'exécutent
directement. Tout confirmer reviendrait à ne plus rien confirmer.

**Piège Radix dans un test.** `Dialog` marque le reste de l'application
`aria-hidden` : pendant qu'une confirmation est ouverte, le tableau n'est plus
accessible et `getByRole("table")` échoue. L'assertion a été déplacée avant
l'ouverture. Le comportement, lui, est correct — c'est le test qui était faux.

## Tranche 11 — Jeton de voile manquant, et le garde-fou qui l'attrape

`bg-overlay` était employé par le tiroir, la palette et la nouvelle
confirmation depuis le début du lot précédent : **le jeton n'existait pas**.
Tailwind ignore en silence une classe dont le thème ne définit pas la valeur —
aucune règle générée, voile invisible, aucun avertissement. Les trois couches
modales s'affichaient sans séparation avec la page.

- `--couleur-overlay` ajouté aux deux thèmes, `--color-overlay` au pont.
- Deux règles statiques ajoutées : tout utilitaire de couleur ou d'ombre
  employé doit correspondre à un jeton déclaré. Vérifié **en le faisant
  échouer** : retirer le jeton fait échouer le test avec la liste exacte des
  trois fichiers coupables. Un garde-fou qui ne peut pas échouer est une
  décoration.

## Tranche 12 — Tests d'inventaire dégelés

Quatre tests verrouillaient « seul le tableau de bord est livré ». Livrer les
sections les a fait échouer — non par régression, mais parce qu'ils
affirmaient une **liste** au lieu d'une **règle**.

Ils dérivent désormais de `NAVIGATION` : une entrée livrée est un lien, une
entrée non livrée est visible mais inerte, la palette compose les droits avec
la livraison, et — règle nouvelle — **tout module marqué livré doit avoir sa
route réellement montée** (vérifié sur `router.tsx`). Marquer un module livré
sans monter sa route enverrait l'opérateur vers « Écran en préparation » depuis
un lien actif. Ce défaut ne pourra plus arriver en silence.
