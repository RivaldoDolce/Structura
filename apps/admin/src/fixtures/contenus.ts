import type { Contenu } from "@/schemas/contenu";

/**
 * Contenus de démonstration.
 *
 * Douze lignes qui respectent exactement les compteurs annoncés par les
 * fixtures de sections et de catégories : 6 en ingénierie, 4 en ébénisterie,
 * 2 en immobilier ; 3 / 2 / 1 / 0 pour les catégories d'ingénierie, 4 / 0 pour
 * celles d'ébénisterie. Les statuts sont eux aussi cohérents avec le tableau
 * de bord : 5 brouillons, 5 publiés, 2 archivés.
 *
 * Les textes reprennent les sujets du site public sans inventer ni chiffre ni
 * témoignage : le témoignage est précisément un brouillon sans citation, dans
 * l'état où l'opérateur le laisse avant d'avoir recueilli la parole du client.
 * Les couvertures désignent des images de la médiathèque, et les compteurs
 * d'usages de ces images incluent ces références.
 *
 * Ces lignes ne sont lues que par `MockAdminRepository` : en Phase 6, elles
 * disparaissent au profit de la table `ContentEntry`.
 */
export const CONTENUS_DEMO: readonly Contenu[] = [
  {
    id: "0c1e2d3a-0001-4b5c-8d9e-000000000001",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
    categorieId: "a1b2c3d4-1111-4aaa-8aaa-111111111111",
    type: "PRESENTATION",
    slug: "notre-methode",
    titre: "Ingénierie & construction : notre méthode",
    extrait: "De l'étude préliminaire à la réception, chaque étape est instruite et tracée.",
    contenu:
      "Un chantier ne commence pas au premier coup de pelle : il commence par une étude. " +
      "Nous lisons le terrain, les plans et les contraintes d'usage avant de proposer une structure.\n\n" +
      "Chaque étape laisse une trace écrite : note de calcul, plan d'exécution, compte rendu de " +
      "visite. Ce n'est pas de la paperasse : c'est ce qui permet à l'ouvrage de rester " +
      "compréhensible des années après sa livraison.\n\n" +
      "Le suivi de chantier ne remplace pas l'étude, il la vérifie. Une différence entre le plan " +
      "et le terrain se traite avant le coulage, jamais après.",
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c06",
    statut: "PUBLIE",
    publieLe: "2026-09-15T09:00:00.000Z",
    seoTitre: "Notre méthode de construction",
    seoDescription:
      "Étude, structure, ferraillage et suivi : la méthode Structura, étape par étape.",
    creeLe: "2026-08-20T08:30:00.000Z",
    misAJourLe: "2026-10-18T10:20:00.000Z",
    supprimeLe: null,
  },
  {
    id: "0c1e2d3a-0002-4b5c-8d9e-000000000002",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
    categorieId: "a1b2c3d4-1111-4aaa-8aaa-111111111111",
    type: "SERVICE",
    slug: "etude-de-structure",
    titre: "Étude de structure et notes de calcul",
    extrait:
      "Dimensionner avant de construire : descente de charges, ferraillage, plans d'exécution.",
    contenu:
      "L'étude de structure traduit un projet en ouvrages dimensionnés : fondations, poteaux, " +
      "poutres, dalles. Elle commence par la descente de charges et se termine par des plans " +
      "que le chantier peut exécuter sans interprétation.\n\n" +
      "La note de calcul explique les hypothèses. Elle est remise avec les plans, parce qu'un " +
      "résultat sans hypothèses ne se vérifie pas.\n\n" +
      "L'étude couvre aussi les points singuliers : trémies, porte-à-faux, joints de dilatation. " +
      "Ce sont eux qui décident de la tenue de l'ensemble, pas la moyenne des travées.",
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c03",
    statut: "PUBLIE",
    publieLe: "2026-09-20T08:00:00.000Z",
    seoTitre: "Étude de structure et notes de calcul",
    seoDescription:
      "Descente de charges, ferraillage et plans d'exécution : l'étude de structure avant le chantier.",
    creeLe: "2026-08-22T09:10:00.000Z",
    misAJourLe: "2026-10-16T14:05:00.000Z",
    supprimeLe: null,
  },
  {
    id: "0c1e2d3a-0003-4b5c-8d9e-000000000003",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
    categorieId: "a1b2c3d4-1111-4aaa-8aaa-111111111111",
    type: "ARTICLE",
    slug: "plan-de-ferraillage",
    titre: "Pourquoi un plan de ferraillage précède le coulage",
    extrait: "Un ferraillage se lit sur un plan, pas sur le chantier.",
    contenu:
      "Le ferraillage est la partie invisible de l'ouvrage. Une fois le béton coulé, plus rien " +
      "ne se corrige sans démolition.\n\n" +
      "Le plan de ferraillage indique chaque barre : diamètre, longueur, espacement, recouvrement, " +
      "position dans la section. Il permet au compagnon de vérifier son ouvrage avant la visite " +
      "de contrôle, et au contrôleur de vérifier autre chose que sa mémoire.\n\n" +
      "Un plan tardif n'est pas un plan : c'est une constatation. Il doit être validé avant " +
      "la mise en place des armatures, pas pendant.",
    couvertureMediaId: null,
    statut: "PUBLIE",
    publieLe: "2026-10-02T09:30:00.000Z",
    seoTitre: "Le plan de ferraillage avant le coulage",
    seoDescription:
      "Pourquoi le ferraillage se prépare sur plan, avant le coulage du béton.",
    creeLe: "2026-09-12T10:00:00.000Z",
    misAJourLe: "2026-10-14T09:15:00.000Z",
    supprimeLe: null,
  },
  {
    id: "0c1e2d3a-0004-4b5c-8d9e-000000000004",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
    categorieId: "a1b2c3d4-2222-4aaa-8aaa-222222222222",
    type: "RICH_TEXT",
    slug: "beton-arme-explique",
    titre: "Le béton armé, expliqué simplement",
    extrait: "Ce que le béton seul ne peut pas porter, et pourquoi l'acier le reprend.",
    contenu:
      "Le béton résiste bien à la compression, mal à la traction. Une poutre en béton seul " +
      "fissure dès qu'elle travaille en flexion.\n\n" +
      "L'acier, lui, reprend la traction. Placé dans les zones tendues, il empêche la fissure " +
      "de s'ouvrir et rend la section capable de porter.\n\n" +
      "Le béton armé n'est donc pas un mélange : c'est un assemblage. Sa qualité dépend autant " +
      "de l'enrobage et de la mise en œuvre que du dosage.",
    couvertureMediaId: null,
    statut: "BROUILLON",
    publieLe: null,
    seoTitre: null,
    seoDescription: null,
    creeLe: "2026-09-18T11:20:00.000Z",
    misAJourLe: "2026-10-12T16:40:00.000Z",
    supprimeLe: null,
  },
  {
    id: "0c1e2d3a-0005-4b5c-8d9e-000000000005",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
    categorieId: "a1b2c3d4-2222-4aaa-8aaa-222222222222",
    type: "FAQ",
    slug: "fondations-questions-frequentes",
    titre: "Fondations : questions fréquentes",
    extrait: "Semelles, longrines, profondeur : les réponses aux questions posées en étude.",
    contenu:
      "Quelle profondeur pour une semelle ?\n" +
      "La profondeur dépend du sol et des charges. Elle se détermine par l'étude géotechnique, " +
      "pas par une valeur appliquée à tous les chantiers.\n\n" +
      "Semelle isolée ou longrine ?\n" +
      "La semelle isolée reprend un poteau ; la longrine relie plusieurs appuis et reprend les " +
      "efforts de chaînage. Le choix appartient à l'étude de structure.\n\n" +
      "Faut-il ferrailler les fondations ?\n" +
      "Oui. Même peu sollicitées, elles reprennent des efforts de traction et doivent être " +
      "armées conformément au plan.",
    couvertureMediaId: null,
    statut: "PUBLIE",
    publieLe: "2026-09-28T10:00:00.000Z",
    seoTitre: "Fondations : questions fréquentes",
    seoDescription: "Semelles, longrines, profondeur : les réponses aux questions de fondation.",
    creeLe: "2026-09-05T09:45:00.000Z",
    misAJourLe: "2026-10-08T11:30:00.000Z",
    supprimeLe: null,
  },
  {
    id: "0c1e2d3a-0006-4b5c-8d9e-000000000006",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
    categorieId: "a1b2c3d4-3333-4aaa-8aaa-333333333333",
    type: "GALERIE",
    slug: "chantier-semelles-longrines",
    titre: "Chantier : semelles et longrines",
    extrait: "Les premiers ouvrages enterrés, avant remblaiement.",
    contenu:
      "Les fouilles sont ouvertes, les fonds réglés, les semelles coulées. La galerie suit " +
      "l'ordre du chantier : implantation, ferraillage, coulage, décoffrage.\n\n" +
      "Les longrines relient les appuis avant le remblaiement. Une fois enterrées, elles ne se " +
      "voient plus : c'est précisément pourquoi leur exécution est photographiée.",
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c03",
    statut: "ARCHIVE",
    publieLe: null,
    seoTitre: null,
    seoDescription: null,
    creeLe: "2026-08-28T08:00:00.000Z",
    misAJourLe: "2026-10-05T15:10:00.000Z",
    supprimeLe: "2026-10-05T15:10:00.000Z",
  },
  {
    id: "0c1e2d3a-0007-4b5c-8d9e-000000000007",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02",
    categorieId: "b1b2c3d4-1111-4bbb-8bbb-111111111111",
    type: "SERVICE",
    slug: "tables-sur-mesure",
    titre: "Tables sur mesure en bois massif",
    extrait: "Une table par projet : dimensions, essence, assemblage et finition.",
    contenu:
      "Une table sur mesure part d'un usage : combien de convives, quelle pièce, quel passage " +
      "autour. Les dimensions se dessinent avant le choix de l'essence.\n\n" +
      "Le plateau est assemblé à plat joint ou à cadre, selon la largeur et le mouvement du bois. " +
      "Le piétement reprend les charges sans traverser le plateau quand le projet le permet.\n\n" +
      "La finition protège sans masquer : huile dure pour un usage quotidien, vernis pour les " +
      "surfaces très sollicitées.",
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01",
    statut: "PUBLIE",
    publieLe: "2026-09-18T09:00:00.000Z",
    seoTitre: "Tables sur mesure en bois massif",
    seoDescription:
      "Dimensions, essence, assemblage, finition : une table dessinée pour son usage.",
    creeLe: "2026-08-25T10:30:00.000Z",
    misAJourLe: "2026-10-17T08:45:00.000Z",
    supprimeLe: null,
  },
  {
    id: "0c1e2d3a-0008-4b5c-8d9e-000000000008",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02",
    categorieId: "b1b2c3d4-1111-4bbb-8bbb-111111111111",
    type: "GALERIE",
    slug: "atelier-du-bois-au-meuble",
    titre: "Atelier : du bois brut au meuble fini",
    extrait: "Débit, corroyage, assemblage, finition : les étapes d'un meuble.",
    contenu:
      "Le bois arrive en plot ou en débit. Il est d'abord choisi pour son sens de fil et sa " +
      "stabilité, puis débité, corroyé et calibré.\n\n" +
      "L'assemblage se prépare à sec : chaque ajustement se vérifie avant le collage. La " +
      "finition vient en dernier, quand le meuble ne bouge plus.\n\n" +
      "La galerie suit ces étapes dans l'ordre de l'atelier, pas dans l'ordre du catalogue.",
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0c",
    statut: "BROUILLON",
    publieLe: null,
    seoTitre: null,
    seoDescription: null,
    creeLe: "2026-09-10T14:00:00.000Z",
    misAJourLe: "2026-10-11T10:05:00.000Z",
    supprimeLe: null,
  },
  {
    id: "0c1e2d3a-0009-4b5c-8d9e-000000000009",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02",
    categorieId: "b1b2c3d4-1111-4bbb-8bbb-111111111111",
    type: "ARTICLE",
    slug: "choisir-son-essence",
    titre: "Choisir son essence : padouk, iroko, bubinga",
    extrait: "Couleur, grain, tenue : trois essences, trois usages.",
    contenu:
      "Le padouk est rouge sombre, dense et stable. Il convient aux plateaux et aux pièces " +
      "qui doivent rester visibles.\n\n" +
      "L'iroko est plus clair, fibre droite, naturellement résistant à l'humidité. Il se prête " +
      "aux usages extérieurs et aux piétements.\n\n" +
      "Le bubinga est lourd et veiné. Il se réserve aux pièces de caractère, où sa densité " +
      "devient un argument plutôt qu'une contrainte.",
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c02",
    statut: "BROUILLON",
    publieLe: null,
    seoTitre: null,
    seoDescription: null,
    creeLe: "2026-09-14T09:20:00.000Z",
    misAJourLe: "2026-10-09T15:30:00.000Z",
    supprimeLe: null,
  },
  {
    id: "0c1e2d3a-000a-4b5c-8d9e-00000000000a",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02",
    categorieId: "b1b2c3d4-1111-4bbb-8bbb-111111111111",
    type: "TEMOIGNAGE",
    slug: "temoignage-table-reunion",
    titre: "Témoignage client : une table de réunion",
    extrait: null,
    contenu: null,
    couvertureMediaId: null,
    statut: "BROUILLON",
    publieLe: null,
    seoTitre: null,
    seoDescription: null,
    creeLe: "2026-09-22T16:00:00.000Z",
    misAJourLe: "2026-10-06T09:00:00.000Z",
    supprimeLe: null,
  },
  {
    id: "0c1e2d3a-000b-4b5c-8d9e-00000000000b",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a03",
    categorieId: null,
    type: "PRESENTATION",
    slug: "construire-et-valoriser",
    titre: "Immobilier : construire et valoriser",
    extrait: "Villas, immeubles et terrains : une offre portée par le chantier et la structure.",
    contenu:
      "L'immobilier prolonge le métier de constructeur : un terrain se lit avec les mêmes " +
      "questions qu'une parcelle de chantier — accès, sol, réseaux, orientation.\n\n" +
      "La valeur d'un bien ne se limite pas à sa surface. Elle dépend de la qualité de " +
      "l'ouvrage, de sa maintenance et de la cohérence de son implantation.\n\n" +
      "Cette page présente l'offre ; elle ne remplace ni une visite ni un diagnostic.",
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c07",
    statut: "BROUILLON",
    publieLe: null,
    seoTitre: null,
    seoDescription: null,
    creeLe: "2026-09-02T08:40:00.000Z",
    misAJourLe: "2026-10-04T11:15:00.000Z",
    supprimeLe: null,
  },
  {
    id: "0c1e2d3a-000c-4b5c-8d9e-00000000000c",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a03",
    categorieId: null,
    type: "ARTICLE",
    slug: "duplex-jumele-etude-de-cas",
    titre: "Duplex jumelé : étude de cas",
    extrait: "Deux logements identiques, une seule structure.",
    contenu:
      "Deux duplex jumelés partagent un mur mitoyen et une structure. Le projet a été conduit " +
      "comme un seul ouvrage, avec deux programmes identiques.\n\n" +
      "Le mur séparatif reprend les efforts des deux bâtiments. Les façades sont traitées " +
      "symétriquement, sans que les deux logements se regardent.\n\n" +
      "L'étude de cas détaille l'implantation et le gros œuvre, pas les choix d'aménagement " +
      "intérieur, qui appartiennent à chaque maître d'ouvrage.",
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c05",
    statut: "ARCHIVE",
    publieLe: null,
    seoTitre: null,
    seoDescription: null,
    creeLe: "2026-08-18T09:30:00.000Z",
    misAJourLe: "2026-09-30T10:00:00.000Z",
    supprimeLe: "2026-09-30T10:00:00.000Z",
  },
];
