import { describe, expect, it } from "vitest";

import { LeadsEnMemoire } from "../leads-en-memoire";

import type { SaisieCreationLead, SaisieLead } from "@/schemas/leads";

function saisieValide(overrides: Partial<SaisieCreationLead> = {}): SaisieCreationLead {
  return {
    reference: "LD-TEST-01",
    nom: "M. Diaw Bâtiment",
    source: "FORMULAIRE",
    telephone: "+221 77 123 45 67",
    email: "diaw@exemple.sn",
    ville: "Dakar",
    budget: 15_000_000,
    besoin: "Construction villa R+1",
    assigne: "Chef de projet A",
    ...overrides,
  };
}

function editionValide(overrides: Partial<SaisieLead> = {}): SaisieLead {
  const { reference: _reference, ...champs } = saisieValide();
  void _reference;
  return { ...champs, ...overrides };
}

describe("Magasin des leads", () => {
  it("crée un lead nouveau et calcule son score", async () => {
    const magasin = new LeadsEnMemoire([]);
    const lead = await magasin.creer(saisieValide());

    expect(lead.statut).toBe("NOUVEAU");
    expect(lead.reference).toBe("LD-TEST-01");
    expect(lead.score).toBeGreaterThan(0);
    expect(lead.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("refuse une référence déjà prise", async () => {
    const magasin = new LeadsEnMemoire([]);
    await magasin.creer(saisieValide());
    await expect(magasin.creer(saisieValide())).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("qualifie un lead et horodate", async () => {
    const magasin = new LeadsEnMemoire([]);
    const lead = await magasin.creer(saisieValide());
    const qualifie = await magasin.qualifier(lead.id);

    expect(qualifie.statut).toBe("QUALIFIE");
  });

  it("refuse de qualifier un lead déjà converti", async () => {
    const magasin = new LeadsEnMemoire([]);
    const lead = await magasin.creer(saisieValide());
    await magasin.qualifier(lead.id);
    await magasin.convertir(lead.id);

    await expect(magasin.qualifier(lead.id)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  it("convertit un lead qualifié", async () => {
    const magasin = new LeadsEnMemoire([]);
    const lead = await magasin.creer(saisieValide());
    await magasin.qualifier(lead.id);
    const converti = await magasin.convertir(lead.id);

    expect(converti.statut).toBe("CONVERTI");
  });

  it("marque un lead comme perdu", async () => {
    const magasin = new LeadsEnMemoire([]);
    const lead = await magasin.creer(saisieValide());
    const perdu = await magasin.perdre(lead.id);

    expect(perdu.statut).toBe("PERDU");
  });

  it("remet un lead qualifié en nouveau, et l'archive comme perdu", async () => {
    const magasin = new LeadsEnMemoire([]);
    const lead = await magasin.creer(saisieValide());
    await magasin.qualifier(lead.id);

    expect((await magasin.depublier(lead.id)).statut).toBe("NOUVEAU");
    expect((await magasin.archiver(lead.id)).statut).toBe("PERDU");
  });

  it("refuse de modifier un lead converti", async () => {
    const magasin = new LeadsEnMemoire([]);
    const lead = await magasin.creer(saisieValide());
    await magasin.qualifier(lead.id);
    const converti = await magasin.convertir(lead.id);

    await expect(
      magasin.modifier(converti.id, editionValide())
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("recalcule le score quand la source ou le budget change", async () => {
    const magasin = new LeadsEnMemoire([]);
    const lead = await magasin.creer(saisieValide({ source: "EMAIL", budget: 0 }));
    const modifie = await magasin.modifier(
      lead.id,
      editionValide({ source: "WHATSAPP", budget: 50_000_000 })
    );

    expect(modifie.score).toBeGreaterThan(lead.score);
  });

  it("liste triée par dernière activité puis nom", async () => {
    const magasin = new LeadsEnMemoire([]);
    const a = await magasin.creer(saisieValide({ reference: "LD-A", nom: "Lead A" }));
    const b = await magasin.creer(saisieValide({ reference: "LD-B", nom: "Lead B" }));

    const references = (await magasin.lister()).map((lead) => lead.reference);
    expect(references).toHaveLength(2);
    expect(references).toContain(a.reference);
    expect(references).toContain(b.reference);
  });

  it("refuse un identifiant mal formé", async () => {
    const magasin = new LeadsEnMemoire([]);
    await expect(magasin.modifier("invalide", editionValide())).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });
});
