import { describe, expect, it } from "vitest";

import { ordreDeplace, remplacerSection } from "../liste-sections";
import { SECTIONS_DEMO } from "@/fixtures/sections";

import type { SectionMetier } from "@/schemas/section";

/**
 * Manipulations de la liste affichée.
 *
 * Elles sont pures et testées hors interface : c'est ce qui permet de savoir
 * exactement ce que fait l'écran après une réponse du service, sans monter un
 * rendu ni se fier à une capture.
 */
const liste: SectionMetier[] = SECTIONS_DEMO.map((section) => ({ ...section }));

function identifiants(sections: readonly SectionMetier[]): string[] {
  return sections.map((section) => section.id);
}

describe("remplacement d'une ligne après mutation", () => {
  it("remplace la ligne visée et laisse les autres intactes", () => {
    const cible = liste[1]!;
    const publiee: SectionMetier = { ...cible, publie: true };

    const apres = remplacerSection(liste, publiee);

    expect(apres[1]).toEqual(publiee);
    expect(apres[0]).toEqual(liste[0]);
    expect(apres[2]).toEqual(liste[2]);
  });

  it("conserve l'ordre d'affichage : une mutation ne réordonne pas la file", () => {
    const apres = remplacerSection(liste, { ...liste[2]!, publie: true });
    expect(identifiants(apres)).toEqual(identifiants(liste));
  });

  it("ne mute pas la liste reçue : l'état précédent reste comparable", () => {
    const copie = structuredClone(liste);
    remplacerSection(liste, { ...liste[0]!, nom: "Nom trafiqué" });
    expect(liste).toEqual(copie);
  });

  it("laisse la liste inchangée si la section n'y figure pas", () => {
    // Cas d'un contenu créé entre-temps par un autre opérateur : on ne
    // l'insère pas à une place devinée, la prochaine lecture le fera.
    const inconnue: SectionMetier = { ...liste[0]!, id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6fff" };
    expect(remplacerSection(liste, inconnue)).toEqual(liste);
  });
});

describe("déplacement d'une ligne", () => {
  it("remonte une section d'un rang et rend l'ordre complet", () => {
    const ordre = ordreDeplace(liste, 2, -1);
    expect(ordre).toEqual([liste[0]!.id, liste[2]!.id, liste[1]!.id]);
  });

  it("descend une section d'un rang", () => {
    const ordre = ordreDeplace(liste, 0, 1);
    expect(ordre).toEqual([liste[1]!.id, liste[0]!.id, liste[2]!.id]);
  });

  it("refuse la butée plutôt que d'inventer un ordre incomplet", () => {
    expect(ordreDeplace(liste, 0, -1)).toBeNull();
    expect(ordreDeplace(liste, liste.length - 1, 1)).toBeNull();
  });

  it("refuse un rang hors de la liste", () => {
    expect(ordreDeplace(liste, 9, 1)).toBeNull();
    expect(ordreDeplace(liste, -1, 1)).toBeNull();
  });

  it("rend toujours autant d'identifiants qu'il y a de sections", () => {
    const ordre = ordreDeplace(liste, 1, 1);
    expect(ordre).toHaveLength(liste.length);
    expect(new Set(ordre).size).toBe(liste.length);
  });
});
