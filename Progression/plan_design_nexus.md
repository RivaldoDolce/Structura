# Plan — Design v3.1 « NEXUS » (back-office)

> Rédigé le 2026-10-31 avant code, clos le 2026-11-09. Périmètre volontairement
> limité à la **couche design partagée** : `styles/admin.css`, `components/shell`,
> `components/ui`, `features/dashboard`, `lib/horloge.ts`. Aucun fichier du lot
> 4B/4C (domaine, schémas, dépôts, navigation, routeur, contrats, fixtures,
> docs `etat/evolution/plan_backoffice`) n'est touché : un second agent travaille
> sur ces surfaces en parallèle.

## 1. Intention

Le back-office v3 « console aurora » est lisible mais encore plat à l'écran.
La v3.1 pousse la direction **instrument de précision futuriste** sans
sacrifier la densité d'un outil de travail :

- une **scène vivante** : aurores lentes, sol en perspective, halo qui suit le
  pointeur, ligne de balayage HUD ;
- des **surfaces réactives** : tuiles qui s'inclinent, projecteur de carte
  sous le curseur, filets d'accent qui s'allument au survol des lignes ;
- une **signature HUD** : titre d'écran à rail d'accent, panneaux à coins
  techniques, cartouche à filet animé, horloge locale réelle dans la topbar ;
- des **transitions de navigation** par View Transitions (progressive
  enhancement, aucune dépendance ajoutée).

Contraintes tenues : contraste AA inchangé (aucune encre modifiée), aucune
preuve inventée (horloge = heure locale réelle, aucun faux statut système),
`prefers-reduced-motion` coupe toute animation décorative, et **zéro
dépendance npm** (le lockfile ne doit pas bouger sous l'autre agent).

## 2. Décisions

| #   | Décision                                                                     | Raison                                                                                                                        |
| --- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| X1  | L'ambiance vit dans un composant `Ambiance`, pas dans `body`                  | Le fond de page reste un repli statique ; la couche animée est `aria-hidden`, `pointer-events: none` et confinée au shell.      |
| X2  | Le halo suit le pointeur par variables CSS, écrites hors React                | Aucun re-rendu par frame ; une seule boucle rAF qui s'arrête quand le pointeur est immobile.                                    |
| X3  | Projecteur de carte par un seul écouteur délégué                              | Pas un écouteur par carte ; le projecteur est une `background-image`, donc le contenu reste cliquable par construction.         |
| X4  | Inclinaison des tuiles plafonnée à 3°                                         | L'effet se lit comme du relief, pas comme un jouet ; désactivé en mouvement réduit et sur pointeur grossier.                    |
| X5  | Horloge locale réelle, `aria-hidden`                                          | Un HUD peut afficher l'heure ; il ne peut pas inventer un état système. L'horloge est masquée aux lecteurs d'écran (bruit).     |
| X6  | View Transitions sur la scène uniquement, déclenchées par les liens latéraux  | Le chrome (sidebar/topbar) ne doit pas clignoter ; `view-transition-name: scene` isole le contenu. Repli silencieux sinon.      |
| X7  | Aucun jeton de couleur nouveau exposé aux composants                          | Les effets dérivent des jetons existants par `color-mix` ; le test de contraste reste la seule vérité.                         |
| X8  | Les squelettes restent en `animate-pulse` au balisage, requalifiés en CSS      | Une seule règle couvre tous les squelettes existants (balayage directionnel) sans toucher aux écrans, donc sans conflit 4B.    |

## 3. Tâches (TDD : test avant code quand la logique est testable)

### T-01 — Horloge locale — FAIT

- Surface : `src/lib/horloge.ts`, `src/lib/__tests__/horloge.test.ts` (3 tests).
- Preuve : tests verts (en premier rouges : module absent).

### T-02 — Couche d'ambiance — FAIT

- Surface : `src/components/shell/ambiance.tsx`, `__tests__/ambiance.test.tsx` (2 tests).
- Preuve : tests verts ; `aria-hidden` vérifié ; aucune couleur en dur.

### T-03 — Feuille de style — FAIT

- Surface : `src/styles/admin.css` (v3.1, ~740 lignes ajoutées).
- Contenu : aurores, sol en perspective, halo, balayage, rails d'accent,
  coins HUD, projecteur de carte, reflet du bouton signal, filet animé du
  cartouche, survol des lignes de table, entrée des dialogues Radix,
  squelettes requalifiés, titres d'écran, scrollbars/sélection/focus,
  View Transitions, `prefers-reduced-motion`.
- Preuve : tests contraste + garde-fous verts ; captures clair/sombre.

### T-04 — Shell réactif — FAIT

- Surfaces : `admin-shell.tsx`, `topbar.tsx`, `sidebar.tsx`, `palette-commandes.tsx`.
- Realisations : bloc « Console » avec horloge réelle ; sceau à anneau animé ;
  entrée active à rail + lavis d'accent ; palette en verre avec pied de
  raccourcis et flèche de validation ; `viewTransition` sur les liens latéraux.
- Correction de défaut découverte en revue : `/admin/` avec barre finale n'allumait
  aucune entrée (`NavLink end`) → calcul d'activité normalisé + test de non-régression.
- Preuve : tests shell/topbar/palette/sidebar verts.

### T-05 — Tableau de bord — FAIT

- Surfaces : `features/dashboard/{compteurs,tableau-de-bord}.tsx`.
- Realisations : tuiles inclinables (3° max) + projecteur + index décoratif
  masqué ; sections en cascade ; compteurs d'entête de panneau **réels**
  (longueurs de listes, doublés d'un libellé masqué).
- Correction de défaut découverte à l'axe : `dt` imbriqué hors du `div` de
  tuile → restructure (`dt`/`dd` enfants directs), axe repasse à 0.
- Correction de défaut découverte en revue mobile : panneaux plus larges que
  la grille (390 px) → `min-w-0` sur `Panneau`.
- Preuve : tests dashboard verts + captures.

### T-06 — États et squelettes — FAIT (approche X8)

- Surface : CSS uniquement (règle `main#contenu .animate-pulse`).
- Preuve : pas de balisage modifié, aucun test d'état cassé.

### T-07 — Vérification — FAIT

- `npx vitest run` (app admin) : **1141/1153 verts**. Les 12 échecs appartiennent
  tous au chantier 4B concurrent (archivage et usages médias/plans/portfolio) ;
  aucune surface design n'est en échec.
- `npx tsc --noEmit` : 2 erreurs, toutes dans les fichiers 4B en cours
  (`ebenisterie.test.ts`, `produits-ebenisterie-en-memoire.ts`) — hors périmètre.
- `npx vite build` : succès (736 ko JS, 59 ko CSS ; avertissement de taille de
  chunk préexistant). `npm run build` reste bloqué par le tsc du chantier 4B.
- axe-core (wcag2a/2aa/21a/21aa) : **0 violation** sur 11 écrans × 2 thèmes,
  sur 7 surfaces interactives × 2 thèmes et sur le tiroir mobile × 2.
- Captures 1440 × 1000 clair/sombre pour les 11 écrans, palette + tiroir
  d'import + édition média + confirmations + 3 formulaires, mobile 390 × 844
  (page complète), 200 % (720 × 500 CSS px), mouvement réduit.
- Lighthouse : **Skipped** (non demandé, hors lot).

## 4. Hors périmètre

- Aucun changement de logique métier, de schéma, de dépôt ou de navigation.
- Aucune nouvelle police, aucune image bitmap, aucune librairie d'animation.
- Aucun écran du lot 4B/4C (l'autre agent en est propriétaire).
- Aucune modification des docs `etat_backoffice.md`, `evolution_backoffice.md`,
  `plan_backoffice.md` (édition concurrente) : le journal design vit dans
  `evolution_design_nexus.md`.

## 5. Rollback

Chaque tâche est isolée : retirer `Ambiance` du shell, les classes HUD de
`Panneau`, et les blocs v3.1 de `admin.css` suffit à revenir à la v3. Aucun
changement de contrat public de composant (props inchangées).

## 6. Reste

- Les captures de cette passe sont stockées sous `/tmp/opencode/revue/`
  (stockage volatil) : à recopier dans `docs/` si l'on veut les archiver.
- L'avertissement de taille de bundle (> 500 ko) est préexistant : le
  découpage en chunks (code-splitting par lot) est une dette à traiter avec
  la Phase 6, pas une action design.
