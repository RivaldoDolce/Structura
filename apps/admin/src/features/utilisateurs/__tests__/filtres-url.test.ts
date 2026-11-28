import { describe, expect, it } from "vitest";

import {
  ecrireFiltresUtilisateurs,
  filtresUtilisateursActifs,
  lireFiltresUtilisateurs,
} from "../filtres-url";

describe("filtres d'utilisateurs dans l'adresse", () => {
  it("lit une adresse vide comme aucun filtre", () => {
    expect(lireFiltresUtilisateurs("")).toEqual({
      recherche: "",
      role: null,
      statut: null,
    });
  });

  it("lit les trois filtres", () => {
    expect(
      lireFiltresUtilisateurs("?q=ewa&role=CLIENT&statut=ACTIF")
    ).toEqual({ recherche: "ewa", role: "CLIENT", statut: "ACTIF" });
  });

  it("ignore une valeur inconnue plutôt que d'échouer", () => {
    expect(
      lireFiltresUtilisateurs("?role=ROI&statut=DISPARU")
    ).toEqual({ recherche: "", role: null, statut: null });
  });

  it("borne la recherche à la longueur du champ", () => {
    const longue = "a".repeat(200);
    expect(lireFiltresUtilisateurs(`?q=${longue}`).recherche).toHaveLength(120);
  });

  it("n'écrit que les filtres renseignés, sans espace parasite", () => {
    expect(
      ecrireFiltresUtilisateurs({
        recherche: "  Sylvia  ",
        role: null,
        statut: "ACTIF",
      })
    ).toBe("?q=Sylvia&statut=ACTIF");

    expect(
      ecrireFiltresUtilisateurs({ recherche: "", role: null, statut: null })
    ).toBe("");
  });

  it("fait l'aller-retour sans perte", () => {
    const adresse = ecrireFiltresUtilisateurs({
      recherche: "Ewane",
      role: "CLIENT",
      statut: "INVITE",
    });

    expect(lireFiltresUtilisateurs(adresse)).toEqual({
      recherche: "Ewane",
      role: "CLIENT",
      statut: "INVITE",
    });
  });

  it("reconnaît un filtre actif, y compris un simple espace", () => {
    expect(
      filtresUtilisateursActifs({ recherche: "", role: null, statut: null })
    ).toBe(false);
    expect(
      filtresUtilisateursActifs({ recherche: " ", role: null, statut: null })
    ).toBe(false);
    expect(
      filtresUtilisateursActifs({ recherche: "a", role: null, statut: null })
    ).toBe(true);
  });
});
