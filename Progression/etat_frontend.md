# État Frontend — STRUCTURA

Date : 2026-12-03. Branche : `feat/backoffice`.
Charte graphique v1.0 (novembre 2026) appliquée à toute la vitrine — palette 60/30/10,
trois polices, angles vifs, filets plutôt qu'ombres, verrou de marque du kit à ses tailles
minimales. Refonte V3 lots 0 à 3 toujours acquis (garde-fous TDD, hero « un seul porteur du
plan », coutures, quatre scènes ingénierie). 379 tests verts.
Cahier des charges actif : `docs/Guide/refonte_structura_v3.md` + `docs/charte-graphique/`
(PDF de la charte, kit vectoriel, extraction texte) et `Progression/plan_charte_graphique.md`.

## Architecture

Séparation stricte du skill 01 : `src/frontend/components/{ui,signature,sections,layout,providers}`,
`src/frontend/{lib,hooks}`, `src/frontend/data/` pour les contenus éditoriaux et les fonds. `ui/` porte les 16 primitives, `signature/` les 19 composants de
marque, `sections/` compose les pages et les scènes métier. La projection publique vit dans
`src/lib/data/` : DTO, contrat de source, adaptateur démo et magasin asynchrone.

## État réel

- **Tokens & Lumières** : `globals.css` est la source unique, à la charte : bleu nuit
  `#0b1622` (60 %), blanc et béton `#e9ecef` (30 %), latérite `#b9561f` (10 %, seul accent).
  Rampe sombre `#0b1622 → #0e1a27 → #111c28 → #1a2634 → #22303f`, filets `#1f2d3b` et
  `#2f4256`, lumières claires `paper` / `paper-soft` et encres `#0b1622 / #42505f / #5f6b76`.
  L'accent a trois rôles mesurés : `accent` (matière, texte blanc), `signal` (texte sur
  sombre), `signal-encre` (texte sur clair). `tokens.ts` n'expose que des `var(--*)` et les
  listes consommées par `cn.ts`, en miroir exact du `@theme` (gardé dans les deux sens).
  `lib/lumieres.ts` formalise les 4 lumières (`sombre`, `papier`, `beton`, `atelier`) et leurs tons.
  Contrats AA : 36 couples vérifiés par `scripts/contrastes-marque.mjs` (`npm run contrastes`),
  seul endroit où la formule et la table existent — le test les importe au lieu de les redire.
- **Fusion de classes** : `tailwind-merge` 3 + `cn.ts` déclaré avec toutes les échelles étendues du thème.
- **Typographie** : trois voix, pas une de plus — Space Grotesk (titres et structure), Inter
  (lecture et corps), IBM Plex Mono (cotes et données). Fraunces et JetBrains Mono sont sorties
  du layout : `--font-editorial` et `font-editorial` n'existent plus, et un test le vérifie.
  Échelle bornée à 48 px sur tout titre, corps 16/25 (1,5625), libellé technique 12 px capitales.
- **Mouvement & Transitions** : cascade GSAP + `motion/react` unifiée (`animations.ts`).
  Survols unifiés : `-translate-y-2` + changement de filet (`hover:border-*`) + `scale(1.03/1.04)`
  en `duration-reveal ease-out-expo`. La profondeur ne vient plus d'une ombre : `shadow-card` et
  `shadow-glow` n'existent plus, `--shadow-couche` est réservé aux couches posées au-dessus du
  contenu (dialogues, feuilles, menus). Les rayons sont bornés à 4 px (2 / 3 / 4), la pilule a
  disparu, et un test refuse tout `rounded-[…px]` hors échelle.
  V3 : plus aucun `transition-all` ni durée littérale dans les sources de production — toute durée
  sort de l'échelle `--transition-duration-*` (`micro` 150 ms → `cinematic` 700 ms), vérifié par
  `app-tests/regles-v3.test.ts`.
  Transition de route subtile via `src/app/template.tsx` (voile + translation légère, sans casser le focus).
  Garde systématique : coupure sous 768 px et respect strict de `prefers-reduced-motion` (`useScenarioActif`, `MotionProvider`).
- **Signature & Primitives** : 19 composants signature, 16 primitives UI et le `VerrouMarque`
  (components/brand/) fonctionnels et testés en TDD.
  `ButtonTech` gère les coins en L et variantes (`conversion`, `ghost`, `encre`) : la variante
  `primary` bleue a été supprimée, la charte n'a qu'un seul accent.
  `JalonTimeline` sur fiches portfolio avec rail tracé au scroll.
  `BeforeAfter` avec auto-démo 30 → 65 → **50** (repos au centre : 45 % se lisait
  comme une valeur « correcte »), `aria-valuetext` annonçant la part visible de
  chaque état, et contrôle clavier complet.
- **Layout & Navigation** : `SiteHeader` (verrou du kit — bloc compact à 128 px dans le bandeau
  de 176 px, nom seul à 50 px une fois compacté à 72 px — double seuil de défilement — floutage à
  24 px, compactage à 96 px — `data-compact`, cartouche de contact mono, soulignement actif unique
  `.st-lien`, `aria-current` sur la page courante, transitions ciblées conditionnées
  par `prefers-reduced-motion`). Conteneur borné et rempli (`w-full max-w-[112rem]`) sur grille `auto 1fr auto` :
  verrou de marque à l'extrême gauche, navigation centrée, appel à l'action à
  l'extrême droite du contenu, hamburger `justify-self-end` en dessous de `md`.
  `MobileNav` (dialogue modal accessible A11y),
  `SiteFooter` (4 colonnes de navigation + mentions), `WhatsAppFab` (sécurisé, numéro assaini).
- **Sécurité & Données** : `sanitize.ts` assainit tous les liens externes. Les contenus éditoriaux restent dans `data/`, vérifiés par `coherence.test.ts`. La projection publique filtre `publie`, trie, recopie et normalise les références reçues de l'URL dans `magasin-public.ts` ; le contrat `SourcePublique` est déjà asynchrone pour l'adaptateur HTTP de la Phase 6.
- **Pages & Scènes** :
  - Accueil en 10 actes narratifs alternant les lumières (hero sombre → stats béton →
    ingénierie papier → ébénisterie atelier → plans béton → immobilier sombre → portfolio
    papier → journal sombre → méthode béton → conversion atelier).
  - Hero d'accueil V3 : photographie réelle de chantier R+2 à Yaoundé (`PHOTO_HERO_ACCUEIL`, luminance
    mesurée ~0,13 au tiers gauche) sous voile dégressif `.st-voile-photo`, H1 sur l'échelle `--text-hero`
    (max 48 px, plafond de la charte) en trois lignes masquées avec « confiance » en dernier temps,
    et « confiance » écrit en `text-signal` (face claire de la latérite sur bleu nuit) plutôt
    qu'en italique serif : la règle ne permet l'accent écrit qu'à partir de 24 px, et le hero y
    tient. `PlanDessin` seul porteur
    du plan (la maille de plan et le parallax multi-couches ont quitté le hero : un seul mouvement
    scroll-driven, le tracé `data-motion="trace-scrub"`).
  - Pages métier : `/ingenierie` (quatre scènes différenciées Lot 3 : étude 40/60 papier,
    note de calcul béton en chevauchement, ferraillage planche pleine largeur, suivi
    atelier sur photo), `/ebenisterie`, `/plans` + `[reference]`, `/immobilier`, `/portfolio` + `[slug]`.
  - Tunnel `/devis` en 3 étapes avec réassurance, `/contact`, pages légales.
  - **Coutures (Lot 2)** : `.st-lisiere` ne fond plus vers le noir entre deux bandes
    claires — la jonction clair/clair est un filet d'un pixel en `line-encre`, le
    dégradé n'étant réservé qu'à l'entrée et à la sortie d'une zone sombre.
  - **Aucune photographie recyclée sur l'accueil** : le hero, l'acte 03, le fondu
    de l'acte 08, les jalons du journal, le portfolio et le catalogue de plans
    présentent chacun un cliché distinct (garde dans `accueil.integration.test.tsx`).
  - **Catalogue de plans** : chaque modèle est présenté par son tracé
    `IllustrationPlan` (villa / duplex en cascade / immeuble R+4), jamais par la photo
    d'un bâti déjà vendu. `typeBatiment` resserré de `string` à `TypeBatiment` à la source.
- **Vérifications vertes** :
  - **379/379 tests Vitest** en 78 fichiers (magasin asynchrone, source démo, unitaires,
    composants signature dont CtaMagnetique & DevisWizard, sections, intégration, layout
    MobileNav cascade/miroir, pages métier, sitemap, règles V3, charte v1.0 en 17 tests).
  - `tsc --noEmit` propre (zéro erreur TypeScript).
  - **ESLint 0 erreur** (12 avertissements, tous portés par les scripts d'audit pré-existants).
  - `next build` réussi avec 26/26 pages générées.
  - Scripts d'audit : `contrastes-marque.mjs` vert (36 couples), `generer-marque.mjs` relançable.

## Référence stratégique : Cahier de refonte V3 (`docs/Guide/refonte_structura_v3.md`)

Le projet entre dans la mise en œuvre de la V3 structurée en 7 lots (Lots 0 à 6) :

- **Lot 0** : Garde-fous TDD (non-régression composition, surfaces, kickers, CTA, tabulaires).
- **Lot 1** : Visage du site (Header institutionnel avec monogramme + underline + transitions ciblées ; Hero avec un seul porteur de plan, H1 équilibré sans veuve, lisibilité photo).
- **Lot 2** : Coutures entre actes (`st-lisiere` contextuelle au voisin, séparation clair→clair nette).
- **Lot 3** : Compositions asymétriques & scènes métier (refonte de `/ingenierie` en 4 actes différenciés, colonnes secondaires utiles).
- **Lot 4** : Motion narrative ciblée (title reveal, devis sans flash, spring/mask mobile).
- **Lot 5** : Matière, finition & footer (grain local, light warm, placeholders image, footer institutionnel).
- **Lot 6** : Progressive enhancement (View Transitions facultatives).

  Le tunnel `/devis` reste public : le réserver aux connectés tuerait la conversion.

- **Pages** : accueil, `/plans` + `/plans/[reference]` (lus depuis le magasin
  public `@/lib/data/magasin-public`), `/portfolio` + `/portfolio/[slug]` (lus
  depuis le magasin public), `/ingenierie`, `/ebenisterie`, `/immobilier`,
  `/a-propos`, `/contact`, `/devis`, légal (mentions, CGV, confidentialité),
  `not-found.tsx`, `error.tsx`. Accueil, plans, portfolio, immobilier et sitemap
  passent déjà par `await magasinPublic...()` ; le pied de page consomme les
  sections publiées. `/ebenisterie` reste éditoriale faute de catalogue produits
  public, sans dépendre des anciens tableaux de plans ou de portfolio.
- **Hero GSAP + SEO (chantier E)** : `PlanDessin` (isométrie SVG statique sans JS, ~30 tracés
  `data-trace`) rejoué au scroll par `HeroScenario` (`import()` GSAP + ScrollTrigger, scrub,
  parallax 3 couches 0.94/1.0/1.06, coupé sous 768 px et en mouvement réduit). SEO :
  `sitemap.ts` (vitrine + plans + portfolio), `robots.ts` (prive `/compte`, `/gestion`,
  `/admin`, `/api`), JSON-LD `Organization` + `WebSite` dans le layout racine, `metadataBase`
  - canoniques (accueil, fiche plan) + OG fiche plan. Constantes dans
    `src/shared/constants/site.ts`.
- **Vérifications vertes** : 185/185 tests Vitest, `tsc --noEmit` propre, **ESLint 0 problème**
  (plus aucun `<img>` hors mocks de test). Dev réel OK : optimiseur d'images vérifié
  (449 Ko → 21 Ko AVIF), toutes les pages en 200. Correctifs détaillés dans
  `evolution_frontend.md`. `next build` reste à valider en CI.
- **Refonte frontend (Phases 0–2 livrées, voir `plan_refonte.md` + `evolution_frontend.md`)** : périmètre strict respecté (données, routes et API intacts). Après la Phase 0
  (tokens v2, recettes de profondeur, fonds AVIF branchés, FAB AA), la Phase 1 a
  livré les compositions C2–C8 testées en TDD, l'accueil en 7 actes avec règle
  d'alternance verrouillée, les 4 pages métier recomposées, l'auto-démo de
  `BeforeAfter` et le verrou de références d'assets ; la Phase 2 a livré la
  signature `JalonTimeline` (rail tracé au scroll, 6 états à symbole, dates,
  photos, documents, dépenses, actions), visible sur les fiches portfolio.
  Phase 2 terminée ensuite : garde `use-scenario-actif` partagée, crossfade
  plan→photo en acte 5, skeletons blueprint + `loading.tsx` des routes
  dynamiques. Phase 3 soldée le 2026-09-22 : fiche plan « dossier projet »,
  AA mesuré (ink-mute informatif replié sur ink-soft), `next build` vert
  (28 pages, First Load < 200 Ko), LCP lab 176/228 ms, revue visuelle avec
  un défaut corrigé (annotation hero).
  **239/239 tests**, `tsc` propre, **ESLint 0 erreur** (3 warnings pré-existants
  sur le script d'audit). Reste : mesure terrain (mobile réel, clavier
  physique, 4G) puis merge vers `develop`.

## Références design

- Accueil mobile : `docs/ui-maquettes/mobile/02-01_accueil-page-scrollee.png` (kicker à crochets,
  trois portes numérotées, barre CTA fixe sous le FAB WhatsApp).
- Fiche plan : `docs/mockups/06-03_iphone15-fiche-plan-blueprint.png` et
  `docs/ui-maquettes/mobile/02-04_fiche-plan-achat-sticky.png` (filigrane diagonal, tableau mono,
  prix double FCFA/EUR, barre d'achat).
- Journal chantier : `docs/ui-maquettes/mobile/02-15_journal-chantier-diaspora.png`.
- Tunnel devis : `docs/ui-maquettes/mobile/02-05_tunnel-devis-4-ecrans.png`.
- Détail : `Progression/plan_sprint4.md`, `Progression/evolution_frontend.md`.

---

## 2026-12-16 — Tunnel de devis à 4 étapes (pièces jointes + frais)

- `devis-wizard.tsx` : nouvelle étape **« Pièces jointes »** entre « Besoin » et
  « Coordonnées » (dépôt multiple, retrait local, progression dynamique
  `TOTAL_ETAPES`, aria-label sur l'input fichier) et encart transparent
  **« Frais de dossier 25 000 FCFA »**, explicitement non bloquants.
- `api-devis.ts` : `deposerPiece` (corps binaire vers `/api/devis/fichiers`,
  contrôles d'ergonomie côté client — le serveur reste l'autorité), validation
  stricte de la réponse serveur (UUID, bornes) ; la demande transmise embarque
  `details.pieces` (ids serveur) et `details.fraisDemande: 25_000`.
- `site-header.tsx` : conteneur `max-w-content` — le verrou de marque et le CTA
  devis s'alignent désormais sur le hero (test de géométrie ajouté).
- Espace client réel : `/compte/chantier` (liste) et `/compte/chantier/[id]`
  (détail avec prochaine échéance de paiement mise en évidence), RSC avec
  session vérifiée ; `/compte` redirige vers la liste.
- **98 tests** sur signature/wizard (dont dépôt de pièces et frais transmis),
  608 au total racine ; `tsc` et `eslint` sans erreur.
- Restes : validations `next build` et parcours mobile réel (consigne de
  restriction mémoire sur cette session).
