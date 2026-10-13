import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MockAdminRepository } from "@/repositories/mock-admin-repository";
import type { AdminRepository } from "@/repositories/admin-repository";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { useSession } from "../use-session";

/**
 * La session conditionne toute l'interface : sans elle, aucun écran ne s'ouvre ;
 * sans permission, l'écran affiche l'interdit plutôt qu'une page vide.
 */
describe("useSession", () => {
  it("expose la session du repository après chargement", async () => {
    const repository = new MockAdminRepository({ role: "CHEF_DE_PROJET" });
    const { result } = renderHook(() => useSession(repository, 0));

    expect(result.current.statut).toBe("chargement");
    await waitFor(() => expect(result.current.statut).toBe("succes"));
    if (result.current.statut !== "succes") return;
    expect(result.current.donnees.utilisateur.role).toBe("CHEF_DE_PROJET");
  });

  it("signale l'interdit quand le service refuse la session", async () => {
    const repository: AdminRepository = {
      getSession: () => Promise.reject(new ErreurRepository("FORBIDDEN", "Refusé")),
      getDashboard: () => Promise.reject(new ErreurRepository("FORBIDDEN", "Refusé")),
    };

    const { result } = renderHook(() => useSession(repository, 0));
    await waitFor(() => expect(result.current.statut).toBe("interdit"));
  });
});
