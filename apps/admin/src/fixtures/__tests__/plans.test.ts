import { describe, expect, it } from "vitest";

import { CONTENUS_DEMO } from "../contenus";
import { MEDIAS_DEMO } from "../medias";
import { PLANS_DEMO } from "../plans";
import { PRODUITS_EBENISTERIE_DEMO } from "../produits-ebenisterie";
import { PROJETS_PORTFOLIO_DEMO } from "../projets-portfolio";

import { schemaPlan } from "@/schemas/plan";

/**
 * Intégrité des fixtures du catalogue.
 *
 * Un plan pointe une couverture, une galerie et un fichier complet ; une
 * référence absente ou archivée ne casse pas au chargement, elle casse à
 * l'écran, au moment où l'opérateur ouvre la fiche. Ces tests vérifient les
 * références, les états éditoriaux et les compteurs d'usages avant que
 * l'interface ne les consomme.
 */

const plans = PLANS_DEMO;
const mediasParId = new Map(MEDIAS_DEMO.map((media) => [media.id, media]));

function incrementer(compteur: Map<string, number>, id: string): void {
  compteur.set(id, (compteur.get(id) ?? 0) + 1);
}

describe("fixtures des plans", () => {
  it("respecte le schéma du DTO, dates et statuts compris", () => {
    for (const plan of plans) {
      expect(() => schemaPlan.parse(plan), plan.titre).not.toThrow();
    }
  });

  it("garde des identifiants et des références uniques", () => {
    expect(new Set(plans.map((plan) => plan.id)).size).toBe(plans.length);
    expect(new Set(plans.map((plan) => plan.reference)).size).toBe(plans.length);
  });

  it("couvre les trois états éditoriaux et les quatre types de bâtiment", () => {
    const parStatut = plans.reduce<Record<string, number>>((compteur, plan) => {
      compteur[plan.statut] = (compteur[plan.statut] ?? 0) + 1;
      return compteur;
    }, {});
    const types = new Set(plans.map((plan) => plan.typeBatiment));

    expect(parStatut).toEqual({ PUBLIE: 4, BROUILLON: 2, ARCHIVE: 2 });
    expect(types).toEqual(new Set(["villa", "immeuble", "duplex", "terrain"]));
  });

  it("reprend les références réelles du site public", () => {
    const references = plans.map((plan) => plan.reference);

    expect(references).toEqual(
      expect.arrayContaining([
        "ST-VILLA-R1-PAD",
        "ST-R4-ODZA-20",
        "ST-DUPLEX-SIM",
        "ST-TERRAIN-NSIM",
      ])
    );
  });

  it("n'utilise que des images prêtes pour la couverture et la galerie", () => {
    for (const plan of plans) {
      const references = [
        ...(plan.couvertureMediaId === null ? [] : [plan.couvertureMediaId]),
        ...plan.galerie,
      ];

      expect(new Set(references).size, `doublon d'image dans ${plan.titre}`).toBe(
        references.length
      );

      if (plan.couvertureMediaId !== null) {
        expect(
          plan.galerie.includes(plan.couvertureMediaId),
          `couverture dans la galerie de ${plan.titre}`
        ).toBe(false);
      }

      for (const id of references) {
        const media = mediasParId.get(id);
        expect(media, `média ${id} absent de ${plan.titre}`).toBeDefined();
        expect(media?.mimeType.startsWith("image/"), `image attendue pour ${plan.titre}`).toBe(
          true
        );
        expect(media?.statut, `média prêt pour ${plan.titre}`).toBe("READY");
        expect(media?.supprimeLe, `média non archivé pour ${plan.titre}`).toBeNull();
      }
    }
  });

  it("n'accepte qu'un PDF prêt comme fichier complet", () => {
    for (const plan of plans) {
      if (plan.fichierMediaId === null) {
        continue;
      }
      const media = mediasParId.get(plan.fichierMediaId);
      expect(media, `fichier ${plan.fichierMediaId} absent de ${plan.titre}`).toBeDefined();
      expect(media?.mimeType, `PDF attendu pour ${plan.titre}`).toBe("application/pdf");
      expect(media?.statut, `document prêt pour ${plan.titre}`).toBe("READY");
    }
  });

  it("donne une couverture et un prix à chaque plan publié", () => {
    for (const plan of plans.filter((candidat) => candidat.statut === "PUBLIE")) {
      expect(plan.couvertureMediaId, `couverture publiée de ${plan.titre}`).not.toBeNull();
      expect(plan.prixFcfa, `prix publié de ${plan.titre}`).toBeGreaterThanOrEqual(0);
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

    for (const plan of plans) {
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

    for (const produit of PRODUITS_EBENISTERIE_DEMO) {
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

  it("laisse le macro iroko libre et sert le cannage à deux depuis le lot 4B", () => {
    expect(mediasParId.get("c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0a")?.nbUtilisations).toBe(0);
    expect(mediasParId.get("c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c09")?.nbUtilisations).toBe(2);
  });
});
