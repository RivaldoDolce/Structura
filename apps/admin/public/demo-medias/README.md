# Photos de démonstration — médiathèque

Ces douze fichiers sont les **photos réelles du site public**, copiées ici pour
que la médiathèque du back-office se voie telle qu'elle sera : une grille de
rectangles gris ne dit rien de la densité, du cadrage ni du point focal.

Ce ne sont **pas** des actifs de production.

- Ils n'appartiennent pas à la base : le magasin en mémoire (`MockAdminRepository`)
  les sert tant que le service de stockage n'existe pas (Phase 6, §19).
- Un fichier importé depuis le tiroir **n'a pas d'URL publique** : la session ne
  stocke rien, et la carte le dit plutôt que d'afficher une vignette d'emprunt.
- Poids et dimensions ci-dessous sont ceux **des fichiers réellement servis**,
  relevés sur ces fichiers — jamais des valeurs de remplissage.

## Fichiers

| Fichier                       | Dimensions    | Poids   |
| ----------------------------- | ------------- | ------- |
| `atelier-faconnage-ebenisterie.webp` | 1024 × 768   | 63 Ko   |
| `bibliotheque-ebene.webp`           | 1344 × 768   | 66 Ko   |
| `cannage-rotin-detail.webp`         | 1365 × 768   | 109 Ko  |
| `console-iroko.webp`                | 864 × 1152   | 26 Ko   |
| `coulage-dalle-beton.webp`          | 1344 × 768   | 107 Ko  |
| `duplex-jumele-facade.webp`         | 780 × 300    | 38 Ko   |
| `lit-bubinga-chambre.webp`          | 1229 × 768   | 78 Ko   |
| `macro-iroko.webp`                  | 1024 × 1024  | 98 Ko   |
| `macro-padouk.webp`                 | 1024 × 1024  | 98 Ko   |
| `portrait-ingenieur-casque-plan.webp` | 813 × 810  | 84 Ko   |
| `table-reunion-salle-bois.webp`      | 1229 × 768   | 79 Ko   |
| `villa-patio-padouk-facade.webp`    | 739 × 415    | 44 Ko   |

Ensemble : 12 fichiers, environ 890 Ko.

## Ce qu'elles doivent faire preuve

- **La densité** : portraits, panoramas et carrés dans la même grille, sans
  déformation ni bandeau vide.
- **Le cadrage** : `console-iroko`, `portrait-ingenieur-casque-plan`,
  `duplex-jumele-facade` et `villa-patio-padouk-facade` portent un point focal —
  c'est ce que l'étiquette « Point focal 50 % × 35 % » doit rendre lisible.
- **L'alternative** : chaque image a un texte alternatif réel dans
  `src/fixtures/medias.ts`. Ce ne sont pas des légendes générées : la grille
  n'affiche rien si une image est servie sans alternative.

## Remplacement

Ces fichiers disparaissent avec la bascule sur le service de stockage (Phase 6).
Aucune ligne de code ne les nomme en dehors de
`apps/admin/src/fixtures/medias.ts`, où le chemin est construit par
`/demo-medias/<nom de fichier>` : un actif de stockage réel n'aura qu'à porter son
`publicUrl`, et la grille n'aura rien à changer.