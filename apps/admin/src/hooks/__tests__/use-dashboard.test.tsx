import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TABLEAU_DE_BORD } from "@/fixtures/tableau-de-bord";

import { MockAdminRepository } from "@/repositories/mock-admin-repository";
import type { AdminRepository } from "@/repositories/admin-repository";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { useDashboard } from "../use-dashboard";

/** Le tableau de bord est le premier écran : son échec ne doit jamais blanchir la page. */
describe("useDashboard", () => {
  it("expose les données validées du repository", async () => {
    const repository = new MockAdminRepository();
    const { result } = renderHook(() => useDashboard(repository, 0));

    await waitFor(() => expect(result.current.statut).toBe("succes"));
    if (result.current.statut !== "succes") return;
    expect(result.current.donnees.aTraiter.length).toBeGreaterThan(0);
  });

  it("relit le dépôt après une relance, sans changer de dépôt", async () => {
    const lecture = vi.fn().mockResolvedValue(TABLEAU_DE_BORD);
    const repository: AdminRepository = Object.assign(new MockAdminRepository(), {
      getDashboard: lecture,
    });
    const { rerender } = renderHook(({ tentative }) => useDashboard(repository, tentative), {
      initialProps: { tentative: 0 },
    });

    await waitFor(() => expect(lecture).toHaveBeenCalledTimes(1));

    rerender({ tentative: 1 });
    await waitFor(() => expect(lecture).toHaveBeenCalledTimes(2));

    // Même dépôt, deux lectures : la relance ne fabrique pas de nouvelle source.
    expect(repository.getDashboard).toBe(lecture);
  });

  it("conserve l'erreur de transport pour l'état « erreur »", async () => {
    const indisponible = new ErreurRepository("INTERNAL", "Service indisponible");
    const repository: AdminRepository = Object.assign(new MockAdminRepository(), {
      getDashboard: () => Promise.reject(indisponible),
    });

    const { result } = renderHook(() => useDashboard(repository, 0));
    await waitFor(() => expect(result.current.statut).toBe("erreur"));
    if (result.current.statut !== "erreur") return;
    expect(result.current.erreur).toBe(indisponible);
  });
});
