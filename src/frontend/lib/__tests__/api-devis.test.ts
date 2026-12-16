import { describe, expect, it, vi } from "vitest";

import { creerCleIdempotence, soumettreDevis } from "../api-devis";
import type { DemandeDevisPublique } from "@/shared/contracts/devis";

const DEMANDE: DemandeDevisPublique = {
  type: "INGENIERIE",
  nom: "Awa Ngo Bassong",
  telephone: "690123456",
  email: "awa@example.com",
  description: "Villa duplex de 200 m² à Odza.",
  details: { typeProjet: "construction-neuve", whatsapp: true },
};

function reponse(status: number, corps: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => corps,
  } as Response;
}

function bouchonFetch(reponseHttp: Response) {
  return vi.fn<typeof fetch>().mockResolvedValue(reponseHttp);
}

describe("soumission publique d un devis", () => {
  it("transmet la demande avec la cle d idempotence et lit la reference serveur", async () => {
    const fetchMock = bouchonFetch(
      reponse(201, {
        ok: true,
        data: { reference: "DV-202601-ABCDEFGH" },
      })
    );

    const resultat = await soumettreDevis(DEMANDE, {
      fetch: fetchMock,
      cleIdempotence: "cle-de-test",
    });

    expect(resultat).toEqual({ ok: true, reference: "DV-202601-ABCDEFGH" });
    expect(fetchMock).toHaveBeenCalledWith("/api/public/devis", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "Idempotency-Key": "cle-de-test",
      },
      body: JSON.stringify(DEMANDE),
    });
  });

  it("genere une cle unpredictable quand l appelant n en fournit pas", async () => {
    const fetchMock = bouchonFetch(
      reponse(201, { ok: true, data: { reference: "DV-202601-ABCDEFGH" } })
    );

    await soumettreDevis(DEMANDE, { fetch: fetchMock });

    const options = fetchMock.mock.calls[0][1];
    const entetes = options?.headers as Record<string, string>;
    expect(entetes["Idempotency-Key"]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );
  });

  it("affiche le message de validation du serveur sans fuite technique", async () => {
    const fetchMock = bouchonFetch(
      reponse(400, {
        ok: false,
        error: {
          code: "VALIDATION",
          message: "Le nom est trop court.",
          requestId: "req-interne",
        },
      })
    );

    const resultat = await soumettreDevis(DEMANDE, { fetch: fetchMock });

    expect(resultat).toEqual({ ok: false, message: "Le nom est trop court." });
    expect(JSON.stringify(resultat)).not.toContain("req-interne");
  });

  it("traduit une limitation de debit en message actionnable", async () => {
    const fetchMock = bouchonFetch(
      reponse(429, { ok: false, error: { code: "TROP_DE_REQUETES" } })
    );

    const resultat = await soumettreDevis(DEMANDE, { fetch: fetchMock });

    expect(resultat.ok).toBe(false);
    if (!resultat.ok) expect(resultat.message).toMatch(/trop de demandes/i);
  });

  it("ne divulgue jamais le detail interne d une panne serveur", async () => {
    const fetchMock = bouchonFetch(
      reponse(500, {
        ok: false,
        error: { code: "INTERNE", message: "Prisma: connexion refusee" },
      })
    );

    const resultat = await soumettreDevis(DEMANDE, { fetch: fetchMock });

    expect(resultat.ok).toBe(false);
    if (!resultat.ok) {
      expect(resultat.message).not.toMatch(/prisma/i);
      expect(resultat.message).toMatch(/indisponible/i);
    }
  });

  it("signale une panne reseau sans laisser le formulaire bloque", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new Error("network down"));

    const resultat = await soumettreDevis(DEMANDE, { fetch: fetchMock });

    expect(resultat.ok).toBe(false);
    if (!resultat.ok) expect(resultat.message).toMatch(/connexion/i);
  });

  it("refuse une reponse illisible ou sans reference", async () => {
    const illisible = {
      ok: true,
      status: 201,
      json: async () => {
        throw new SyntaxError("json invalide");
      },
    } as unknown as Response;
    const sansReference = reponse(201, { ok: true, data: {} });

    const premier = await soumettreDevis(DEMANDE, { fetch: bouchonFetch(illisible) });
    const second = await soumettreDevis(DEMANDE, { fetch: bouchonFetch(sansReference) });

    expect(premier.ok).toBe(false);
    expect(second.ok).toBe(false);
  });

  it("produit des cles distinctes et conformes au format UUID v4", () => {
    const cles = new Set(Array.from({ length: 50 }, () => creerCleIdempotence()));
    expect(cles.size).toBe(50);
    for (const cle of cles) {
      expect(cle).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    }
  });
});
