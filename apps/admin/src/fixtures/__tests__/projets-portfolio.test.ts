import { describe, expect, it } from "vitest";

import { CATEGORIES_DEMO } from "../categories";
import { CONTENUS_DEMO } from "../contenus";
import { MEDIAS_DEMO } from "../medias";
import { PROJETS_PORTFOLIO_DEMO } from "../projets-portfolio";
import { SECTIONS_DEMO } from "../sections";

import { schemaProjetPortfolio } from "@/schemas/portfolio";

/**
 * Intégrité des fixtures du portfolio.
 *
 * Une fixture qui pointe une section absente, une catégorie d'une autre section
 * ou une image archivée ne casse pas au chargement : elle casse à l'écran, au
 * moment où l'opérateur clique. Ces tests vérifient les références avant que
 * l'écran ne les consomme, et que les compteurs d'usages ne mentent pas sur les
 * images réellement référencées.
 */

const projets = PROJETS_PORTFOLIO_DEMO;
const mediasParId = new Map(MEDIAS_DEMO.map((media) => [media.id, media]));
const contenusParId = new Map(CONTENUS_DEMO.map((contenu) => [contenu.id, contenu]));
const sectionsParId = new Set<string>(SECTIONS_DEMO.map((section) => section.id));
const categoriesParId = new Map<string, { sectionId: string }>(
  CATEGORIES_DEMO.map((categorie) => [categorie.id, { sectionId: categorie.sectionId }])
);

function incrementer(compteur: Map<string, number>, id: string): void {
  compteur.set(id, (compteur.get(id) ?? 0) + 1);
}

describe("fixtures du portfolio", () => {
  it("respecte le schéma du DTO, dates et statuts compris", () => {
    for (const projet of projets) {
      expect(() => schemaProjetPortfolio.parse(projet), projet.titre).not.toThrow();
    }
  });

  it("garde des identifiants et des slugs uniques", () => {
    expect(new Set(projets.map((projet) => projet.id)).size).toBe(projets.length);
    expect(new Set(projets.map((projet) => projet.slug)).size).toBe(projets.length);
  });

  it("couvre les trois états éditoriaux", () => {
    const parStatut = projets.reduce<Record<string, number>>((compteur, projet) => {
      compteur[projet.statut] = (compteur[projet.statut] ?? 0) + 1;
      return compteur;
    }, {});

    expect(parStatut).toEqual({ PUBLIE: 4, BROUILLON: 2, ARCHIVE: 2 });
  });

  it("rattache chaque projet à une section réelle et à une catégorie de cette section", () => {
    for (const projet of projets) {
      expect(sectionsParId.has(projet.sectionId), `section de ${projet.titre}`).toBe(true);

      if (projet.categorieId !== null) {
        const categorie = categoriesParId.get(projet.categorieId);
        expect(categorie, `catégorie de ${projet.titre}`).toBeDefined();
        expect(categorie?.sectionId, `section de la catégorie de ${projet.titre}`).toBe(
          projet.sectionId
        );
      }
    }
  });

  it("n'utilise que des images prêtes, non archivées, sans doublon ni couverture dans la galerie", () => {
    for (const projet of projets) {
      const references = [
        ...(projet.couvertureMediaId === null ? [] : [projet.couvertureMediaId]),
        ...projet.galerie,
      ];

      expect(new Set(references).size, `doublon d'image dans ${projet.titre}`).toBe(
        references.length
      );

      if (projet.couvertureMediaId !== null) {
        expect(
          projet.galerie.includes(projet.couvertureMediaId),
          `couverture dans la galerie de ${projet.titre}`
        ).toBe(false);
      }

      for (const id of references) {
        const media = mediasParId.get(id);
        expect(media, `média ${id} absent de ${projet.titre}`).toBeDefined();
        expect(media?.mimeType.startsWith("image/"), `image attendue pour ${projet.titre}`).toBe(
          true
        );
        expect(media?.statut, `média prêt pour ${projet.titre}`).toBe("READY");
        expect(media?.supprimeLe, `média non archivé pour ${projet.titre}`).toBeNull();
      }
    }
  });

  it("n'associe que des contenus réels et non archivés", () => {
    for (const projet of projets) {
      for (const id of projet.contenusAssocies) {
        const contenu = contenusParId.get(id);
        expect(contenu, `contenu ${id} absent de ${projet.titre}`).toBeDefined();
        expect(contenu?.statut, `contenu non archivé de ${projet.titre}`).not.toBe("ARCHIVE");
      }
    }
  });

  it("compte au moins une fois chaque référence dans les usages médias", () => {
    const references = new Map<string, number>();

    for (const contenu of CONTENUS_DEMO) {
      if (contenu.couvertureMediaId !== null) {
        incrementer(references, contenu.couvertureMediaId);
      }
    }

    for (const projet of projets) {
      if (projet.couvertureMediaId !== null) {
        incrementer(references, projet.couvertureMediaId);
      }
      for (const id of projet.galerie) {
        incrementer(references, id);
      }
    }

    for (const [id, nombre] of references) {
      const media = mediasParId.get(id);
      expect(media, `média ${id} référencé mais absent`).toBeDefined();
      expect(media?.nbUtilisations, `usages de ${media?.nomFichier}`).toBeGreaterThanOrEqual(nombre);
    }
  });

  it("laisse l'image macro iroko libre pour les nouvelles compositions", () => {
    const media = mediasParId.get("c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0a");
    expect(media?.nbUtilisations).toBe(0);
  });
});
