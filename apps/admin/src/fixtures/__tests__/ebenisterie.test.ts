import { describe, expect, it } from "vitest";

import { CONTENUS_DEMO } from "../contenus";
import { MEDIAS_DEMO } from "../medias";
import { PLANS_DEMO } from "../plans";
import { PRODUITS_EBENISTERIE_DEMO } from "../produits-ebenisterie";
import { PROJETS_PORTFOLIO_DEMO } from "../projets-portfolio";

import { schemaProduitEbenisterie } from "@/schemas/ebenisterie";

/**
 * Intégrité des fixtures de l'ébénisterie.
 *
 * Un produit publié sans couverture, une référence dupliquée ou un compteur
 * d'usages qui ne dit pas la somme réelle des références casseraient à
 * l'écran, au moment où l'opérateur ouvre la fiche. Ces tests vérifient tout
 * cela avant que l'interface ne les consomme.
 */

const produits = PRODUITS_EBENISTERIE_DEMO;
const mediasParId = new Map(MEDIAS_DEMO.map((media) => [media.id, media]));

function incrementer(compteur: Map<string, number>, id: string): void {
  compteur.set(id, (compteur.get(id) ?? 0) + 1);
}

describe("fixtures de l'ébénisterie", () => {
  it("respecte le schéma du DTO, dates et statuts compris", () => {
    for (const produit of produits) {
      expect(() => schemaProduitEbenisterie.parse(produit), produit.nom).not.toThrow();
    }
  });

  it("garde des identifiants et des références uniques", () => {
    expect(new Set(produits.map((produit) => produit.id)).size).toBe(produits.length);
    expect(new Set(produits.map((produit) => produit.reference)).size).toBe(produits.length);
  });

  it("couvre les trois états éditoriaux et les cinq essences", () => {
    const parStatut = produits.reduce<Record<string, number>>((compteur, produit) => {
      compteur[produit.statut] = (compteur[produit.statut] ?? 0) + 1;
      return compteur;
    }, {});
    const essences = new Set(produits.map((produit) => produit.essenceBois));

    expect(parStatut).toEqual({ PUBLIE: 3, BROUILLON: 2, ARCHIVE: 1 });
    expect(essences).toEqual(new Set(["padouk", "iroko", "bubinga", "ebene", "ayous"]));
  });

  it("n'utilise que des images prêtes pour la couverture et la galerie", () => {
    for (const produit of produits) {
      const references = [
        ...(produit.couvertureMediaId === null ? [] : [produit.couvertureMediaId]),
        ...produit.galerie,
      ];

      expect(new Set(references).size, `doublon d'image dans ${produit.nom}`).toBe(
        references.length
      );

      if (produit.couvertureMediaId !== null) {
        expect(
          produit.galerie.includes(produit.couvertureMediaId),
          `couverture dans la galerie de ${produit.nom}`
        ).toBe(false);
      }

      for (const id of references) {
        const media = mediasParId.get(id);
        expect(media, `média ${id} absent de ${produit.nom}`).toBeDefined();
        expect(media?.mimeType.startsWith("image/"), `image attendue pour ${produit.nom}`).toBe(
          true
        );
        expect(media?.statut, `média prêt pour ${produit.nom}`).toBe("READY");
        expect(media?.supprimeLe, `média non archivé pour ${produit.nom}`).toBeNull();
      }
    }
  });

  it("donne une couverture et un prix à chaque produit publié", () => {
    for (const produit of produits.filter((candidat) => candidat.statut === "PUBLIE")) {
      expect(produit.couvertureMediaId, `couverture publiée de ${produit.nom}`).not.toBeNull();
      expect(produit.prixFcfa, `prix publié de ${produit.nom}`).toBeGreaterThanOrEqual(0);
    }
  });

  it("compte exactement chaque référence dans les usages médias", () => {
    const references = new Map<string, number>();

    for (const contenu of CONTENUS_DEMO) {
      if (contenu.couvertureMediaId !== null) {
        incrementer(references, contenu.couvertureMediaId);
      }
    }

    for (const projet of PROJETS_PORTFOLIO_DEMO) {
      if (projet.couvertureMediaId !== null) {
        incrementer(references, projet.couvertureMediaId);
      }
      for (const id of projet.galerie) {
        incrementer(references, id);
      }
    }

    for (const plan of PLANS_DEMO) {
      if (plan.couvertureMediaId !== null) {
        incrementer(references, plan.couvertureMediaId);
      }
      if (plan.fichierMediaId !== null) {
        incrementer(references, plan.fichierMediaId);
      }
      for (const id of plan.galerie) {
        incrementer(references, id);
      }
    }

    for (const produit of produits) {
      if (produit.couvertureMediaId !== null) {
        incrementer(references, produit.couvertureMediaId);
      }
      for (const id of produit.galerie) {
        incrementer(references, id);
      }
    }

    for (const media of MEDIAS_DEMO) {
      expect(media.nbUtilisations, `usages de ${media.nomFichier}`).toBe(
        references.get(media.id) ?? 0
      );
    }
  });
});
