import { describe, expect, it } from "vitest";

import sitemap from "@/app/sitemap";
import { magasinPublic } from "@/lib/data/magasin-public";

describe("Sitemap public", () => {
  it("liste les plans et projets publiés par le magasin", async () => {
    const entrees = await sitemap();
    const [plan] = await magasinPublic.listerPlansPublies();
    const [projet] = await magasinPublic.listerProjetsPortfolioPublies();

    expect(plan).toBeDefined();
    expect(projet).toBeDefined();
    expect(entrees.some((entree) => entree.url.endsWith(`/plans/${plan!.reference}`))).toBe(
      true
    );
    expect(entrees.some((entree) => entree.url.endsWith(`/portfolio/${projet!.slug}`))).toBe(
      true
    );
  });
});
