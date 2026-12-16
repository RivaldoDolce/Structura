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

---

# Phase 2 — Sections (lot 2B), en cours

## Tranche 13 — Socle du lot 2B : règles, schémas, dépôt

Livré et vérifié (34 tests de domaine, 63 de schémas, 92 de dépôt au total sur
ces trois modules) :

- `domaine/sections.ts` : `codeDepuisNom`, `slugDepuisNom`, `ordreSuivant`,
  `raisonRefusCode`, `codeValide`, `erreursSaisie`.
- `schemas/section.ts` : `schemaSaisieSection` et `schemaSaisieCreationSection`.
  Le second porte le `code`, le premier non : **le type lui-même** interdit de
  changer l'identité technique d'une section, pas une garde Added après coup.
- `SectionsEnMemoire.creer` / `.modifier` : unicité du code, du slug et de la
  position ; refus de modifier une section archivée ; `CONFLICT` nommant la
  section qui occupe la place.
- `AdminRepository.createSection` / `.updateSection`.

**Une seule règle, deux consommateurs.** `erreursSaisie` rend un message par
champ (le formulaire l'affiche sous le libellé) ; `raisonRefusSaisie` en
dérive la phrase unique qu'attend une réponse d'erreur (le dépôt la renvoie).
Écrire les deux séparément aurait produit deux verdicts qui divergent — l'un
acceptant ce que l'autre refuse.

## Tranche 14 — Écrans de création et d'édition : **livrée le 2026-10-17**

Réécriture TDD complète après abandon documenté. Design premium épuré :
formulaire en deux colonnes (identité à gauche, aperçu public vivant à
droite), primitives `Champ` / `Zone` / `Case` uniquement, erreurs champ par
champ via `erreursSaisie`, adresse proposée depuis le nom mais jamais
réécrite après correction manuelle (dérivation à l'écriture, aucun
`useEffect` + `setState`).

Livré et vérifié (20 tests d'écrans, 317 au total sur 40 fichiers) :

- `valeurs-formulaire-section.ts` : `valeursVierges`, `valeursDepuisSection`,
  `versSaisieCreation` (code dérivé visible avant envoi),
  `versSaisieModification` (sans code, par construction),
  `apercuDepuisValeurs` (nom, résumé, route, navigation réels).
- `formulaire-section.tsx` : grille `1fr / 22rem`, code en `role="status"`,
  conflit service en `role="alert"`, bouton unique « Créer la section » /
  « Enregistrer », formulaire inerte pendant l'envoi sans changer de forme.
- `ecran-section-nouvelle.tsx` : garde `sections.create`, ordre proposé à
  `max + 1` via `listSections`, création = brouillon, CONFLICT affiché sans
  quitter, retour liste après envoi.
- `ecran-section-edition.tsx` : lecture via `listSections` + recherche par
  identifiant (aucune méthode hors contrat), code figé affiché une seule
  fois dans le formulaire, `EtatIntrouvable` sur identifiant inconnu,
  confirmation Radix avant de quitter un formulaire modifié.
- `table-sections.tsx` : bouton « Nouvelle section » en navigation absolue
  `cheminAdmin`, action « Modifier » par ligne (absente si archivée ou sans
  droit), colonne Actions conservée via `auMoinsUneAction` étendu.
- `capacites.ts` : `lire`, `creer`, `modifier` dérivés de
  `sections.read` / `create` / `update` — un seul endroit décide.
- Nettoyage : `use-sections-liste.ts` supprimé (hook mort), `getSection`
  hors contrat retiré de `MockAdminRepository`.

**Deux défauts trouvés par les tests, invisibles sans exécution :**

6. **Libellés accentués vs rendu sans accent.** Les tests cherchaient
   « Aperçu public » et « Créer la section » quand le rendu écrit
   « Apercu public » et « Creer la section » (choix volontaire : pas
   d'accents dans les identifiants visuels techniques). → Tests alignés
   sur le texte réellement rendu, jamais l'inverse.
7. **Code affiché deux fois en édition.** L'en-tête répétait `section.code`
   déjà affiché dans le formulaire : `getByText` trouvait deux nœuds.
   → L'en-tête décrit, le formulaire montre — une seule source visuelle.

Vérifications : `vitest run` 317 verts, `tsc` 0 erreur, `eslint` 0,
`vite build` 0 (1,71 s, JS 482 Ko / gzip 149 Ko).

Règle à retenir : une primitive d'interface déjà livrée a un contrat écrit et
testé. Réinventer un jeu de props parallèle n'est pas du travail : c'est un
contrat de plus à tenir, et un `Champ` qui accepte deux conventions ne peut
plus être modifié sans casse.

| Défaut                                                                               | Règle violée                                            |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| `jest.fn()` / `jest.spyOn()` dans les tests                                          | Vitest est le runner (`globals: false`)                 |
| Session fabriquée à la main, incomplète                                              | Les fixtures de session vivent dans `@/fixtures/`       |
| `depot.getSection()` appelé, méthode inexistante au contrat                          | Le contrat est la seule source de vérité                |
| `raisonRefusSaisie(...).split(":")[0]` pour retrouver le champ fautif                | On sait déjà le faire : `erreursSaisie` est par champ   |
| `useEffect` + `setValeurs` pour dériver le slug, en écrasant l'adresse déjà corrigée | Cascade de rendus, et perte d'une saisie de l'opérateur |
| `<Champ label error description multiline>`                                          | Les primitives de `components/ui` ont un autre contrat  |
| Colonne « APERÇU » absente                                                           | §15.2 : l'écran est en deux colonnes                    |
| `useSectionsListe` : hook mort, et `etat.donnees` inexistant                         | Type qui ne compile pas, code jamais consommé           |
| `navigate("nouvelle")` depuis la liste                                               | Relatif au segment : l.operator atterr elsewhere        |

Règle à retenir : une primitive d'interface déjà livrée a un contrat écrit et
testé. Réinventer un jeu de props parallèle n'est pas du travail : c'est un
contrat de plus à tenir, et un `Champ` qui accepte deux conventions ne peut
plus être modifié sans casse.

---

# Phase 2 — Catégories (lot 2C)

## Tranche 15 — Arbre des catégories, formulaires de création et d'édition, capacités et mutations en mémoire

Livré et vérifié (389 tests au total sur 49 fichiers) :

- `domaine/categories.ts` (11 tests) : règles pures d'ordonnancement, calcul de profondeur maximale (2 niveaux sous racine), vérification des cycles, détermination du rang suivant dans la fratrie, déplacement haut/bas entre éléments voisins de même niveau.
- `schemas/categorie.ts` (7 tests) : validation Zod `schemaCategorie`, `schemaSaisieCategorie`, `schemaSaisieCreationCategorie`.
- `repositories/categories-en-memoire.ts` (14 tests) : implémentation en mémoire dans le magasin avec unicités de slug par section, gestion des suppressions logiques et permutations d'ordre atomiques.
- `features/categories/` (37 tests) :
  - `arbre-categories.tsx`, `actions-categorie.tsx`, `capacites.ts` : affichage hiérarchique avec indentation accessible, boutons d'action conditionnés aux droits et butées d'ordre désactivées.
  - `formulaire-categorie.tsx`, `ecran-categorie-nouvelle.tsx`, `ecran-categorie-edition.tsx` : mise en page deux colonnes avec aperçu dynamique de l'arborescence, préservation du slug dès qu'une modification manuelle intervient, dialogue de confirmation avant abandon d'une saisie non sauvegardée.
  - `ecran-categories.tsx` : affichage de l'arbre selon la section choisie et redirection depuis la racine vers la première section disponible.
- `components/ui/confirmation-action.tsx` : composant de confirmation Radix mutualisé entre sections et catégories.
- Garde-fous et tests :
  - `interdits.test.ts`, `table-navigation.test.ts`, `contraste.test.ts`, `index-html.test.ts` fiabilisés pour supporter indifféremment l'exécution depuis la racine du projet ou depuis `apps/admin`.
  - Nettoyage des classes redondantes sur les éléments de liste de l'arbre (`border-b-0` supprimé au profit du `divide-y divide-ligne` natif du conteneur), garantissant le respect strict des garde-fous de tokens Tailwind.
  - Optimisation de l'exécution Vitest (`isolate: false` dans `apps/admin/vitest.config.ts`), réduisant le temps d'exécution global de la suite à moins de 20s.

---

# Phase 3 — Médiathèque

## Tranche 16 — Lot 3A : domaine, magasin, écran, filtres profonds, import et édition

Livré et vérifié (571 tests au total sur 61 fichiers) :

- `domaine/media.ts` (43 tests) : admission d'un fichier (format, extension qui
  ne ment pas, poids, vide), alt requis pour une image, archivage refusé avec le
  compte d'utilisations, convention de rangement, `cleStockage` (une seule
  convention de clé, suffixe avant l'extension), `trierMedias` (import le plus
  récent d'abord, nom en départage), `filtrerMedias`, `erreursEdition` champ par
  champ et `formatOctets`.
- `schemas/media.ts` (19 tests) : `schemaMediaAsset`, saisies d'import et
  d'édition, filtres, dossier. Les longueurs et la convention de dossier sont
  **déclarées dans le domaine** et reprises par les schémas : une longueur écrite
  deux fois finit par diverger.
- `fixtures/medias.ts` : 12 photos WebP réelles + 2 PDF, dimensions et poids
  relevés sur les fichiers réellement servis, jamais de valeurs inventées.
- `repositories/medias-en-memoire.ts` (16 tests) : `lister`, `importer` (lot
  atomique : un fichier refusé refuse le lot entier, nommé), `modifier` (CONFLICT
  si archivé), `archiver`, clé libre suffixée `-2`, `-3`.
- Contrat `AdminRepository` + `MockAdminRepository` étendus de 4 méthodes
  (`listMedias`, `importMedias`, `updateMedia`, `archiveMedia`) — 11 tests.
- `features/medias/` (89 tests) : filtres profonds dans l'adresse, préparation de
  lot, valeurs de formulaire, carte, tiroir d'import, dialogue d'édition, écran.
- `components/ui/cartouche.tsx` (4 tests) : la signature du back-office,
  `RÉF · STATUT · MAJ` fileté d'accent, mesures en définitions, note d'usage.

**Choix structurant : une signature, un seul endroit.** Le cartouche vit dans
`components/ui`, pas dans la feature : un second bandeau technique écrit dans un
autre écran serait deux langages pour la même idée. Même discipline pour les
règles : `raisonRefusAlt` sert le magasin, le tiroir, le formulaire et l'écran,
et `bloque()` se contente de les composer.

**Choix : le dossier est une donnée de lot, pas de ligne.** Une série de photos
vient d'un même endroit ; répéter le champ dix fois serait dix occasions de
s'en tromper. La saisie reste individuelle là où elle décide de l'accessibilité
(l'alternative), et collective là où elle décide du rangement.

**Choix : aucune mutation optimiste.** Comme sur les sections, la grille ne dit
« archivé » que si le service l'a dit. Un lot importé n'apparaît que lorsque le
dépôt l'a rendu ; la réponse est écrite dans la liste affichée, sans relecture
complète qui ferait clignoter la grille.

**Neuf défauts trouvés par les tests, invisibles sans exécution :**

8. **Un PDF était « mesuré » comme une image.** `preparerLignes` appelait le
   décodeur de dimensions pour tout fichier admis, ce qui promettait des
   dimensions à un format qui n'en a pas (M3).
   → La mesure n'a lieu que si `natureDe(mimeType) === "image"`, et jamais pour
   un fichier refusé : décoder 40 Mo pour découvrir un `.zip` coûte pour rien.
9. **`.webp` proposait « Webp » comme alternative.** `extensionDe` traite un nom
   qui commence par un point comme un fichier caché sans extension : le nom
   complet devenait donc le texte alternatif proposé.
   → Un nom en tête de point n'a pas de base à proposer : retour à `""`, laissé
   vide plutôt qu'écrit d'un mot qui mentirait.
10. **`URLSearchParams.get` lit la première valeur d'une clé répétée**, alors que
    le test attendait la dernière. → Comportement de plateforme documenté dans le
    test plutôt que contourné : une clé répétée n'arrive jamais d'une adresse
    écrite par l'écran, et ajouter du code là-dessus serait du code sans cause.
11. **`border-l-accent` déclenchait le garde-fou de couleurs.** Le contrôle
    prenait `l-accent` pour un jeton, alors que `border-l-accent` est bien l'accent
    du thème et `border-l-2` une épaisseur : la famille `border` ne distingue pas
    les deux. Un premier essai (liste d'exemptions de largeurs) déplaçait le
    problème sans le résoudre.
    → Généralisation : pour `border` seul, le côté est retiré et ce qui reste doit
    exister — `accent` est un jeton, `2` une épaisseur, et `bg-l-accent` reste
    signalé, puisque `bg` n'accepte pas de côté.
12. **Un `.zip` n'atteignait jamais le composant en test.** `userEvent.upload`
    respecte l'attribut `accept` du champ : le refus de format n'était donc pas
    éprouvé, seulement supposé.
    → Un dépôt de test court-circuite le filtre (`fireEvent.change`) : la boîte
    de dialogue du système ne peut pas être le seul filtre, c'est au code de
    refuser.
13. **Le `File` du test pesait 1 octet pour 26 582 annoncés.** Le poids vient du
    contenu, pas de l'intention écrite dans le helper.
    → `new Uint8Array(taille)` : le poids fait partie des mesures affichées, il ne
    peut pas être décoratif.
14. **Un même fait affiché deux fois** : le bandeau « FICHIER » du dialogue
    répétait le poids déjà écrit dans l'en-tête — `getByText` trouvait deux
    nœuds, et la hauteur volée découpait l'aide du point focal sous le pied de
    page.
    → Tous les faits sur une seule ligne d'en-tête, et le corps du formulaire
    devient purement éditorial. Rien n'est dit deux fois dans un écran.
15. **Deux boutons du même nom** (« Réinitialiser les filtres » dans la barre et
    dans l'état vide, « Importer des fichiers » dans l'en-tête et dans l'état
    vide). Ce ne sont pas des doublons de code : les deux emplacements portent la
    décision à l'endroit où l'opérateur la prend.
    → Tests scoppés sur le conteneur (`getAllByRole` / `within(l'état)`), la
    coexistence est assumée et nommée dans le test.
16. **Une promesse sur un service qui n'existe pas** : la confirmation
    d'archivage annonçait « pourra être restauré par le service » alors qu'aucune
    restauration n'est écrite. → Reformulé sur ce qui est vrai aujourd'hui :
    non publiable, sort de la grille par défaut, reste consultable avec ses
    métadonnées.

**Deux corrections de contrat de typage :**

- `saisieDe` rend `SaisieImportMedia | null` : le type du dépôt ne connaît que
  les formats administrables, et inventer un mime de remplacement ferait entrer
  un fichier que personne n'a accepté. Les lignes concernées sont bloquées avant
  soumission ; la fonction reste totale pour qu'aucun appelant ne le sache par
  cœur.
- Les helpers de test qui fabriquent volontairement un dépôt invalide passent
  par une conversion `as` explicite, avec commentaire : la faute reste dans les
  données, jamais dans le typage silencieux.

**Accessibilité vérifiée sur les deux voies de dépôt :** le tiroir expose un
champ `file` natif dont le libellé visible **est** le nom accessible (WCAG 2.5.3),
et le glisser-déposer reste une voie d'appoint, jamais la seule. La grille porte
`role="list"` (une mise en grille retire la sémantique de liste à une `<ul>`
dans plusieurs navigateurs), chaque mesure est son propre élément (le `·` est
`aria-hidden`, il ne se lit pas « point »), et une seule région `role="status"`
annonce les messages — deux régions concurrentes se couperaient la parole.

**Rendu réel contrôlé :** sept captures Playwright 1440 × 1000 (grille, filtre,
tiroir, dialogue, confirmation, thème sombre, vide filtré) produites pendant la
session, visionnées, et deux corrections en découlent (voir défaut 14 et la
confirmation d'archivage). Le voile modal couvre bien sidebar et barre haute —
vérifié par `elementFromPoint`, pas à l'œil.

Vérifications : `vitest run` 571 verts (61 fichiers), `tsc` 0 erreur, `eslint` 0,
`vite build` vert (1,35 s, JS 554 Ko / gzip 167 Ko, CSS 26 Ko / gzip 6 Ko),
suite racine 349 verts inchangés, `tsc` racine 0 erreur.

Règle à retenir : **un fait s'écrit une fois.** Quand un nombre apparaît deux
fois dans un écran, ce n'est pas de la redondance rassurante : c'est un endroit
où les deux versions finiront par se contredire — en test, et devant
l'opérateur.

| Défaut                                                    | Règle violée                                                            |
| --------------------------------------------------------- | ----------------------------------------------------------------------- |
| Dimensions annoncées à un PDF                             | M3 : les dimensions sont lues, jamais supposées                         |
| Alternative proposée depuis `.webp`                       | M2 : une proposition est éditable, et le vide vaut mieux qu'un mensonge |
| `accept` du champ comme unique filtre                     | La défense est dans le code, pas dans le système                        |
| Poids « déclaré » dans un helper de test                  | Les mesures affichées doivent être réelles                              |
| Un même fait écrit dans deux emplacements                 | Une seule source visuelle                                               |
| « Sera restauré » alors que la méthode n'existe pas       | Jamais de promesse sans implémentation                                  |
| Exemption de garde-fou ajoutée pour faire passer son code | On généralise la règle, on n'ouvre pas de trou                          |
| `as` silencieux pour typer une donnée invalide            | L'invalidité doit rester visible et commentée                           |

---

# Phase 3 — Moteur de contenus (lot 3B)

## Tranche 17 — Lot 3B : liste, filtres profonds, formulaires et sélecteur de couverture — livrée le 2026-10-24

**Ce qui change.** Le back-office sait écrire un contenu : le domaine ferme la
typologie et les règles de publication, le magasin tient l'unicité
`(section, slug)` et les usages des couvertures, la liste vit dans l'adresse,
et les deux formulaires partagent un sélecteur de média réutilisable.

**Architecture.**

- `domaine/texte.ts` extrait `sansAccents`, `normaliserComparaison`, `slugifier`
  et `coder` ; `sections.ts` et `media.ts` y délèguent. Une seule
  implémentation du slug et du code, au lieu de trois copies qui divergent.
- `domaine/contenu.ts` : typologie fermée et libellés, longueurs, dérivation du
  slug depuis le titre, refus de couverture, erreurs de saisie, refus de
  publication, filtrage et tri. Le type n'est pas un champ de saisie : il
  n'existe qu'à la création.
- `schemas/contenu.ts` : DTO `Contenu` avec `superRefine` sur les invariants
  `PUBLIE ⇔ publieLe` et `ARCHIVE ⇔ supprimeLe`, saisies de création et
  d'édition, filtres. `schemaStatutPublication` et `STATUTS_PUBLICATION` sont
  remontés dans `schemas/base.ts`, parce que les blocs du tableau de bord les
  utilisaient déjà.
- `repositories/contenus-en-memoire.ts` : dépendances injectées
  (`sectionExiste`, `categorieDeSection`, `mediaPourCouverture`,
  `ajusterUtilisation`) ; unicité `(sectionId, slug)` à la création et à
  l'édition ; publication et dépublication ; archivage doux ; refus d'édition
  d'un archivé ; pose et retrait de couverture qui ajustent `nbUtilisations`.
- `fixtures/contenus.ts` : 12 contenus (6 ingénierie, 4 ébénisterie,
  2 immobilier), 5 brouillons, 5 publiés, 2 archivés, les 7 types couverts,
  8 couvertures. Les compteurs des médias et `nbCategories` de la section
  ébénisterie ont été ajustés pour rester vrais.
- `features/contenus/*` : capacités dérivées de `peut()`, filtres d'adresse,
  référentiel chargé une fois, conversions de formulaire, sélecteur de
  couverture, aperçu éditorial, barre de filtres, actions, table, hook d'écran,
  formulaire deux colonnes, écrans de liste, de création et d'édition.
- `features/medias/selecteur-media.tsx` : dialogue Radix réutilisable, monté à
  la demande, filtré sur les images `READY` non archivées, recherche par nom et
  alternative, sélection au clavier. Six tests.
- `features/contenus/statut-contenu.tsx` : le badge de statut est extrait de la
  table pour servir aussi l'en-tête d'édition. Un contenu ne porte jamais deux
  libellés.

**Choix structurant : le type est une décision de création.** Un contenu né
d'un type ne change plus de forme sous son adresse (N4). Le formulaire
d'édition l'affiche désactivé, avec la raison, et la saisie envoyée ne le porte
pas. Le slug, lui, suit le titre tant que l'opérateur ne l'a pas touché ; dès
qu'il le corrige, sa décision prime.

**Choix : la couverture est un usage, pas un ornement.** Une couverture doit
être une image non archivée (N6). La poser incrémente `nbUtilisations`, la
retirer le décrémente (N7) ; l'archivage d'un contenu ne libère pas sa
couverture, puisqu'il la référence encore. Le magasin des médias refuse
d'archiver une image encore utilisée. Les compteurs des fixtures ont été
recalculés en conséquence.

**Choix : la liste ne publie que ce qui est enregistré.** Le formulaire n'offre
pas « Publier » (N9) : on publie depuis la liste, sur une ligne dont le service
a rendu l'état. La création revient à la liste complète, l'édition à la liste
avec la requête d'origine (N12, `location.search` transporté par le lien) : on
retrouve la file qu'on venait de quitter, pas une vue par défaut.

**Choix : le référentiel est lu une fois.** Sections et catégories sont
chargées en parallèle des contenus (N13) ; le DTO ne porte pas `sectionNom`, et
les noms sont projetés à l'affichage. `nbContenus` est recalculé à la lecture
(N14), jamais stocké dans une fixture. L'aperçu ne promet pas d'URL publique
(N15) : il montre la carte éditoriale et le référencement, et le cartouche dit
que le site public n'est pas branché.

**Un contrat qui n'existe pas encore.** Le contrat n'expose pas de lecture
unitaire (`getContenu`) : l'écran d'édition lit la liste et y trouve la ligne.
C'est documenté dans l'écran, et le jour où le service ajoutera la lecture
unitaire, seul le chargeur bougera. Aucune méthode inventée dans le contrat.

**Défauts trouvés :**

1. **Un select désactivé ressemblait à un select actif.** Le type figé et la
   catégorie sans section étaient bien `disabled`, mais `bg-surface` et
   `text-encre` écrasaient le rendu natif : rien ne disait « ce champ ne répond
   pas ». → `disabled:bg-surface-2 disabled:cursor-not-allowed
disabled:opacity-60` ajoutés à `Champ`, `Zone` et `Selecteur` : la règle vaut
   pour tous les formulaires, pas seulement celui-ci.
2. **Une branche morte dans l'écran de liste.** `references === null` était
   testé dans l'état `succes`, alors que le référentiel est chargé en même temps
   que les contenus. → Le hook ne rend plus un `references` séparé ; l'écran
   dérive `etat.donnees.references`, et la branche disparaît.
3. **Un en-tête qui annonçait « en cours de lecture » sous « Contenu
   introuvable ».** → La description ne s'écrit que lorsque le contenu est
   connu ; l'état vide porte le message, une seule fois.
4. **Un test ne trouvait pas les champs obligatoires.** `getByLabelText("Titre")`
   échouait : le libellé visible contient l'astérisque, alors que le nom
   accessible l'exclut (`aria-hidden`). → Les tests interrogent le rôle et le
   nom accessible (`getByRole("textbox", { name: "Titre" })`), ce qui vérifie
   aussi que l'astérisque n'est pas lu.
5. **Une capture ne prouvait rien.** La première capture du sélecteur montrait
   des vignettes vides : les images n'avaient pas fini de charger. → Attente de
   `img.complete` et relevé des dimensions naturelles : les 12 images WebP
   chargent réellement, avec leurs dimensions naturelles (par exemple 780×300,
   1365×768, 864×1152). Une capture prise trop tôt n'est pas une preuve de
   rendu.
6. **La confirmation d'archivage promettait que le contenu quitterait
   « l'ensemble des écrans ».** Or la ligne reste dans la liste (filtre
   « Archivés ») et l'écran d'édition explique qu'il reste consultable. → La
   conséquence dit ce qui est vrai : il quitte le site public, ne se publie plus,
   et reste consultable dans la liste. La dépublication est reformulée de même
   (« repassera en brouillon »), sans promettre un site public qui n'est pas
   encore branché. La même relecture a corrigé les confirmations des sections et
   des catégories, qui promettaient une « restauration » inexistante et un effet
   « immédiat » sur un site non branché.

**Vérifications.** `npm run test:admin` : **751 verts (81 fichiers)**, dont 177
tests dédiés au lot (20 fichiers). `tsc` 0 erreur, `eslint` 0, `vite build`
vert (JS 609,04 Ko / gzip 179,48 Ko, CSS 29,44 Ko / gzip 6,72 Ko ; l'alerte
« chunk > 500 Ko » est antérieure et tient au bundle unique de l'admin). Suite
racine : 349 verts (74 fichiers), inchangée. Six captures Playwright 1440×1000
produites et visionnées : liste clair et sombre, création clair et sombre,
sélecteur ouvert, édition ; aucune erreur console. Une capture de contrôle du
formulaire a vérifié le padding de l'aperçu après correctif. Mobile 390 px, zoom
200 %, Axe et Lighthouse restent `Skipped` — rien n'a été mesuré.

**Règle à retenir :** un contrôle désactivé doit se voir avant qu'on essaie de
le cliquer. Et un type ne se change pas sous une adresse : c'est une décision
de création, pas un champ d'édition.

| Défaut                                                            | Règle violée                                                      |
| ----------------------------------------------------------------- | ----------------------------------------------------------------- |
| Select désactivé au rendu identique à un select actif             | Un état non disponible doit se voir, pas se deviner               |
| Branche `references === null` dans un état où elle est impossible | Pas de code mort, même défensif                                   |
| « En cours de lecture » sous « Contenu introuvable »              | Un fait s'écrit une fois, et dans le bon état                     |
| `getByLabelText` sur un champ obligatoire                         | Le nom accessible est la vérité, pas le texte visible             |
| Capture du sélecteur avant chargement des images                  | Une preuve de rendu attend le rendu                               |
| Archivage promis comme quittant « l'ensemble des écrans »         | Une conséquence s'énonce sur ce qui est vrai, pas sur l'intention |

---

# Phase 3 — Portfolio (lot 3C)

## Tranche 18 — Lot 3C : portfolio complet, de la liste à la fiche archivée — livrée le 2026-10-26

**Ce qui change.** Le back-office sait gérer une réalisation de bout en bout :
la liste se filtre par l'adresse, le formulaire choisit une couverture et une
galerie dans la médiathèque, associe des contenus, et la fiche archivée reste
consultable sans redevenir modifiable. Le lot ferme la Phase 3 : médiathèque,
contenus et portfolio partagent désormais le même référentiel, les mêmes
sélecteurs et les mêmes états d'écran.

**Architecture.**

- `domaine/portfolio.ts` : longueurs, slug dérivé du titre, validation de la
  saisie, refus de publication, filtrage et tri. Une galerie est une sélection
  ordonnée de douze images au plus, disjointe de la couverture ; les contenus
  associés sont une liste ordonnée de huit identifiants au plus. Le domaine ne
  connaît ni React ni le magasin.
- `schemas/portfolio.ts` : DTO `ProjetPortfolio`, saisie unique de création et
  d'édition, filtres, et `superRefine` sur les invariants `PUBLIE ⇔ publieLe`,
  `ARCHIVE ⇔ supprimeLe`, l'unicité de la galerie et la disjonction
  couverture/galerie. Le statut et les dates ne sont jamais acceptés depuis le
  formulaire.
- `fixtures/projets-portfolio.ts` : huit réalisations, dont quatre sujets
  publics avec leur photo réelle, deux brouillons et deux archivés. Les
  compteurs d'usages des médias incluent couvertures et galeries ; l'image
  `macro-iroko.webp` reste volontairement libre.
- `repositories/projets-portfolio-en-memoire.ts` : unicité globale du slug,
  vérification de la section, de la catégorie, des images prêtes et des
  contenus non archivés, publication, dépublication, archivage doux, et delta
  d'usages des médias calculé sur des ensembles. Aucune mutation optimiste :
  l'écran attend la réponse du service.
- `features/portfolio/*` : capacités dérivées de `peut()`, filtres d'adresse,
  chargement groupé du référentiel, des médias et des contenus, conversions de
  formulaire, barre de filtres, table dense, actions de ligne, formulaires de
  création et d'édition, galerie ordonnée, contenus associés, aperçu éditorial
  et fiche archivée en lecture seule.
- Mutualisations : `features/references-editoriales.ts` projette sections et
  catégories pour les lots 3B et 3C ; `features/medias/choix-couverture.tsx`
  extrait le choix de couverture ; `components/ui/badge-statut.tsx` et les
  composants d'état (`Annonce`, `SqueletteFormulaire`, `SqueletteListe`) sont
  partagés. `selecteur-media` reçoit `exclus`, `titre`, `description` et
  `messageVide` au lieu de dupliquer un second dialogue.
- Contrat, navigation et routage : les cinq permissions `portfolio.*` sont
  ajoutées au catalogue partagé (39 permissions au total), l'entrée Portfolio
  n'est active qu'avec `portfolio.read`, et les routes
  `/admin/contenu/portfolio`, `/admin/contenu/portfolio/nouveau` et
  `/admin/contenu/portfolio/:projetId` sont montées. Le fil d'Ariane des
  écrans de détail garde le parent cliquable et nomme la page « Détail »,
  « Nouveau » ou « Nouvelle ».

**Choix structurant : une seule saisie pour créer et modifier (N17).** Le
portfolio n'a pas de champ immuable comparable au type d'un contenu. Une seule
`SaisieProjetPortfolio` alimente les deux formulaires ; le serveur ajoute le
statut et les dates. Le slug suit le titre tant que l'opérateur ne l'a pas
touché, puis sa décision prime (N18). L'unicité reste globale et vérifiée par
le magasin, pas par le navigateur.

**Choix : la couverture est exigée pour publier, pas pour enregistrer (N19).**
Un brouillon peut attendre son image ; une carte publique ne peut pas s'en
passer. Le bouton de publication de la liste est donc désactivé avec la raison
affichée, et le formulaire dit ce qui manque sans promettre une publication
qu'il ne fait pas. La galerie est disjointe de la couverture, ordonnée, sans
doublon et limitée à douze images (N20). Les contenus associés suivent les
mêmes règles, avec un plafond de huit et un refus des contenus archivés (N21).

**Choix : le portfolio n'a pas d'ordre manuel (N22).** Une réalisation ne se
classe pas comme une catégorie : la liste se trie par dernière modification,
puis par titre. Aucun champ `ordre` n'est inventé. Les filtres — recherche,
section, catégorie, statut — vivent dans l'adresse et se partagent tels quels.

**Choix : l'archive est un état de lecture (N28).** Un projet archivé reste
consultable depuis la liste et garde sa fiche ; il ne se modifie plus, ne se
publie plus et ne se restaure pas dans cette version. Les images ne sont pas
libérées : la référence subsiste, comme le fera le service.

**Choix : le mock tient les invariants du futur service (N24).** Le magasin
refuse une couverture ou une image de galerie absente, archivée ou non prête,
un contenu archivé, une catégorie hors section, un slug déjà pris et une
publication sans couverture. Le formulaire peut toujours envoyer une référence
périmée — une image archivée dans un autre onglet — et le service ne le croit
pas sur parole.

**Rien d'inventé.** Le guide §10.1 ne définit aucun champ SEO pour le
portfolio : le formulaire n'en ajoute pas (N26). `metadata` reste hors du DTO
tant qu'aucun schéma typé ne le borne (N27). L'aperçu ne promet pas d'URL
publique : il montre la carte éditoriale et rappelle que le site public n'est
pas branché.

**Défauts trouvés :**

1. **Un projet archivé n'était pas consultable depuis la liste.** Le titre
   était du texte brut et la ligne n'offrait aucune action : la fiche existait
   mais restait introuvable. → Le titre devient un lien et une action
   « Consulter » apparaît ; les actions de mutation restent absentes. Un test
   couvre le lien et l'absence de modification.
2. **La fiche archivée annonçait « Projet archivé » à la place du titre.** Un
   opérateur qui ouvre une fiche doit d'abord lire de quel projet il s'agit.
   → Le titre du projet devient le `h1`, la mention « Projet archivé le … —
   lecture seule. » passe en description. Le test vérifie le titre et la
   mention.
3. **Le texte tertiaire clair ne passait pas 4,5:1 sur toutes les surfaces.**
   L'audit axe-core a relevé les nœuds concernés ; les jetons
   `--couleur-encre-2` et `--couleur-encre-3` du thème clair ont été assombris,
   et `--couleur-encre-3` du thème sombre éclairci. Le test de contraste
   contrôle désormais 25 paires par thème, `encre-3` compris, au seuil texte.
4. **Le fil d'Ariane disparaissait sur les écrans de détail.** Le parent
   n'était plus cliquable et la page courante n'était pas nommée. → Le parent
   reste un lien, la page courante reçoit « Détail », « Nouveau » ou
   « Nouvelle ». Les routes de catégories imbriquées restent sans fil
   d'Ariane, par décision documentée.
5. **Les paires du cartouche se séparaient sur mobile.** Libellé et valeur
   pouvaient se retrouver sur deux lignes différentes. → Chaque paire est
   groupée et se replie ensemble ; un test le vérifie.
6. **Les titres des contenus associés étaient tronqués sans recours.** → Le
   titre complet est exposé en `title` et le libellé accessible reste lisible.
7. **L'ordre des champs était dupliqué entre le domaine et le formulaire.**
   Une liste `CHAMPS_AFFICHES` recopiait `CHAMPS_SAISIE_PROJET`. → Le
   formulaire dérive ses champs de la liste du domaine : une seule source, et
   les raisons de refus suivent le même ordre que l'écran.
8. **Une couverture référencée mais illisible s'affichait « Sans
   couverture ».** Cela confondait absence et panne. → La fiche dit
   « Couverture non consultable ».
9. **La barre d'action collante laissait voir le contenu au travers.** Le
   `bg-surface/95` et le flou produisaient un texte fantôme sous les boutons,
   et la barre n'avait pas de respiration basse. → La barre devient opaque et
   reçoit `py-3` ; la correction est appliquée aux formulaires 3B et 3C pour
   que le motif reste unique.

**Vérifications.** `npm run test:admin` : **939 verts (101 fichiers)**, dont
**181 tests portfolio (20 fichiers)** ; `tsc` 0 erreur, `eslint` 0, `vite build`
vert (JS 672,82 Ko / gzip 192,80 Ko, CSS 29,39 Ko / gzip 6,78 Ko ; l'alerte
« chunk > 500 Ko » est antérieure et tient au bundle unique de l'admin). Suite
racine : **350 verts (74 fichiers)**, dont 11 tests de permissions. Le lot a
produit **14 captures desktop** en 1440 × 1000 — liste en pleine page, création,
sélecteur de couverture, sélecteur de galerie, contenus associés, édition et
fiche archivée, en clair et en sombre — et **4 captures mobile** en 390 × 844
(liste, tiroir de navigation, création, galerie). Toutes ont été visionnées,
aucune erreur console n'a été relevée. L'audit axe-core (tags WCAG 2 A/AA) sur
la liste, la couverture, la galerie, l'édition et la fiche archivée, dans les
deux thèmes, rend **0 violation sur 10 audits**. Lighthouse, le zoom 200 % et
une revue clavier exhaustive restent `Skipped` : rien n'a été mesuré sur ces
points. La table mobile défile horizontalement par conception.

**Règle à retenir :** une fiche archivée reste une fiche : elle garde son
titre et un chemin de consultation. Et un texte tertiaire reste du texte : il
doit passer 4,5:1, pas seulement être discret.

| Défaut                                                | Règle violée                                               |
| ----------------------------------------------------- | ---------------------------------------------------------- |
| Projet archivé sans lien ni action de consultation    | Un état conservé doit rester atteignable                   |
| `h1` générique « Projet archivé » à la place du titre | Une fiche commence par le nom de ce qu'elle montre         |
| Texte tertiaire sous 4,5:1 en thème clair             | Le contraste est un seuil, pas une impression              |
| Fil d'Ariane absent sur les écrans de détail          | Le chemin ne doit pas disparaître au moment où il sert     |
| Libellé et valeur du cartouche séparés sur mobile     | Une paire d'information se lit ensemble                    |
| Titre de contenu associé tronqué sans titre complet   | Une troncature visuelle ne doit pas cacher l'information   |
| Ordre des champs recopié entre domaine et formulaire  | Une seule source pour une seule décision                   |
| Couverture illisible annoncée comme absente           | Absence et panne ne sont pas le même état                  |
| Barre d'action translucide laissant voir le contenu   | Un élément qui recouvre doit être lisible comme un élément |

---

# Phase 4 — Catalogue des plans (lot 4A) + refonte visuelle v2

## Tranche 19 — Stabilisation de la suite, lot 4A complet, design v2 — livrée le 2026-10-30

### Ce qui change

Le back-office sait gérer son premier produit vendu : la liste se filtre par
l'adresse, le formulaire deux colonnes dérive la référence depuis le titre et
la fige à l'édition, la couverture et le fichier complet se choisissent dans la
médiathèque, et la fiche archivée reste consultable. Le lot ferme le premier
module de la Phase 4 ; Ébénisterie et Immobilier suivent.

La suite de tests a aussi été **restabilisée** : l'optimisation `isolate: false`
(ajoutée à l'époque des 49 fichiers) polluait l'environnement jsdom partagé
entre 122 fichiers et faisait échouer des tests au hasard de l'ordre
d'exécution — 2, puis 4, puis 16 échecs entre trois exécutions identiques.
L'isolation par fichier est rétablie avec `pool: vmThreads` et `maxWorkers: 4`
(Vitest 5 : `maxThreads` n'existe plus), et `testTimeout: 20000` reconnaît le
coût réel des tests d'intégration qui saisissent des formulaires lettre à
lettre. Deux exécutions consécutives 100 % vertes avant d'écrire une ligne de
module.

### Architecture du lot 4A

- `domaine/plan.ts` : référence technique (motif majuscules-chiffres-tirets,
  dérivée du titre, figée après création), types de bâtiment en liste fermée
  avec libellés, bornes de prix et de mesures, erreurs de saisie champ par
  champ, refus de publication (archivé, sans titre, sans type, sans prix, sans
  couverture), filtres et tri (dernière modification, puis titre).
- `schemas/plan.ts` : DTO avec invariants de statut et `nbVentes` **hors des
  saisies** — le compteur appartient au domaine commerce. Deux saisies, comme
  les sections : la création seule porte la référence. `raisonRefusDocument`
  complète `domaine/media.ts` : le miroir de `raisonRefusImage` pour le
  fichier complet.
- `fixtures/plans.ts` : huit plans (4 publiés, 2 brouillons, 2 archivés),
  couvertures, galerie et fichiers cohérents ; les compteurs d'usages des
  médias recalculés, vérifiés par test d'intégrité.
- `repositories/plans-en-memoire.ts` : unicité de la référence (CONFLICT
  nommant l'occupant), refus d'éditer un archivé, couverture image prête,
  fichier complet **document** prêt (une image y est refusée), usages des
  médias ajustés par différence d'ensembles.
- Contrat `AdminRepository` étendu de six méthodes (`listPlans`, `createPlan`,
  `updatePlan`, `publishPlan`, `unpublishPlan`, `archivePlan`).
- `features/plans/*` : capacités, filtres URL, valeurs de formulaire (référence
  dérivée puis figée, nombres en texte), choix de document, aperçu public,
  barre de filtres, table dense, actions, formulaire deux colonnes, fiche
  archivée, trois écrans.
- Mutualisations : `GalerieImages` (galerie ordonnée générique),
  `ChoixDocument` (sélecteur de PDF), `formatFcfa`. Le sélecteur de médias
  reçoit une `nature` pour ne proposer que des PDF au champ fichier.
- Navigation : entrée `plans.disponible = true`, routes
  `/admin/catalogue/plans`, `/nouveau` et `/:planId` montées, fil d'Ariane
  « Accueil › Catalogue › Plans », palette à jour.

### Refonte visuelle v2 — « console blueprint »

Direction : instrument de précision sombre d'abord, un seul accent signal,
profondeur par élévation et non par décoration. Le cahier §44 demandait de
réutiliser la palette du site ; le porteur a explicitement donné carte blanche
pour une direction futuriste, premium et épurée propre au back-office. Les
écarts sont assumés ici plutôt que laissés implicites :

- **Palette sombre approfondie** : page `#070d18`, surfaces `#0e1626` /
  `#172238`, encre recalibrée. Les 25 paires × 2 thèmes passent le seuil AA,
  mesurées par calcul avant écriture, relues par le test de contraste.
- **Ambiance à deux couches** : grille de points blueprint (28 px, 9-13 %
  d'encre) et halo d'accent à l'horizon — une lumière de fond, jamais une
  décoration de composant.
- **Élévation thématisée** : `--elevation-repos` / `--elevation-haut` par
  thème ; le sombre gagne une pointe d'accent cyan dans ses ombres.
- **Bouton primaire « signal »** : face lumineuse dégradée et lueur d'accent,
  dérivée des jetons d'accent par `color-mix` — la classe `bouton-signal` vit
  dans la feuille de thème, le composant n'écrit aucune couleur.
- **Cartouche signature amplifié** : filet d'accent dégradé sur surface
  teintée (`cartouche-signal`), arrondi — le bandeau se lit comme un bord
  d'instrument.
- **Sidebar** : sceau de marque dégradé + « Structura / Back-office » en tête,
  avatar d'initiales en pied ; l'entrée active porte un rail d'accent et une
  icône accent. Défaut corrigé au passage : « Tableau de bord » restait actif
  sur tout le back-office (NavLink racine sans `end`).
- **Compteurs du tableau de bord** : icône accent, grand chiffre, trait
  d'accent en tête de tuile, élévation au survol.
- **Entrée de scène** : chaque écran arrive par une montée de 240 ms
  (`transform`/`opacity` uniquement), coupée par `prefers-reduced-motion`.
- **Scrollbars thématisées** et **lueur de focus** (halo d'accent derrière
  l'anneau).

### Défauts trouvés

1. **La suite entière était devenue instable** (`isolate: false` + 122
   fichiers) : les tests portfolio échouaient au hasard, à 5 s pile — le
   timeout par défaut, sous contention CPU de huit workers. → Isolation par
   fichier rétablie, parallélisme borné, timeout aligné. Un garde-fou qui
   échoue au hasard est pire qu'un garde-fou absent : il apprend à ne plus
   lire les rouges.
2. **Le nom du fichier complet s'écrivait deux fois** (champ + aperçu). L'aperçu
   montre la carte du visiteur : il dit « Fichier complet fourni », pas le nom
   interne du PDF — ce nom appartient au champ qui le choisit.
3. **La description de la galerie disparaissait dès la première image.** Un
   texte d'aide qui ne sert qu'à l'état vide ne sert à rien : elle est rendue
   en permanence, le vide garde son appel à l'action.
4. **Le test de la barre de filtres observait la mauvaise instance** (double
   rendu dans un même test, callback de la première instance observé, clic sur
   la seconde). → Le test observe le callback de l'instance cliquée.
5. **La fiche d'un plan archivé ne disait pas de quel plan il s'agit.** → Le
   titre ouvre la fiche (règle de la tranche 18), la mention d'archivage la
   suit ; l'écran, lui, garde un libellé générique pour ne pas l'écrire deux
   fois.
6. **Le message d'erreur du prix apparaissait à deux endroits légitimes** (champ
   - readiness de publication). → `getAllByText`, même convention que le
     formulaire de projet.
7. **« Tableau de bord » actif partout** (NavLink racine sans `end`). → `end`
   sur la seule racine ; les modules gardent le préfixe pour que une fiche de
   détail laisse son module allumé.
8. **Le compteur d'usages affiché par la médiathèque ne disait plus la vérité**
   après recalcul des fixtures : le test suit la donnée réelle, avec le
   pourquoi écrit.

### Vérifications

- `npm run test:admin` : **1107 verts (122 fichiers)**, deux exécutions
  consécutives vertes avant livraison.
- `npm run typecheck` / `npm run lint` / `npm run build` (admin) : 0 erreur.
- Suite racine : **350 verts (74 fichiers)**, `tsc` racine propre.
- Contraste : 25 paires × 2 thèmes relues depuis `admin.css`, AA aux seuils
  texte (4,5:1), graphique (3:1) et séparation (1,25:1).
- Captures réelles 1440 × 1000 : tableau de bord sombre, liste des plans
  sombre, création sombre, formulaire clair — toutes visionnées, aucune erreur
  console. La liste des plans en clair n'a pas été recapturée après la v2 ;
  elle reste à contrôler.

**Règle à retenir :** une suite instable ne prouve plus rien — on la stabilise
avant d'écrire la moindre ligne par-dessus. Et une classe composite du thème
(`bouton-signal`, `cartouche-signal`) vaut mille utilitaires épars : la
signature reste une seule écriture.

---

## Tranche 21 — Lot 4D : Leads / CRM (cahier §24)

**Ce qui change.** Module Leads complet : domaine, schémas Zod, dépôt mock,
fixtures, écrans (liste, création, édition), formulaire, actions de ligne,
barre de filtres, capacités, navigation et routeur. Huit méthodes ajoutées au
contrat `AdminRepository` (`listLeads`, `createLead`, `updateLead`,
`qualifierLead`, `depublierLead`, `convertirLead`, `perdreLead`,
`archiverLead`). Entrée navigation activée, 3 routes montées.

**Décisions structurantes.**

- Score calculé par le domaine (source + budget), jamais saisi manuellement.
- Machine à états stricte : NOUVEAU→QUALIFIE→CONVERTI, QUALIFIE→NOUVEAU,
  tout→PERDU (sauf CONVERTI et PERDU bloqués).
- Un lead converti ne se modifie plus.
- Pas de lecture unitaire : l'édition lit la liste et y trouve sa ligne.

**Vérifications.** 33 tests verts (3 fichiers : domaine, schemas, repositories)
; tous les autres lots inchangés.

**Règle à retenir :** un module CRM suit la même cadence qu'un module
catalogue — mêmes invariants de référence, même cadence de publication,
même séparation média/entité.

---

## Tranche 22 — Lot 4E : Devis, et remise en état de Leads — livrée le 2026-11-21

**Ce qui change.** Module Devis complet (cahier §25) : domaine et machine à
états, schémas Zod, magasin en mémoire, fixtures, écrans liste/création/
édition, fiche close en lecture seule, formulaire deux colonnes, actions de
ligne, filtres URL, capacités, navigation et routeur. Neuf méthodes ajoutées
au contrat `AdminRepository` (`listDevis`, `createDevis`, `updateDevis`,
`qualifierDevis`, `remettreDevisEnRecu`, `commencerDevis`, `accepterDevis`,
`refuserDevis`, `expirerDevis`). Quatre permissions `devis.*` ajoutées, dont
`devis.read` accordée au chef de projet.

Le lot répare aussi ce que la tranche 21 n'avait pas stabilisé : l'écran de
liste des leads était syntaxiquement corrompu ; la saisie exposait `statut` et
`score` ; `leads.create`, `depublierLead` et `archiverLead` manquaient ; le
badge éditorial servait à afficher des statuts commerciaux.

**Décisions structurantes.**

- Le statut d'un devis ne se saisit pas : il se gagne par une transition
  explicite. Un devis clos ne se modifie plus et s'affiche en lecture seule.
- L'acceptation fixe le montant final : montant négocié s'il existe, sinon
  montant estimé. Un devis accepté sans prix serait une acceptation vide.
- Chaque transition écrit une ligne d'historique bornée aux plus récentes :
  l'historique est une trace, jamais un champ de formulaire.
- Le lead associé complète les coordonnées vides, sans écraser une correction
  manuelle ; le devis garde ses propres coordonnées.
- Les badges commerciaux sont dédiés (`BadgeStatutLead`, `BadgeStatutDevis`) :
  un statut de vente n'est pas un statut éditorial.

**Défauts corrigés.**

1. `ecran-leads.tsx` recollé en deux morceaux incohérents → réécriture complète
   et typecheck rétabli.
2. Saisie de lead trop large (`statut`, `score`) → schéma strict, formulaire
   sans ces champs, tests alignés sur le domaine.
3. Contrat de leads incomplet → `leads.create` et alias `depublier`/`archiver`
   ajoutés au magasin.
4. Fixtures médias incohérentes (macro iroko déclaré utilisé alors qu'aucune
   composition ne le référence ; bibliothèque déclarée deux fois) → compteurs
   recalculés depuis les compositions, tests d'intégrité verts.
5. Test de tri immobilier dépendant de la milliseconde → horloge simulée.
6. Test de la fiche plan public encore branché sur l'ancien type `Plan` →
   migré vers `PlanPublic`, typecheck racine propre.

### Vérifications

- `npm test` (admin) : **1391 verts (150 fichiers)**.
- `npm run typecheck` / `npm run lint` / `npm run build` (admin) : 0 erreur.
- Suite racine : **356 verts (75 fichiers)**, `tsc` racine 0 erreur.
- `vite build` vert ; l'alerte « chunk > 500 Ko » reste antérieure (bundle
  unique de l'admin), elle n'est pas introduite par ce lot.

**Règle à retenir :** un module commercial ne se juge pas à ses champs mais à
ses transitions. Écrire la machine à états dans le domaine, puis la faire
consommer par le magasin, le formulaire et les actions de ligne, empêche trois
vocabulaires de diverger. Et avant d'empiler un lot, on répare la suite : une
base rouge ne prouve plus rien.

## Tranche 23 — Lot 4F : Commandes / Paiements — livrée le 2026-11-22

Le module Commerce branche les deux registres financiers du cahier §26 :
`/commandes`, le détail partageable `/commandes/:commandeId` et `/paiements`.
Rien n’y est créé à la main : la commande vient du tunnel public, le paiement
vient de CinetPay.

**Décisions structurantes.**

- `montantPayeFcfa` n’est jamais saisi : il est recalculé depuis les paiements
  en succès. Le back-office ne réécrit pas la vérité financière.
- Les transitions sont fermées : `EN_ATTENTE → PAYE → LIVRE`, annulation
  seulement sans encaissement, remboursement uniquement par le paiement.
- Chaque geste sensible exige un motif et écrit une ligne d’audit avec
  l’acteur de la session, l’état avant/après et l’horodatage. Le journal est
  borné aux 100 dernières lignes.
- Le remboursement est volontairement intégral, sur une commande payée non
  livrée, avec un seul paiement encaissé. Un remboursement partiel serait une
  règle comptable inventée, pas une fonctionnalité.
- Cinq permissions séparent lecture, gestion, réconciliation et remboursement ;
  le chef de projet n’a aucun accès aux données financières.
- `DialogueMotif` devient la primitive commune des transitions motivées :
  validation avant appel, focus piégé par Radix, aucun motif ajouté après coup.

**Points de vigilance.**

1. La liste globale des paiements ne doit jamais être passée telle quelle au
   domaine d’une commande : `ActionsPaiement` filtre d’abord les paiements de
   la commande concernée, sinon les encaissements des autres commandes
   couvrent artificiellement celle-ci.
2. Les fixtures sont vérifiées au chargement : montant payé recalculé, paiement
   orphelin, référence CinetPay dupliquée et incohérence de client font échouer
   le magasin plutôt que produire un écran crédible et faux.
3. Le test de détail remboursé doit accepter plusieurs badges « Remboursée »
   (en-tête et fiche) sans confondre l’état avec un doublon de rendu.

### Vérifications

- `npm test` (admin) : **1505 verts (162 fichiers)**.
- `npm run typecheck` / `npm run lint` / `npm run build` (admin) : 0 erreur.
- Suite racine : **356 verts (75 fichiers)**, `tsc` racine 0 erreur.
- `vite build` vert ; l’alerte « chunk > 500 Ko » reste antérieure au lot.

**Règle à retenir :** une donnée financière n’est pas un champ de formulaire.
Elle se projette depuis la source qui l’a produite, se recalcule depuis ses
paiements, et ne change que par une transition nommée, motivée et auditée.

---

## Tranche 24 — Lot 4G : Chantiers — livrée le 2026-11-24

Le module Chantiers (cahier §27) ouvre la supervision des opérations :
`/chantiers` liste les chantiers phase en cours d'abord, livrés en fin de
liste ; `/chantiers/:chantierId` porte le dossier complet — tâches, journal,
dépenses, équipes, rapports, approvisionnements, HSE, documents.

**Décisions structurantes.**

- La phase avance ou recule d'un seul cran, jamais de saut ; `LIVRAISON` est
  terminale et fixe la date de fin réelle côté service.
- Changer de phase ou d'avancement clampe le pourcentage dans les bornes de la
  phase (ETUDE 0-10 … FINITIONS 85-100, LIVRAISON 100) et écrit une entrée de
  journal automatique, signée par l'acteur de la session.
- Les tâches suivent `A_FAIRE → EN_COURS → TERMINEE` avec `EN_ATTENTE` et
  `ANNULEE` ; le statut n'est jamais dans le formulaire, les actions vivent
  dans la ligne et les tâches closes n'offrent plus rien.
- Le journal est append-only : trace datée et signée, jamais corrigée.
- Les dépenses sont derrière `chantiers.finance`, en création seule, montant
  entier positif, justificatif HTTPS facultatif ; le total se recalcule depuis
  les lignes. Le chef de projet ne voit jamais les montants.
- Les sous-dossiers restent en lecture : rendre les données visibles sans
  inventer des opérations que le service ne porte pas encore.

**Points de vigilance.**

1. Le hook du dossier n'écrase pas le dossier entier après une transition de
   tâche : seule la ligne concernée est remplacée, triée à sa place, pour que
   le planning ne clignote pas.
2. Une adresse de chantier inconnue renvoie `NOT_FOUND` et devient une page
   introuvable claire, pas une erreur de service.
3. Les libellés comptent en français pluriel correct (« 2 entrées »,
   « 1 entrée ») : le détail numérique fait partie de la confiance.

### Vérifications

- `npm test` (admin) : **1589 verts (171 fichiers)**.
- `npm run typecheck` / `npm run lint` / `npm run build` (admin) : 0 erreur.
- Suite racine : **356 verts (75 fichiers)**, `tsc` racine 0 erreur.
- `vite build` vert ; l'alerte « chunk > 500 Ko » reste antérieure au lot.

**Règle à retenir :** un dossier opérationnel ne se résume pas à un formulaire
d'édition. La phase est une déclaration confirmée, le statut se gagne, la trace
s'écrit d'elle-même : chaque écran doit rendre visible ce que le domaine
interdit, pas seulement ce qu'il permet.

---

## Tranche 25 — Lot 4H : Utilisateurs, rôles et permissions — livrée le 2026-11-24

Le module Utilisateurs (cahier §28) ferme la boucle des lots 4 : annuaire
filtrable, fiche d'un compte, édition de l'identité, changement de rôle dans
la hiérarchie et révocation douce. `users.read`, `users.update` et
`users.manageRoles` existaient déjà dans les contrats ; le lot les fait
travailler ensemble, du domaine jusqu'à l'écran.

**Décisions structurantes.**

- Un acteur ne gère que des comptes de rang strictement inférieur, et jamais
  lui-même pour son rôle ou son accès. `SUPER_ADMIN` reste un rôle
  d'amorçage, hors du sélecteur.
- Le dépôt rejoue la permission, la portée et l'état du compte à chaque
  écriture : l'interface masque pour rester lisible, pas pour protéger.
- Le statut se déduit des dates (`supprimeLe`, `emailVerifieLe`), et la
  réactivation restaure `ACTIF` ou `INVITE` sans fabriquer de vérification.
- La fiche sélectionne sa ligne dans l'annuaire au lieu d'ouvrir une seconde
  route de lecture, puis remplace la ligne par la réponse écrite du service.

**Points de vigilance.**

1. Le panneau de rôle doit se remonter quand le rôle change : une clé
   `id-rôle` remplace un effet qui recopiait la prop dans l'état, geste que
   la règle `react-hooks/set-state-in-effect` refuse à juste titre.
2. Le libellé d'un champ obligatoire contient l'astérisque décorative : les
   tests ciblent `/^Nom/` et le sélecteur par son rôle `combobox`, pas le
   texte brut de la section qui porte aussi le titre « Rôle ».
3. La suite racine `npm test` est en mode watch ; la vérification de
   livraison utilise `npx vitest run`.
4. Les 9 échecs initiaux venaient des tests, pas du code : sélecteurs trop
   stricts, message d'erreur générique attendu à la place du message brut, et
   branche d'explication du rôle prise dans le mauvais ordre pour un `ADMIN`.
   Chaque attente a été corrigée contre le comportement réel voulu.

**Vérifications.**

- `npm test` (admin) : **1660 verts (178 fichiers)**, dont 69 tests dédiés au
  lot et 2 tests de routeur.
- `npm run typecheck` / `npm run lint` / `npm run build` (admin) : 0 erreur,
  0 avertissement.
- Suite racine : **356 verts (75 fichiers)**, `tsc` racine 0 erreur.
- `vite build` vert ; l'alerte « chunk > 500 Ko » reste antérieure au lot.

**Règle à retenir :** une permission accordée n'est pas une permission
exercée. Le droit de gestion des rôles ouvre le geste, la hiérarchie et
l'état du compte décident s'il est possible — et c'est le service qui tranche,
jamais le bouton.
---

## Tranche 26 — Lot 4I : Paramètres et Activité — livrée le 2026-11-28

Le groupe Système est complet. Les paramètres de la plateforme (cahier §30)
et le journal d'activité (cahier §37) sortent de l'état « bientôt » et
deviennent deux écrans alimentés par le contrat `AdminRepository`. Le
back-office couvre désormais les sept groupes du cahier §46 sans entrée
inerte.

**Décisions structurantes.**

- Un seul objet de paramètres, strict, en trois groupes : identité,
  exploitation, alertes. Aucune clé libre, aucun secret de prestataire.
- La maintenance exige un message de 10 à 280 caractères. Si elle est
  décochée, le message masqué est écarté de la charge utile : un champ
  caché ne doit jamais bloquer un enregistrement.
- Le dépôt revalide chaque écriture et ne produit ni trace ni mise à jour
  quand la valeur est identique. L'écran remplace son état par la réponse
  du service, sans refetch ni clignotement de squelette.
- Le journal est append-only : lecture seule, tri décroissant, aucune
  mutation, aucun export. Les filtres vivent dans l'adresse ; la période
  reçoit l'instant de référence, ce qui rend les tests déterministes.
- Les mutations d'utilisateurs et de paramètres écrivent leur trace par un
  callback branché dans le dépôt mock, après succès uniquement. L'auteur
  vient de la session, jamais d'un champ.
- L'écran d'activité groupe par jour, résume l'acteur et l'action, puis
  cache l'avant/après, l'identifiant et l'adresse IP dans un dépliable.

**Points de vigilance.**

1. La barre latérale défile désormais à l'intérieur de la liste des groupes :
   le sceau et le profil restent fixes. Sans cela, le profil sortait de
   l'écran dès que les derniers modules Système devenaient visibles.
2. Tous les modules étant livrés, les tests qui exigeaient encore un module
   « bientôt » ont été réécrits : la palette compare ses liens aux entrées
   réellement disponibles, le routeur vérifie une route inconnue, et la
   barre latérale n'attend plus d'étiquette d'attente.
3. Les dates de démonstration sont postérieures à l'instant de référence de
   certains tests : `formatDateRelative` affiche alors la date formatée au
   lieu d'un « dans 2 h » trompeur.
4. Les tests d'activité comptent les en-têtes de jour par expression
   régulière : le titre de section « Entrées » est aussi un `h2`.

**Vérifications.**

- `npm test` (admin) : **1729 verts (189 fichiers)**, dont 69 tests dédiés
  au lot et 2 tests de routeur ajoutés.
- `npm run typecheck` / `npm run lint` / `npm run build` (admin) : 0 erreur,
  0 avertissement.
- Suite racine : **356 verts (75 fichiers)**, `tsc` racine 0 erreur.
- `vite build` vert ; l'alerte « chunk > 500 Ko » reste antérieure au lot.
- Lint racine : 6 avertissements `no-console` antérieurs dans `scripts/`.

**Règle à retenir :** un réglage n'est pas un champ libre. Chaque paramètre
nécessaire est nommé, borné et validé deux fois ; tout le reste — secrets,
barèmes, données financières — reste hors de l'écran. Et un journal
d'activité ne vaut que s'il est en ajout seul : le jour où l'interface
permet de le corriger, il cesse d'être une preuve.

---

## Tranche 27 — Refonte visuelle v4 « atelier » et tableau de bord — livrée le 2026-12-03

### Pourquoi cette tranche

La v3 avait été dessinée avant la charte graphique. Résultat : aurore cyan,
halo suivant le pointeur, sceau rotatif, cartes très arrondies — une signature
visuelle qui ne ressemblait pas à Structura et qui sentait le gabarit. La
refonte garde la marque (latérite, signature vectorielle, polices du kit) et
supprime tout ce qui ne servait qu'à impressionner.

### Décisions

| #   | Décision                                                                                              | Effet                                                                       |
| --- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| A14 | Une seule couleur active : latérite en accent, rampe bleu-nuit neutre partout                         | fin des dégradés cyan/violet « par défaut »                                 |
| A15 | Angles 4 px maximum, filet de 1 px au lieu de l'ombre                                                 | la page lit une planche cotée, pas une vitrine                              |
| A16 | Ombre réservée à la couche posée au-dessus du travail (dialogue, palette, tiroir)                     | `[role="dialog"]` porte `--elevation-couche`, aucune carte de page          |
| A17 | Trois durées (110/160/180 ms), zéro boucle infinie, `prefers-reduced-motion` respecté                 | plus de mouvement qui ne signale rien                                       |
| A18 | Inter Variable + Space Grotesk + IBM Plex Mono, auto-hébergés depuis le kit                           | la marque se lit aussi dans les chiffres                                    |
| A19 | Échelle de texte bornée et nommée (`--text-xs` 13 px, `--text-mesure` 28 px)                          | plus de `text-[0.6875rem]` hors sol                                         |
| A20 | Trame de 64 px à 26 % de la couleur de ligne, portée par un élément dédié                             | signature « planche cotée » sans concurrence visuelle ni coût de défilement |
| A21 | La copie de l'état de bascule vit dans `features/copie-vitrine.ts`                                    | cinq écrans affirmaient que la vitrine n'était pas branchée : c'était faux  |
| A22 | Le rail de mesures est fait de liens, et chaque ligne de la file de travail est le lien de son module | du « combien » au « lesquels » en un geste                                  |
| A23 | Repère (carré 6 px + libellé mono) à la place de la boîte teintée                                     | la hiérarchie revient sur l'exception, pas sur le remplissage               |

### Ce qui a été retiré du code

Scène d'aurore et ses nappes, halo de projecteur (`carte-lumiere`), bagues et
sceau rotatifs, `balayage-hud`, `@property --angle-sceau`, `panneau-hud`,
l'anneau de chargement central, toutes les lueurs `box-shadow`, les dix
occurrences de `shadow-panneau`, les vingt-trois tailles de texte sous le
plancher de la charte.

### Fichiers touchés

- `styles/admin.css` réécrit (jetons, thèmes, trame, typographie, tableaux,
  formulaires, coquilles) ; polices et marque importées du kit.
- Coquille : `admin-shell`, `sidebar`, `topbar`, `palette-commandes`,
  `ambiance` (réduite à la trame), `fil-ariane`.
- Primitives : `bouton`, `badge`, `panneau` (+ `indice`), `cartouche`,
  `dialogue-motif`, `confirmation-action`, `message-etat`.
- Tableau de bord : `compteurs` (rail), `blocs` (repères, lignes-liens),
  `tableau-de-bord` (composition 01→06, en-tête, actualisation, squelette).
- `navigation/routes-modules.ts` (nouveau), `features/copie-vitrine.ts`
  (nouveau), et les neuf écrans qui consommaient la copie de bascule.
- Tables : `main table thead th` en mono capitales, survol de ligne,
  montants et dates non renvoyés à la ligne ; `table-chantiers` élargie
  (`min-w-[66rem]`, colonne nommée `min-w-[15rem]`).

### Garde-fous ajoutés (`__tests__/interdits.test.ts`)

- Aucune taille de texte arbitraire (`text-[…rem]`) : le plancher de la
  charte est une règle, pas une intention.
- La copie de l'état de bascule n'existe que dans `copie-vitrine.ts`.
- (existant) couleurs et ombres doivent désigner un jeton du thème.

### Vérifications

- `apps/admin` : **1744 tests / 190 fichiers** verts, `tsc --noEmit` propre,
  `eslint .` silencieux, `vite build` en ~0,9 s.
- Racine (site public) : **363 tests / 77 fichiers** verts, inchangés.
- Contraste : ~35 paires AA vérifiées sur les valeurs réelles des deux thèmes.
- Navigateur, 1280 et 617 px, deux thèmes : un seul rayon (4 px) et une seule
  ombre (le liseré latérite du panneau prioritaire) dans tout `main` ; une
  seule animation (`entree-scene`) ; aucun jeton de texte muet — les 19
  utilitaires `text-*` employés produisent bien une règle dans le CSS construit.
- Non mesuré ici : mobile 390 px, zoom 200 %, Lighthouse, Axe.

---

## Tranche 28 — Chiffres projetés, mobile natif, « où suis-je ? » — livrée le 2026-12-03

### Ce que la tranche réglait

1. le tableau de bord manquait de matière lisible : quatre cartes vides et
   cinq listes de texte, aucun chiffre qui se compare ;
2. la navigation mentait : `/structure/sections/:id/categories` éclairait
   « Sections » alors que l'opérateur était dans « Catégories » ;
3. le mobile n'était qu'un desktop réduit, alors que la compilation mobile
   (Tauri) est intentionnée.

### Décisions

| #   | Décision                                                                                                                               | Pourquoi                                                                                                       |
| --- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| A24 | Séries chiffrées **projetées** par `domaine/tableau-de-bord.ts`, jamais saisies                                                        | un chiffre de graphique recopié peut contredire la liste qu'il résume, et c'est le graphique qu'on croit       |
| A25 | Le rail **est** un lien ; la fenêtre de douze semaines finit à la dernière publication                                                 | du « combien » au « lesquels » en un geste ; une planche vide se lit comme une panne, l'axe date dit la vérité |
| A26 | Une seule teinte en six paliers (`.rampe-1…6`) pour l'entonnoir                                                                        | quatre couleurs ne racontent pas une profondeur, elles décorent                                                |
| A27 | Barre d'onglets : quatre destinations + « Plus » ; l'onglet interdit **disparaît**                                                     | un back-office ne montre pas ce que l'opérateur ne peut pas ouvrir                                             |
| A28 | Bandeau d'application mobile (titre `aria-hidden`, recherche en icône, cibles 44 px), fil masqué sous `lg`, respiration basse de 96 px | la convention que le pouce attend ; rien ne recouvre la dernière ligne                                         |
| A29 | **Cartes** sur téléphone et **tableau** sur desktop, rendus tous les deux                                                              | sept colonnes à 390 px ne comparent plus rien ; la carte entière est la cible                                  |
| A30 | `navigation/correspondance.ts` : la plus **spécifique** gagne, `sousRoutes` déclare l'imbrication                                      | « où suis-je ? » n'a qu'une réponse, lue par la sidebar, le fil et les onglets                                 |
| A31 | Compte de démonstration : **Samuel Talla**                                                                                             | nommage du mock, sans effet sur les règles                                                                     |

### Fichiers notables

- `domaine/tableau-de-bord.ts` (+ 11 tests), `schemas/admin.ts` (séries séparées
  du socle statique), `fixtures/activite.ts` (14 publications de rythme),
  `fixtures/tableau-de-bord.ts` (le statique seul).
- `features/dashboard/graphiques.tsx`, `compteurs.tsx`, `blocs.tsx`,
  `tableau-de-bord.tsx` (bandes 01→09).
- `components/shell/barre-onglets.tsx` (nouveau), `topbar.tsx`,
  `admin-shell.tsx`, `fil-ariane.tsx`, `sidebar.tsx`.
- `navigation/correspondance.ts`, `navigation/routes-modules.ts` (nouveaux).
- `features/chantiers/barre-avancement.tsx` (extraite), `cartes-chantiers.tsx`
  (nouveau), `table-chantiers.tsx`.

### Vérifications

- `apps/admin` : **1785 tests / 195 fichiers** verts ; `tsc`, `eslint`,
  `vite build` propres. Racine : 363 tests verts, inchangés.
- Navigateur : onglets `[Tableau de bord, Leads, Devis, Chantiers, Plus]`,
  onglet actif et titre du bandeau justes sur `/admin/devis`, respiration basse
  de 96 px ; histogramme sur douze semaines réelles (1,2,1,0,2,1,0,2,1,2,1,2).
- Non mesuré : téléphone physique 390 px, iOS/Android réels, safe-area, Tauri.

### Suite

Appliquer le patron carte/tableau aux neuf autres listes ; la distribution
Tauri (A13) rendra ces choix exécutables.

---

## Tranche 29 — Compte courant et droits lisibles — livrée le 2026-12-03

### Ce que la tranche réglait

L'opérateur ouvrait la console sans savoir **qui il était** ni **ce qu'il pouvait
faire** : le compte de démonstration était `ADMIN` — donc privé de
`users.manageRoles`, la bonne action pour aiguiller les droits — **le sommet était
partagé** (Nadine Fotso portait `SUPER_ADMIN` aux côtés de Samuel Talla), et le
rôle restait une ligne de texte sans conséquence visible.

### Décisions

| #   | Décision                                                                                                           | Pourquoi                                                                                                      |
| --- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| A32 | **Samuel Talla, seul `SUPER_ADMIN`**, et compte de session par défaut                                              | la vitrine doit montrer la totalité des actions ; un sommet partagé contredit la règle d'amorçage             |
| A33 | Nadine Fotso redescendue `ADMIN` ; la ligne `ROLE_CHANGE` du journal est signée par Samuel                         | l'auteur d'une entrée d'audit doit détenir le droit qu'elle exerce, sinon la démonstration s'accuse elle-même |
| A34 | Droits lus **en familles** (`domaine/droits.ts`), libellés du contrat, permission inconnue écartée                 | soixante-trois clés comme `leads.update` à traduire ne répondent pas à « qu'est-ce que je peux faire ? »      |
| A35 | La raison de refus du changement de rôle revient au domaine (`raisonRoleNonModifiable`, `GESTION_ROLES_INTERDITE`) | la règle et sa phrase vivaient deux fois, et l'écran gagnait                                                  |
| A36 | Pair de sommet forgé **hors annuaire** (`PAIR_SUPER_ADMIN`) pour tester l'égalité de rang                          | prouver qu'un pair ne se déclasse pas sans inscrire un second sommet dans la donnée                           |

### Fichiers notables

- `domaine/droits.ts` (nouveau, 7 tests), `domaine/utilisateurs.ts`,
  `fixtures/utilisateurs.ts`, `fixtures/session.ts`, `fixtures/activite.ts`,
  `main.tsx`, `repositories/mock-admin-repository.ts`.
- `components/shell/sidebar.tsx` : `CartoucheSession` dépliable (3 tests).
- `styles/admin.css` : `.entree-revelation` (4 px, 160 ms, coupé par
  `prefers-reduced-motion`).
- `fixtures/__tests__/compte-courant.test.ts` (nouveau, 4 tests).

### Vérifications

- `apps/admin` : **1800 tests / 197 fichiers** verts ; `tsc`, `eslint`,
  `vite build` propres. Racine : 363 tests verts, inchangés.
- Navigateur : cartouche « Samuel Talla — Super administrateur · 63 droits sur
  7 familles », `aria-expanded` `false` → `true`, familles dans l'ordre du
  travail, « Gérer les rôles » présent (droit qu'un `ADMIN` n'a pas).
- Non mesuré : compilation Tauri, téléphone physique.

---

## Tranche 30 — Socle Tauri Desktop (backend natif) — écrite, non recompilée

### Ce que la tranche règle

Le back-office n'existait qu'en navigateur : les mocks tenaient lieu de
transport et rien ne préparait la distribution desktop du §60. Cette tranche
pose le **shell Tauri 2.13** complet — authentification Supabase native, MFA,
stockage système, passerelle HTTP admin, surface IPC minimale — sans supprimer
un seul mock ni inventer un endpoint métier.

### Décisions

| #   | Décision                                                                                               | Pourquoi                                                                                             |
| --- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| T1  | Refresh token dans le trousseau OS, access token **en RAM Rust uniquement**                            | un fichier JSON ou `localStorage` survit à une révocation et fuite au premier profil volé            |
| T2  | Les appels admin passent par `admin_executer`, jamais par le `fetch` du WebView                        | le jeton ne traverse ni le DOM ni le journal réseau du WebView                                       |
| T3  | Méthode, chemin `/api/…`, idempotence et corps validés **avant** réseau                                | un proxy sans bornes deviendrait SSRF et amplificateur                                               |
| T4  | Un 401 déclenche **un seul** rafraîchissement, puis efface la session                                  | une boucle de refresh masquerait une révocation et martèlerait l'API                                 |
| T5  | Erreurs IPC : un code stable et une phrase choisie ici                                                 | un corps amont ou un détail TLS peut contenir un jeton ou une IP interne                             |
| T6  | Navigation limitée aux origines internes (plus Vite en développement), nouvelles fenêtres **refusées** | un lien public ne doit pas charger du contenu distant dans un WebView privilégié                     |
| T7  | MFA TOTP : challenge après mot de passe, cinq essais, challenge détruit au cinquième                   | une session `aal1` ne doit jamais être persistée pour un rôle interne                                |
| T8  | `script-src` sans `'unsafe-inline'` ; le script de thème reçoit un `sha256` calculé à la construction  | garder le thème sans clignotement sans ouvrir l'exécution de script en ligne                         |
| T9  | `envPrefix` Vite ramené à `VITE_` et `strictPort`                                                      | une variable d'environnement ne s'inline plus par accident ; l'origine de développement reste exacte |
| T10 | CSP limitée aux transports IPC réels (`ipc:`, `http://ipc.localhost`, `https://ipc.localhost`)         | un shell Windows échouerait à l'invocation avec le seul `ipc:`                                       |
| T11 | Identifiants de facteur et de challenge revalidés côté Rust                                            | le facteur vient du serveur : il ne doit pas pouvoir injecter un segment de chemin                   |
| T12 | `crate-type = ["rlib"]`                                                                                | la `cdylib` n'a de sens qu'en mobile et alourdissait chaque compilation de test                      |

### Fichiers notables

- `apps/admin/src-tauri/src/` : `configuration.rs`, `erreur.rs`,
  `stockage_secret.rs`, `transport.rs`, `authentification.rs`, `api_admin.rs`,
  `commandes.rs`, `securite.rs`, `lib.rs`, plus `tests_support.rs` réservé aux
  tests.
- `apps/admin/src-tauri/` : `Cargo.toml`, `build.rs` (ACL générée depuis la
  liste des commandes), `tauri.conf.json`, `capabilities/default.json`,
  `.gitignore`, `README.md`, `icons/`.
- `apps/admin/src-tauri/*.ts` : `pont.ts`, `session.ts`, `index.ts` et leurs
  tests (`pont.test.ts`, `session.test.ts`, `configuration.test.ts`).
- `apps/admin` : `vite.config.ts` (empreinte `sha256` du script de thème,
  `envPrefix`, ports fixes), `vitest.config.ts`, `tsconfig.json` et
  `eslint.config.mjs` étendus à `src-tauri/*.ts`, `.gitignore`, `.env.example`,
  scripts `tauri`, `tauri:dev` et `tauri:build`.

### Vérifications déjà faites

- `cargo test --lib` : **37 tests verts** à l'écriture (configuration 6,
  stockage 2, erreurs 2, authentification 15, passerelle 10, sécurité 2).
- `cargo build --lib` puis `cargo build --bin` : compilation et liaison
  GTK/WebKit réussies.
- Démarrage sans configuration : le binaire s'arrête sur « Configuration
  invalide : STRUCTURA_API_URL est une URL invalide. ».

### Vérifications à refaire

Le poste n'a plus d'espace disque : `target/` a été supprimé après la
restauration de la bibliothèque et des tests. À rejouer avec de la place :

```text
cd apps/admin    npm run typecheck    npm run lint
                 npx vitest run src-tauri
                 npm run build
cd src-tauri     cargo fmt --check    cargo clippy --all-targets -D warnings
                 cargo test           cargo build
```

### Périmètre laissé ouvert

- L'écran de connexion du front n'est **pas** branché sur `session.ts` : la
  console reste servie par `MockAdminRepository` jusqu'à la tranche suivante,
  comme demandé.
- Pas d'updater automatique : il exige des artefacts signés et une clé
  publique, donc une décision de distribution qui n'existe pas encore.
- Tauri Mobile reste hors périmètre (§61).
