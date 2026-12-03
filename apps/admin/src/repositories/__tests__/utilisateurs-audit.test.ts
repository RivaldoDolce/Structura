import { describe, expect, it, vi } from "vitest";

import { UTILISATEURS_DEMO } from "@/fixtures/utilisateurs";
import { UTILISATEUR_DEMO } from "@/fixtures/session";
import { UtilisateursEnMemoire } from "../utilisateurs-en-memoire";

import type { EntreeAudit } from "@/schemas/activite";

// Samuel Talla est l'unique super administrateur : la seule écriture refusée sur le
// sommet, c'est celle du sommet sur lui-même — une session ne s'efface pas.
const SOMMET = UTILISATEURS_DEMO.find((utilisateur) => utilisateur.role ==='SUPER_ADMIN')!;
const CLAUDE = UTILISATEURS_DEMO.find((utilisateur) => utilisateur.prenom === "Claude")!;
const BORIS = UTILISATEURS_DEMO.find((utilisateur) => utilisateur.prenom === "Boris")!;

function magasin(journal: (entree: EntreeAudit) => void = () => undefined) {
  return new UtilisateursEnMemoire(
    UTILISATEURS_DEMO,
    { id: UTILISATEUR_DEMO.id, role: "SUPER_ADMIN" },
    journal
  );
}

describe("audit des mutations d'utilisateurs", () => {
  it("consigne un changement de rôle avec les deux valeurs", async () => {
    const journal = vi.fn();
    await magasin(journal).changerRole(CLAUDE.id, { role: "CHEF_DE_PROJET" });

    expect(journal).toHaveBeenCalledWith({
      action: "ROLE_CHANGE",
      entite: "Utilisateur",
      entiteId: CLAUDE.id,
      resume: "Rôle de Claude Ndzana : Administrateur → Chef de projet",
      ancien: { role: "ADMIN" },
      nouveau: { role: "CHEF_DE_PROJET" },
    });
  });

  it("consigne une modification d'identité champ par champ", async () => {
    const journal = vi.fn();
    await magasin(journal).modifierIdentite(CLAUDE.id, {
      prenom: "Claude",
      nom: "Ndzana",
      telephone: "+237699000000",
      pays: "Cameroun",
    });

    const entree = journal.mock.calls[0]?.[0] as EntreeAudit;
    expect(entree.action).toBe("UPDATE");
    expect(entree.resume).toBe("Identité de Claude Ndzana mise à jour");
    expect(entree.ancien).toMatchObject({ prenom: "Claude", nom: "Ndzana" });
    expect(entree.nouveau).toMatchObject({
      telephone: "+237699000000",
      pays: "Cameroun",
    });
  });

  it("consigne une révocation et une réactivation", async () => {
    const journal = vi.fn();
    const annuaire = magasin(journal);

    await annuaire.revoquer(CLAUDE.id);
    await annuaire.reactiver(CLAUDE.id);

    expect(journal.mock.calls.map(([entree]) => (entree as EntreeAudit).resume)).toEqual([
      "Accès de Claude Ndzana révoqué",
      "Accès de Claude Ndzana réactivé",
    ]);
  });

  it("ne consigne rien quand l'écriture est refusée", async () => {
    const journal = vi.fn();
    const annuaire = magasin(journal);

    await expect(
      annuaire.changerRole(SOMMET.id, { role: "ADMIN" })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(journal).not.toHaveBeenCalled();
  });

  it("fonctionne sans callback, comme avant l'audit", async () => {
    const annuaire = new UtilisateursEnMemoire(UTILISATEURS_DEMO, {
      id: UTILISATEUR_DEMO.id,
      role: "SUPER_ADMIN",
    });
    await expect(annuaire.revoquer(BORIS.id)).resolves.toMatchObject({
      statut: "REVOQUE",
    });
  });
});
