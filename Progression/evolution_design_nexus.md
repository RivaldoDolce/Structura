# Évolution — Design v3.1 « NEXUS » (journal)

> Journal de la surcouche design du back-office. Le lot vit en parallèle du
> lot 4B/4C (cartier produits) piloté par un second agent : les fichiers
> `etat/evolution/plan_backoffice` restent sa propriété, ce journal documente
> uniquement les surfaces design.

## Tranche 1 — V3.1 « NEXUS » (2026-10-31 → 2026-11-09)

### Ce qui a été posé

**Scène (nouveau `components/shell/ambiance.tsx`, monté en premier dans le shell)**

- Deux aurores lentes (accent + succes) en fond, un voile de profondeur en
  sombre, un sol blueprint en perspective qui avance (28/34 s, 14 s), un halo
  d'accent qui suit le pointeur avec inertie (rAF s'arrête à l'immobile), une
  ligne de balayage qui traverse l'écran en 12 s.
- Toute la couche est `aria-hidden`, `pointer-events: none`, `contain: strict`,
  coupée en `prefers-reduced-motion`, aurores retirées sous 768 px, halo
  désactivé sur pointeur grossier (tactile).
- Le fond de page (`body`) redevient une grille de points statique : les
  lumières vivent dans la couche, plus dans le document.

**Surfaces réactives (CSS)**

- `.tuile-mesure` : inclinaison perspective 3° max pilotée par variables CSS
  (`--inclinaison-*`), projecteur local, liseré et lueur d'accent au survol ;
  index décoratif `01…04` masqué à l'accessibilité.
- `.carte-lumiere` : projecteur radial suivant le curseur via
  `--carte-x/--carte-y` écrits par un unique écouteur délégué dans `Ambiance`.
- `.panneau-hud` : quatre équerres d'accent aux coins, atténuées puis
  brillantes au survol ; `.panneau-entete` : filet de lumière sous l'entête.
- `main#contenu h1` : rail d'accent vertical + filet dégressif.
- `.bouton-signal` : reflet qui traverse le visage lumineux au survol/focus.
- `.cartouche-signal` : filet inférieur animé (7 s).
- Tableaux : ligne survolée = rail d'accent + lavis ; `:focus-within` suivi.
- Boîtes de dialogue Radix : entrée commune 200 ms (posée sur `data-state`).
- Palette `.palette-hud` : verre (backdrop-blur), anneau d'accent, pied
  `↑ ↓ naviguer · ↵ ouvrir · échap fermer`, flèche `↵` au survol des résultats.
- Squelettes : `animate-pulse` requalifié en balayage directionnel global,
  sans toucher au balisage des écrans.
- Scrollbars fines teintées accent, `::selection` accent, halo de focus sur
  les champs (hors champs en erreur).

**HUD et navigation livrée (TSX minimal)**

- `topbar.tsx` : bloc « Console » (pastille décorative, mot, heure locale
  réelle `lib/horloge.ts`, `aria-hidden`), anneau de la topbar, champ de
  recherche à lueur au survol, icône de thème remontée par `key` (rotation).
- `admin-shell.tsx` : `<Ambiance />` au premier rang, couches `z-10` pour
  aside/contenu derrière les modales.
- `sidebar.tsx` : sceau à anneau conique rotatif (`@property --angle-sceau`),
  entrée active = rail + lavis d'accent (sélecteur `nav[aria-label]`),
  compteur d'accès réel du rôle dans le profil.
- `panneau.tsx` : classes `panneau-hud`/`panneau-entete`, `min-w-0`.
- View Transitions : `main#contenu` nommé `scene`, lien latéral en
  `viewTransition`, sortie 160 ms/entrée 240 ms, chrome immobile, relance de
  `montee-scene` neutralisée sous `html:active-view-transition`.

**Tableau de bord**

- Tuiles (composant `Tuile`) : inclinaison + projecteur + index ; `dl`/`dt`/`dd`
  valides (enfants directs du `div` de tuile).
- Grilles en cascade (`grille-scene`, `grille-mesures`).
- Compteurs d'entête de panneau réels (`CompteurPanneau`, libellé masqué
  « N éléments ») sur À traiter, Publications, Sections, Alertes, Activité.

### Tests écrits avant code

- `lib/__tests__/horloge.test.ts` : 3 tests sur `formaterHeure` (HH:MM:SS,
  zéros de tête, 24 h) — écrits rouges avant le module.
- `components/shell/__tests__/ambiance.test.tsx` : couche décorative sans
  contrôle interactif, sans couleur en dur.
- `components/shell/__tests__/sidebar.test.tsx` : +1 test « la racine est
  reconnue même avec une barre finale » — écrit rouge avant le correctif.

### Défauts trouvés et corrigés pendant la passe

1. `/admin/` (barre finale) n'allumait aucune entrée active — `NavLink end`
   ne normalise pas la barre finale : `estRouteActive` normalisée dans la
   sidebar, test de non-régression ajouté.
2. Panneaux débordaient de la grille à 390 px — `min-w-0` sur `Panneau`.
3. Structure `dl` invalide sous la grille de tuiles (axe `definition-list`/`dlitem`,
   10 nœuds) — balisage restructuré ; axe repassé à 0.

### Preuves exécutées (aucune inventée)

- Tests app admin : 1141/1153 verts (12 échecs = chantier 4B concurrent :
  archivage/usages médias, mock-plans, mock-portfolio, écran médias).
- Typecheck : 0 erreur sur mes fichiers ; 2 erreurs dans des fichiers 4B
  (`ebenisterie.test.ts`, `produits-ebenisterie-en-memoire.ts`).
- Build : `npx vite build` OK en 1,08 s (JS 736 ko, CSS 59 ko compressé
  11 ko) ; `npm run build` bloqué par le tsc 4B, pas par le design.
- axe-core (tags wcag2a/2aa/21a/21aa) : **0 violation** sur
  11 écrans × 2 thèmes, 7 surfaces interactives × 2 thèmes et tiroir mobile
  × 2 ; aucune erreur console sur toutes les passes.
- Thème : `.ambiance` en `display: none`, tuiles sans transform, sceau sans
  animation sous `prefers-reduced-motion` (styles calculés vérifiés).
- 200 % (720 × 500 CSS px) : aucun débordement horizontal.
- Lighthouse : **Skipped** (hors lot).
- Captures : `/tmp/opencode/revue/final-*.png`, `v31-*.png` (stockage
  volatil, à archiver sous `docs/` si besoin).

### Limites connues / suite

- L'avertissement de bundle > 500 ko est préexistant ; découpage par lot à
  traiter en Phase 6.
- Le fil d'Ariane reste volontairement vide sur les routes imbriquées à deux
  segments (`/sections/:id/categories`) : comportement documenté du shell.
- Les idées « wow » restées de côté par goût : curseur personnalisé, sons,
  faux télemètres, compteurs animés au montage (lisibilité des tests et
  honnêteté des données).
- Prochaine étape design possible (après stabilisation 4B) : archivage des
  captures sous `docs/`, puis lot 4B/4C si l'utilisateur le redirige.
