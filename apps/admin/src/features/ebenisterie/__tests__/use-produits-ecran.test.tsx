import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useProduitsEcran } from "../use-produits-ecran";

import type { AdminRepository } from "@/repositories/admin-repository";
import type { ProduitEbenisterie } from "@/schemas/ebenisterie";

function depotMocke(produits: ProduitEbenisterie[]): AdminRepository {
  return {
    listProduitsEbenisterie: vi.fn().mockResolvedValue([...produits]),
    listMedias: vi.fn().mockResolvedValue([]),
    publishProduitEbenisterie: vi.fn().mockResolvedValue(produits[0]),
    unpublishProduitEbenisterie: vi.fn().mockResolvedValue(produits[0]),
    archiveProduitEbenisterie: vi.fn().mockResolvedValue(produits[0]),
    getSession: vi.fn().mockResolvedValue({
      utilisateur: { role: "ADMIN" },
      permissions: [],
    }),
    getDashboard: vi.fn().mockResolvedValue({} as never),
    listSections: vi.fn().mockResolvedValue([]),
    createSection: vi.fn().mockResolvedValue({} as never),
    updateSection: vi.fn().mockResolvedValue({} as never),
    publishSection: vi.fn().mockResolvedValue({} as never),
    unpublishSection: vi.fn().mockResolvedValue({} as never),
    setSectionActive: vi.fn().mockResolvedValue({} as never),
    archiveSection: vi.fn().mockResolvedValue({} as never),
    reorderSections: vi.fn().mockResolvedValue([]),
    listCategories: vi.fn().mockResolvedValue([]),
    createCategorie: vi.fn().mockResolvedValue({} as never),
    updateCategorie: vi.fn().mockResolvedValue({} as never),
    publishCategorie: vi.fn().mockResolvedValue({} as never),
    unpublishCategorie: vi.fn().mockResolvedValue({} as never),
    archiveCategorie: vi.fn().mockResolvedValue({} as never),
    moveCategorie: vi.fn().mockResolvedValue({} as never),
    importMedias: vi.fn().mockResolvedValue([]),
    creerMedia: vi.fn().mockResolvedValue({} as never),
    editerMedia: vi.fn().mockResolvedValue({} as never),
    supprimerMedia: vi.fn().mockResolvedValue(undefined),
    listContenus: vi.fn().mockResolvedValue([]),
    createContenu: vi.fn().mockResolvedValue({} as never),
    updateContenu: vi.fn().mockResolvedValue({} as never),
    publishContenu: vi.fn().mockResolvedValue({} as never),
    unpublishContenu: vi.fn().mockResolvedValue({} as never),
    archiveContenu: vi.fn().mockResolvedValue({} as never),
    listProjetsPortfolio: vi.fn().mockResolvedValue([]),
    createProjetPortfolio: vi.fn().mockResolvedValue({} as never),
    updateProjetPortfolio: vi.fn().mockResolvedValue({} as never),
    publishProjetPortfolio: vi.fn().mockResolvedValue({} as never),
    unpublishProjetPortfolio: vi.fn().mockResolvedValue({} as never),
    archiveProjetPortfolio: vi.fn().mockResolvedValue({} as never),
    listPlans: vi.fn().mockResolvedValue([]),
    createPlan: vi.fn().mockResolvedValue({} as never),
    updatePlan: vi.fn().mockResolvedValue({} as never),
    publishPlan: vi.fn().mockResolvedValue({} as never),
    unpublishPlan: vi.fn().mockResolvedValue({} as never),
    archivePlan: vi.fn().mockResolvedValue({} as never),
  } as unknown as AdminRepository;
}

const PRODUIT_BROUILLON: ProduitEbenisterie = {
  id: "00000000-0000-0000-0000-000000000001",
  reference: "EB-BROUILLON-01",
  nom: "Produit brouillon",
  essenceBois: "padouk",
  prixFcfa: 500000,
  longueurCm: 100,
  largeurCm: 50,
  hauteurCm: 40,
  description: null,
  options: [],
  couvertureMediaId: null,
  galerie: [],
  nbVentes: 0,
  statut: "BROUILLON",
  publieLe: null,
  creeLe: "2026-01-01T00:00:00.000Z",
  misAJourLe: "2026-01-02T00:00:00.000Z",
  supprimeLe: null,
};

const PRODUIT_PUBLIE: ProduitEbenisterie = {
  ...PRODUIT_BROUILLON,
  id: "00000000-0000-0000-0000-000000000002",
  reference: "EB-PUBLIE-01",
  nom: "Produit publié",
  statut: "PUBLIE",
  publieLe: "2026-01-03T00:00:00.000Z",
  couvertureMediaId: "c1",
};

describe("useProduitsEcran", () => {
  it("passe par le chargement avant d'exposer les produits triés", async () => {
    const depot = depotMocke([PRODUIT_PUBLIE, PRODUIT_BROUILLON]);
    const { result } = renderHook(() => useProduitsEcran(depot, "ADMIN"));

    expect(result.current.etat.statut).toBe("chargement");

    await waitFor(() => expect(result.current.etat.statut).toBe("succes"));
    if (result.current.etat.statut !== "succes") return;

    const { produits } = result.current;
    expect(produits.length).toBe(2);
    // Dernière modification d'abord : PUBLIE (01-03) avant BROUILLON (01-02)
    expect(produits[0]!.reference).toBe("EB-PUBLIE-01");
    expect(produits[1]!.reference).toBe("EB-BROUILLON-01");
  });

  it("refuse la lecture sans droit et produit l'état interdit", async () => {
    const depot = depotMocke([]);
    const { result } = renderHook(() => useProduitsEcran(depot, "CLIENT"));

    await waitFor(() => expect(result.current.etat.statut).toBe("interdit"));
    expect(depot.listProduitsEbenisterie).not.toHaveBeenCalled();
  });

  it("publier écrit la réponse du service dans la liste sans relecture complète", async () => {
    const depot = depotMocke([PRODUIT_BROUILLON]);
    const { result } = renderHook(() => useProduitsEcran(depot, "ADMIN"));

    await waitFor(() => expect(result.current.etat.statut).toBe("succes"));
    if (result.current.etat.statut !== "succes") return;

    const publie = {
      ...PRODUIT_BROUILLON,
      statut: "PUBLIE",
      publieLe: "2026-02-01T00:00:00.000Z",
    };
    (depot.publishProduitEbenisterie as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
      publie
    );

    await result.current.actions.publier(PRODUIT_BROUILLON);

    await waitFor(() => expect(result.current.annonce).toContain("est publié."));
    if (result.current.etat.statut !== "succes") return;

    const apres = result.current.produits;
    const modifie = apres.find((p) => p.id === PRODUIT_BROUILLON.id);
    expect(modifie?.statut).toBe("PUBLIE");
    expect(depot.publishProduitEbenisterie).toHaveBeenCalledWith(PRODUIT_BROUILLON.id);
  });

  it("annonce un refus sans modifier la liste", async () => {
    const depot = depotMocke([PRODUIT_PUBLIE]);
    const { result } = renderHook(() => useProduitsEcran(depot, "ADMIN"));

    await waitFor(() => expect(result.current.etat.statut).toBe("succes"));
    if (result.current.etat.statut !== "succes") return;

    (depot.unpublishProduitEbenisterie as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error("panne")
    );

    await result.current.actions.depublier(PRODUIT_PUBLIE);

    await waitFor(() => expect(result.current.annonce).not.toBeNull());
    const apres = result.current.produits;
    const toujoursPublie = apres.find((p) => p.id === PRODUIT_PUBLIE.id);
    expect(toujoursPublie?.statut).toBe("PUBLIE");
  });

  it("recharger repart de la source", async () => {
    const depot = depotMocke([PRODUIT_BROUILLON]);
    const { result } = renderHook(() => useProduitsEcran(depot, "ADMIN"));

    await waitFor(() => expect(result.current.etat.statut).toBe("succes"));
    if (result.current.etat.statut !== "succes") return;

    act(() => {
      result.current.recharger();
    });

    await waitFor(() => expect(result.current.etat.statut).toBe("succes"));
    expect(depot.listProduitsEbenisterie).toHaveBeenCalledTimes(2);
  });
});