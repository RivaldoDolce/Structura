# Plan — Application de la charte graphique v1.0 au site vitrine

Date : 2026-12-03. Branche : `feat/backoffice`. Périmètre : `src/` (vitrine Next.js) et
`public/` (assets de marque). Le back-office `apps/admin` est déjà à la charte (commits
« Adopter le système visuel atelier » et « Unifier la charte atelier du back-office ») : il
n'est pas touché ici, mais **sa palette est reprise à l'identique** pour que les deux
applications partagent une seule marque.

## 0. Inventaire préalable (fait)

Le kit fourni (`Structura-Kit-logo.zip`, 39 fichiers) compare à l'identique au dossier
`.charte-tmp/Structura-Kit-logo` : `diff -r` ne remonte **aucun fichier manquant ni divergent**.
Les trois éléments hors kit ajoutés dans `.charte-tmp` (`charte.txt`, `cherche.mjs`,
`palette.mjs`, `controle.mjs`) sont des extractions/brouillons d'atelier, pas des livrables.

Points vérifiés dans le PDF (10 pages) :

| Exigence                                            | État de départ                                                            | Décision                                                                    |
| --------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Palette 60/30/10, latérite comme seul accent        | cyan `#22d3ee`, bleu `#3b82f6`, ambre `#f59e0f`, ivoire `#f1ece2`         | tokens ramenés à bleu nuit / blanc / béton / latérite                       |
| Trois polices (Space Grotesk, Inter, IBM Plex Mono) | Space Grotesk, Inter, **JetBrains Mono**, **Fraunces** (serif éditoriale) | JetBrains Mono → IBM Plex Mono ; Fraunces retirée                           |
| Hiérarchie 48/52 · 32/38 · 16/25 · 12 caps          | display fluide jusqu'à 96 px, corps 16/27                                 | échelle bornée à 48 px, interlignes 1,08 / 1,19 / 1,56                      |
| Angles vifs, 4 px max, filets 1 px plutôt qu'ombres | rayons 10–20 px + pilules, `shadow-card`, `shadow-glow`                   | rampe de rayons née à 4 px, ombres réservées aux couches posées             |
| Logo officiel (kit vectoriel)                       | monogramme cyan détouré (`monogramme-sceau.png`)                          | blocs du kit dans `public/brand`, `VerrouMarque`                            |
| Favicon = signature-icône                           | favicon hérité du monogramme                                              | `public/brand/.../structura-signature-icone.svg` + PNG 192/512/180 + `.ico` |
| Images réelles                                      | photos de chantier déjà en place                                          | rien à générer, suite du lot V3                                             |
| « strutura.netlify.app »                            | aucune occurrence dans le code ; `SITE_URL` = `structura-cm.com`          | à arbitrer avec le client (domaine réservé)                                 |

## 1. Lot A — Assets de marque ✅ livré

`scripts/generer-marque.mjs` (nouveau, relançable, `npm run brand`) lit le kit dans
`.charte-tmp/Structura-Kit-logo` et écrit dans `public/` :

- `brand/logo/*.svg` : les 14 fichiers du kit, **plus** les versions transparentes des blocs
  sombre (le kit fourche un `rect` bleu nuit de fond, inutilisable sur un header translucide) ;
- `brand/icone/*.png` : 192, 512, apple-touch 180, favicon 32/48 ;
- `favicon.ico` conteneur 16/32/48 (PNG packagés, sans dépendance externe) ;
- `og/default-og.png` 1200×630 composé depuis le bloc complet (aucun texte raster : le kit est
  100 % vectorisé).

Les actifs de l'ancienne marque (monogramme cyan, planches de variantes, sceau, tampons,
`logo-principal-horizontal`, anciennes icônes) sont retirés ; `scripts/convert-assets.mjs`
perd son étape « sceau » devenue morte.

## 2. Lot B — Tokens (`src/app/globals.css`, `src/frontend/lib/tokens.ts`) ✅ livré

- Rampe sombre issue du bleu nuit : `#0b1622 → #0e1a27 → #111c28 → #1a2634 → #22303f`,
  filets `#1f2d3b` (la variable `--line` de la charte) et `#2f4256`.
- Lumières claires : `paper` = blanc `#ffffff`, `paper-soft` = béton `#e9ecef`, encres
  `#0b1622 / #42505f / #5f6b76` (le gris texte fonctionnel de la charte).
- Accent unique, trois rôles mesurés (mêmes valeurs que le back-office) :
  matière `#b9561f` (+ survol `#a04a18`, encre blanche), signal sur sombre `#e3925f`
  (+ survol `#eea87e`, 7,42:1), signal sur clair `#a64d1c` (+ survol `#8a3f12`, 5,68:1).
- Couleurs du logo exposées (`#5e656c`, `#3e4a56`, `#e3925f`, `#7a3812`) pour les tracés SVG
  (grue, poutre, plan dessiné) ; sémantiques reprises du back-office (succès/attention/danger
  - matière danger).
- Suppression de `blueprint` (cyan), `steel*`, `safety*`, `cuivre/terre/sable/bois-nuit`,
  `shadow-card`, `shadow-glow`, `--font-editorial`, et du rayon pilule.
- Échelles : rayons 2 / 3 / 4 px ; typographie 48-52, 32-38, 16-25, 12 caps ;
  conteneur et grille conservés.

## 3. Lot C — Migra classes + polices ✅ livré

- `next/font` : Space Grotesk (400/600), Inter (400/500/600), IBM Plex Mono (400/500).
  Fraunces et JetBrains Mono sortent du layout (règle « trois polices »).
- Codemod des utilitaires morts → nouveaux rôles (`text-blueprint` → `text-signal`,
  `bg-steel`/`bg-safety` → `bg-accent`, `text-steel-encre` → `text-signal-encre`, etc.),
  puis relecture des 120 sites remplacés.
- Vocabulaire des lumières : `ivoire` → `papier`, `pale` → `beton`, `warm` → `atelier`.

## 4. Lot D — Primitives et signature ✅ livré

`Button` / `ButtonTech` (latérite pleine, encre blanche, aucun halo), `Card` (filet 1 px,
pas d'ombre), champs (4 px, focus latérite), `Badge` (cartouche 2 px d'arrondi fini),
`Dialog`/`Sheet` (seules couches avec ombre), `Kicker`, `TechDivider`, `BlueprintGrid`,
`LoaderCrane`, `PriceTag`, `StatCounter`, `StickyMobileCta`, `WhatsAppFab` (vert WhatsApp
conservé : couleur d'un tiers, pas un accent de marque).

## 5. Lot E — Verrou de marque et navigation ✅ livré

`src/frontend/components/brand/` :

- `VerrouMarque` : bloc compact fond sombre (header haut, `aria-label` porteur), nom seul
  (header compact / mobile), signature seule (très petit format), bloc complet (_footer_,
  planche de marque) — chacun avec sa variante claire pour les bandes papier ;
- tailles dérivées du kit : nom ≈ 30 px et activités ≈ 8 px (bloc compact), nom ≥ 20 px
  (nom seul), 32-40 px (signature) — aucun rendu sous les minimums de la page 2 ;
- `SiteHeader` : bandeau de marque + barre de navigation, deux seuils conservés ;
- `SiteFooter` : bloc logo complet, baseline « Penser juste. Bâtir solide. », ligne
  d'activités, mentions légales au pied (page 9) ;
- `MobileNav` : verrou signature + liens, CTA latérite.

## 6. Lot F — Pages et scènes ✅ livré

- Titres ramenés à l'échelle de la charte, accents latérite, chiffres clés en Space Grotesk
  - `tabular-nums`, cartouches mono 12 px capitales ;
- hero d'accueil : l'italique serif « confiance » devient un accent latérite (règle
  « latérite textuelle seulement à partir de 24 px sur bleu nuit ») ;
- respirations alignées sur la grille 8 px des bandes (8/16/24/32/48/64), quadruple
  alternance des lumières conservée ;
- `metadataBase`, `themeColor`, icônes, OG.

## 7. Lot G — Garde-fous (TDD) ✅ livré

- `src/frontend/app-tests/charte.test.ts` : aucun issu de l'ancienne marque (cyan, bleu,
  ambre, pilule, serif éditoriale, `shadow-glow`), hexadécimaux confinés au `@theme`
  et à la liste des couleurs de charte, verrou des chemins d'assets de marque, sizes
  minimales du verrou, correspondance tokens CSS ↔ `tokens.ts`.
- `scripts/contrastes-marque.mjs` : contrat AA des deux lumières (texte, signal, matière
  - encre blanche, filets), exécuté dans les tests ; remplace `contrastes-v2.mjs`.
- Mise à jour des gardes V3 existantes (`regles-v3.test.ts`) et des tests de composants
  touchés par le changement de rôle couleur.

## 8. Validation ✅ faite (2026-12-03)

`npx vitest run` : **379/379** en 78 fichiers · `tsc --noEmit` propre · `eslint .` 0 erreur
(12 avertissements, tous sur des scripts d'audit pré-existants) · `next build` 26/26 pages ·
revue visuelle en navigateur réel (mobile et bandeau compact vérifiés, verrou du pied de page
mesuré à 560 × 180 px, soit le ratio exact du kit).

## 8 bis. Arbitrages d'interprétation (à confirmer avec le client)

La charte est écrite pour un imprimeur ; trois de ses règles ne se transposent pas au mot près.

1. **« Sur bleu nuit, la latérite ne sert de texte qu'à 24 px et plus. »** Appliquée à la lettre
   pour la latérite sèche `#b9561f` : elle n'est **jamais** couleur de texte (vérifié par grep, 0
   occurrence de `text-accent`). Le petit texte d'accent (libellé mono 12 px, cotes, valeurs)
   prend `signal` `#e3925f`, la face claire de la signature — 7,42:1 sur bleu nuit, donc lisible
   là où `#b9561f` ne l'est pas (3,14:1). L'intention de la règle est tenue, pas sa lettre.
2. **« Un seul accent par page. »** Phrase lue page 9 dans la colonne « Documents » : _un seul
   élément latérite par page — le total TTC d'un devis, ou rien sur un courrier_. Sur une page
   web, l'appliquer au mot près supprimerait les appels à l'action secondaires et les états de
   survol, donc la conversion. Retenu : **un seul accent dominant par écran** (l'appel à l'action
   principal), les autres emplois restant de surface petite (filet, libellé, progress bar). La
   vitrine ne pose jamais de grand aplat latérite hors bouton.
3. **« Jamais de grand aplat latérite. »** Les surfaces pleines restent bornées au contrôle
   (`h-12`, bouton) : aucun fond de section, de carte ou de bandeau latérite.

## 8 ter. Ce qui reste à retirer du dépôt (suppression non autorisée ici)

- `scripts/contrastes-v2.mjs` : remplacé par `scripts/contrastes-marque.mjs` (table et formule
  lues dans `globals.css` au lieu d'hexadécimaux recopiés).
- `.charte-tmp/` : dossier de travail de la session d'analyse (extractions et brouillons `mjs`),
  désormais redondant avec `docs/charte-graphique/`.
- `public/branding/` : actifs de l'ancienne marque (monogramme cyan, planches de variantes, sceau,
  tampons). Plus aucun composant n'y fait référence — garde dans `charte.test.ts`.

## 9. À remonter au client

1. **Domaine** : la charte demande `structura.cm` ou `structura.com`. Le code produit
   `structura-cm.com` (variable `NEXT_PUBLIC_APP_URL`). Choisir et réserver.
2. **Coordonnées impressibles** : la carte de visite et la page 9 demandent téléphone,
   e-mail, raison sociale, forme juridique, RCCM, NIU, adresse/BP — à confirmer pour
   l'en-tête, le pied de page et les futurs documents PDF.
3. **Photos réelles** (consigne 05) : livrer les clichés de chantiers et d'atelier ; les
   visuels générés restent en attendant.
4. **Documents** : la charte couvre papier à en-tête et devis (page 9). Génération PDF côté
   back-office à aligner dans un second temps (aucun générateur PDF publié sur la vitrine).
