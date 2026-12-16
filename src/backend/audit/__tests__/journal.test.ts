import { describe, expect, it } from "vitest";

import { AuditJournal, hashIp, type AuditRecord, type AuditStore } from "../journal";

const PEPPER = "p".repeat(32);
const ENTITE_ID = "3f1c2b44-3c56-4d1e-9d79-0f6a1f0f2a11";

function memoire(): { store: AuditStore; records: AuditRecord[] } {
  const records: AuditRecord[] = [];
  return {
    records,
    store: {
      save: async (record) => {
        records.push(record);
      },
    },
  };
}

describe("journal d'audit", () => {
  it("masque les secrets et conserve le contexte utile", async () => {
    const { store, records } = memoire();
    const journal = new AuditJournal(store, { pepper: PEPPER });
    await journal.record({
      action: "devis.cree",
      actorId: null,
      entity: "Devis",
      entityId: ENTITE_ID,
      after: {
        type: "INGENIERIE",
        email: "client@exemple.cm",
        motDePasse: "secret-tres-sensible",
        nested: { token: "jeton-confidentiel", keep: "ok" },
      },
      ip: "203.0.113.7",
      userAgent: "agent\u0000x",
      requestId: "req-1",
    });

    expect(records).toHaveLength(1);
    const record = records[0];
    expect(record.action).toBe("devis.cree");
    expect(record.metadata).toEqual({
      after: {
        type: "INGENIERIE",
        email: "client@exemple.cm",
        motDePasse: "[masque]",
        nested: { token: "[masque]", keep: "ok" },
      },
    });
    expect(record.ipHash).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(record)).not.toContain("secret-tres-sensible");
    expect(JSON.stringify(record)).not.toContain("jeton-confidentiel");
    expect(record.userAgent).toBe("agent x");
    expect(record.requestId).toBe("req-1");
  });

  it("hache la meme adresse de facon stable sans la conserver", () => {
    const premiere = hashIp("203.0.113.7", PEPPER);
    const seconde = hashIp("::ffff:203.0.113.7", PEPPER);
    expect(premiere).toBe(seconde);
    expect(premiere).not.toContain("203.0.113.7");
    expect(hashIp("203.0.113.8", PEPPER)).not.toBe(premiere);
    expect(hashIp("adresse-invalide", PEPPER)).toBeNull();
  });

  it("canonise les formes équivalentes d une adresse IPv6", () => {
    const compressee = hashIp("2001:db8::1", PEPPER);
    expect(hashIp("2001:0DB8:0:0:0:0:0:1", PEPPER)).toBe(compressee);
    expect(hashIp("::ffff:192.0.2.1", PEPPER)).toBe(hashIp("::ffff:c000:201", PEPPER));
    expect(hashIp("fe80::1%eth0", PEPPER)).toBeNull();
  });

  it("tronque les chaines trop longues", async () => {
    const { store, records } = memoire();
    const journal = new AuditJournal(store, { pepper: PEPPER });
    await journal.record({
      action: "chantier.avancement",
      actorId: ENTITE_ID,
      entity: "Chantier",
      entityId: ENTITE_ID,
      after: { commentaire: "a".repeat(2_000) },
    });
    const apres = records[0].metadata?.after as Record<string, string>;
    expect(apres.commentaire.length).toBeLessThanOrEqual(512);
  });

  it("ne fait jamais echouer l'operation metier si le journal tombe", async () => {
    const erreurs: unknown[] = [];
    const journal = new AuditJournal(
      {
        save: async () => {
          throw new Error("base indisponible");
        },
      },
      { pepper: PEPPER, onError: (error) => erreurs.push(error) }
    );
    await expect(
      journal.record({
        action: "devis.cree",
        actorId: null,
        entity: "Devis",
        entityId: ENTITE_ID,
      })
    ).resolves.toBeUndefined();
    expect(erreurs).toHaveLength(1);
  });
});
