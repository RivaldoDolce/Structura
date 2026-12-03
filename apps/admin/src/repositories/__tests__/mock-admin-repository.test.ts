import { describe, expect, it } from "vitest";

import { permissionsDu } from "@contracts/permissions";
import type { RoleKey } from "@contracts/roles";

import { PRODUITS_EBENISTERIE_DEMO } from "@/fixtures/produits-ebenisterie";
import { trierProduits } from "@/domaine/ebenisterie";
import { schemaSaisieCreationProduit, schemaSaisieProduit } from "@/schemas/ebenisterie";

import { MockAdminRepository } from "@/repositories/mock-admin-repository";

/**
 * Le repository est la seule porte d'entrée des données de l'admin : ni écran,
 * ni hook ne doit lire une fixture. Le mock sert aux tests et à la démonstration
 * ; en Phase 6 il sera remplacé par une implémentation HTTP derrière le même
 * contrat, sans toucher aux écrans.
 */
describe("MockAdminRepository", () => {
  it("dérive les permissions du rôle, sans en inventer", async () => {
    const roles: RoleKey[] = ["CLIENT", "CHEF_DE_PROJET", "ADMIN", "SUPER_ADMIN"];

    for (const role of roles) {
      const repository = new MockAdminRepository({ role });
      const session = await repository.getSession();

      expect(session.utilisateur.role).toBe(role);
      expect(session.permissions).toEqual([...permissionsDu(role)]);
    }
  });

  it("produit un tableau de bord qui passe sa propre validation", async () => {
    const repository = new MockAdminRepository();
    const dashboard = await repository.getDashboard();

    expect(dashboard.compteurs.leadsNouveaux).toBeGreaterThanOrEqual(0);
    expect(dashboard.activite.length).toBeGreaterThan(0);
    expect(dashboard.aTraiter.length).toBeGreaterThan(0);
  });

  it("projette les séries du tableau de bord depuis les mêmes dépôts que les listes", async () => {
    // Un graphique du tableau de bord et l'écran qu'il résument ne peuvent pas
    // être en désaccord : les deux lisent la même source, au même moment.
    const repository = new MockAdminRepository({ role: "ADMIN" });
    const [dashboard, leads, devis, commandes, chantiers] = await Promise.all([
      repository.getDashboard(),
      repository.listLeads(),
      repository.listDevis(),
      repository.listCommandes(),
      repository.listChantiers(),
    ]);

    expect(dashboard.pipeline.map((segment) => segment.valeur)).toEqual([
      leads.length,
      devis.length,
      commandes.length,
      chantiers.length,
    ]);

    const repartition = dashboard.chantiersParPhase;
    expect(repartition.reduce((total, segment) => total + segment.valeur, 0)).toBe(chantiers.length);
    expect(repartition.length).toBeGreaterThan(0);
    expect(repartition.length).toBeLessThanOrEqual(12);

    expect(dashboard.serieActivite).toHaveLength(12);
    expect(dashboard.serieActivite.every((point) => point.valeur >= 0)).toBe(true);
  });

  it("n'expose qu'une copie : un écran ne peut pas corrompre la source", async () => {
    const repository = new MockAdminRepository();

    const premier = await repository.getDashboard();
    premier.compteurs.leadsNouveaux = 999;
    premier.aTraiter.pop();

    const second = await repository.getDashboard();
    expect(second.compteurs.leadsNouveaux).not.toBe(999);
    expect(second.aTraiter.length).toBe(premier.aTraiter.length + 1);
  });

  it("délivre une nouvelle session à chaque appel", async () => {
    const repository = new MockAdminRepository();
    const premiere = await repository.getSession();
    const seconde = await repository.getSession();

    expect(seconde).not.toBe(premiere);
    expect(seconde.utilisateur).not.toBe(premiere.utilisateur);
    expect(seconde.utilisateur.id).toBe(premiere.utilisateur.id);
  });

  it("respecte la latence déclarée pour rendre les états de chargement observables", async () => {
    const repository = new MockAdminRepository({ latenceMs: 40 });

    const debut = performance.now();
    await repository.getDashboard();
    expect(performance.now() - debut).toBeGreaterThanOrEqual(35);
  });
});

/* ------------------------------------------------------------------ */
/* Ébénisterie : délégation au magasin en mémoire                     */
/* ------------------------------------------------------------------ */

describe("MockAdminRepository — ébénisterie", () => {
  const depot = new MockAdminRepository();

  it("liste les produits ébénisterie, dernière modification d'abord", async () => {
    const produits = await depot.listProduitsEbenisterie();
    expect(produits.length).toBe(PRODUITS_EBENISTERIE_DEMO.length);

    const referencesAttendues = trierProduits([...PRODUITS_EBENISTERIE_DEMO]).map(
      (produit) => produit.reference
    );
    const referencesRecues = produits.map((produit) => produit.reference);
    expect(referencesRecues).toEqual(referencesAttendues);
  });

  it("expose une copie : modifier le produit retourné ne corrompt pas la source", async () => {
    const produits = await depot.listProduitsEbenisterie();
    const premier = produits[0]!;
    premier.nom = "Corruption interdite";

    const aNouveau = await depot.listProduitsEbenisterie();
    expect(aNouveau[0]!.nom).not.toBe("Corruption interdite");
  });

  it("crée un produit en brouillon avec une référence unique", async () => {
    const saisie = schemaSaisieCreationProduit.parse({
      ...PRODUITS_EBENISTERIE_DEMO[0]!,
      reference: "EB-NOUVEAU-01",
      nom: "Nouveau produit test",
      couvertureMediaId: null,
      galerie: [],
    });

    const cree = await depot.createProduitEbenisterie(saisie);
    expect(cree.statut).toBe("BROUILLON");
    expect(cree.publieLe).toBeNull();
    expect(cree.supprimeLe).toBeNull();
    expect(cree.nbVentes).toBe(0);
    expect(cree.reference).toBe("EB-NOUVEAU-01");
    expect(cree.creeLe).toBeDefined();
    expect(cree.misAJourLe).toBeDefined();
  });

  it("refuse une référence déjà prise à la création", async () => {
    const saisie = schemaSaisieCreationProduit.parse({
      ...PRODUITS_EBENISTERIE_DEMO[0]!,
      reference: PRODUITS_EBENISTERIE_DEMO[0]!.reference, // déjà prise
      nom: "Doublon",
      couvertureMediaId: null,
      galerie: [],
    });

    await expect(depot.createProduitEbenisterie(saisie)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });
});

describe("MockAdminRepository — ébénisterie (mutations)", () => {
  const depot = new MockAdminRepository();

  it("modifie un produit existant (sans toucher référence ni statut)", async () => {
    const cible = PRODUITS_EBENISTERIE_DEMO[3]!; // brouillon, modifiable
    const saisie = schemaSaisieProduit.parse({
      ...cible,
      nom: "Nom modifié",
      description: "Nouvelle description",
    });

    const modifie = await depot.updateProduitEbenisterie(cible.id, saisie);
    expect(modifie.nom).toBe("Nom modifié");
    expect(modifie.description).toBe("Nouvelle description");
    expect(modifie.reference).toBe(cible.reference); // figée
    expect(modifie.statut).toBe("BROUILLON"); // inchangé
    expect(modifie.misAJourLe).not.toBe(cible.misAJourLe);
  });

  it("refuse de modifier un produit archivé", async () => {
    const archiver = PRODUITS_EBENISTERIE_DEMO.find(
      (p) => p.statut === "ARCHIVE"
    );
    if (!archiver) throw new Error("fixture archivée manquante");

    const saisie = schemaSaisieProduit.parse({
      ...archiver,
      nom: "Tentative modification archivé",
    });

    await expect(
      depot.updateProduitEbenisterie(archiver.id, saisie)
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("publie un brouillon valide et horodate la publication", async () => {
    const brouillon = await depot.createProduitEbenisterie(
      schemaSaisieCreationProduit.parse({
        ...PRODUITS_EBENISTERIE_DEMO[3]!,
        reference: "EB-A-PUBLIER-01",
        couvertureMediaId: PRODUITS_EBENISTERIE_DEMO[0]!.couvertureMediaId,
        galerie: [],
      })
    );

    const publie = await depot.publishProduitEbenisterie(brouillon.id);
    expect(publie.statut).toBe("PUBLIE");
    expect(publie.publieLe).toBeDefined();
  });

  it("refuse de publier un produit sans couverture", async () => {
    const sansCouverture = await depot.createProduitEbenisterie(
      schemaSaisieCreationProduit.parse({
        ...PRODUITS_EBENISTERIE_DEMO[3]!,
        reference: "EB-SANS-COUV-01",
        couvertureMediaId: null,
        galerie: [],
      })
    );

    await expect(depot.publishProduitEbenisterie(sansCouverture.id)).rejects.toMatchObject(
      { code: "CONFLICT" }
    );
  });

  it("dépublie un produit publié", async () => {
    const publie = await depot.createProduitEbenisterie(
      schemaSaisieCreationProduit.parse({
        ...PRODUITS_EBENISTERIE_DEMO[3]!,
        reference: "EB-A-DEPUBLIER-01",
        couvertureMediaId: PRODUITS_EBENISTERIE_DEMO[0]!.couvertureMediaId,
        galerie: [],
      })
    );
    await depot.publishProduitEbenisterie(publie.id);

    const depublie = await depot.unpublishProduitEbenisterie(publie.id);
    expect(depublie.statut).toBe("BROUILLON");
    expect(depublie.publieLe).toBeNull();
  });

  it("refuse de dépublier un produit non publié", async () => {
    const brouillon = PRODUITS_EBENISTERIE_DEMO.find(
      (p) => p.statut === "BROUILLON"
    );
    if (!brouillon) throw new Error("fixture brouillon manquante");

    await expect(depot.unpublishProduitEbenisterie(brouillon.id)).rejects.toMatchObject(
      { code: "CONFLICT" }
    );
  });

  it("archive un produit et le rend non publiable", async () => {
    const cible = await depot.createProduitEbenisterie(
      schemaSaisieCreationProduit.parse({
        ...PRODUITS_EBENISTERIE_DEMO[3]!,
        reference: "EB-A-ARCHIVER-01",
        couvertureMediaId: null,
        galerie: [],
      })
    );

    const archive = await depot.archiveProduitEbenisterie(cible.id);
    expect(archive.statut).toBe("ARCHIVE");
    expect(archive.supprimeLe).toBeDefined();
    expect(archive.publieLe).toBeNull();
  });

  it("refuse d'archiver un produit déjà archivé", async () => {
    const archiver = PRODUITS_EBENISTERIE_DEMO.find(
      (p) => p.statut === "ARCHIVE"
    );
    if (!archiver) throw new Error("fixture archivée manquante");

    await expect(depot.archiveProduitEbenisterie(archiver.id)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("refuse une action sur un identifiant inexistant", async () => {
    const inexistant = "00000000-0000-0000-0000-000000000000";
    await expect(depot.publishProduitEbenisterie(inexistant)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(depot.archiveProduitEbenisterie(inexistant)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("refuse une action sur un identifiant mal formé", async () => {
    await expect(depot.publishProduitEbenisterie("pas-un-uuid")).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });
});
