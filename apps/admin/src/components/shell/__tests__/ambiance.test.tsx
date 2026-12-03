import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Ambiance } from "../ambiance";

/**
 * Le fond de la console est une trame de planche, pas une scène.
 *
 * Deux familles de contrôles :
 * — le rendu, pour que la couche reste décorative (jamais dans l'arbre
 *   d'accessibilité, jamais sous le curseur) et ne porte aucune couleur en
 *   dur ;
 * — la feuille de style relue pour ce qu'elle ne doit plus contenir : aucune
 *   boucle infinie, aucune animation, aucune lueur. Un fond qui vit est un
 *   fond qui fatigue, et une aurore derrière un tableau de données est un
 *   signe, pas une intention.
 */
const CHEMIN_CSS = existsSync(resolve(process.cwd(), "src/styles/admin.css"))
  ? resolve(process.cwd(), "src/styles/admin.css")
  : resolve(process.cwd(), "apps/admin/src/styles/admin.css");
const FEUILLE_BRUTE = readFileSync(CHEMIN_CSS, "utf8");

/**
 * La feuille sans ses commentaires. Le contrôle porte sur ce que le
 * navigateur exécute : un mot écrit dans un commentaire n'est pas une recette
 * conservée, c'est de la prose — et nos commentaires disent justement qu'il n'y
 * a plus d'aurore ni de lueur.
 */
const FEUILLE = FEUILLE_BRUTE.replace(/\/\*[\s\S]*?\*\//g, "");

/** Extrait le corps d'une règle CSS simple (un seul bloc, pas d'accolade imbriquée). */
function regle(selecteur: string): string {
  const échappé = selecteur.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const trouvée = new RegExp(`${échappé}\\s*\\{([^}]*)\\}`).exec(FEUILLE);
  if (!trouvée) {
    throw new Error(`Regle CSS introuvable dans admin.css : ${selecteur}`);
  }
  return trouvée[1]!.replace(/\/\*[\s\S]*?\*\//g, "");
}

describe("Ambiance (trame de fond)", () => {
  it("reste invisible pour l'accessibilité et n'expose aucun control", () => {
    const { container } = render(<Ambiance />);

    const racine = container.firstElementChild as HTMLElement;
    expect(racine).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("a, button, input, select, textarea")).toBeNull();
  });

  it("ne pose aucune couleur en dur : tout vient des jetons du thème", () => {
    const { container } = render(<Ambiance />);

    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });

  it("ne dépend d'aucune variable écrite par le pointeur", () => {
    const corps = regle(".trame-atelier");

    expect(corps).not.toContain("--pointeur");
    expect(corps).not.toContain("--carte-");
  });

  it("est immobile : ni animation, ni transition sur le fond", () => {
    const corps = regle(".trame-atelier");

    expect(corps).not.toMatch(/animation\s*:/);
    expect(corps).not.toMatch(/transition\s*:/);
    // Le pouce doit rester hors du flux cliquable.
    expect(corps).toMatch(/pointer-events:\s*none/);
  });

  it("n'emploie plus aucune recette de scène : aurore, halo, lueur, projecteur", () => {
    for (const mot of [
      "aurora",
      "aurore",
      "ambiance-halo",
      "carte-lumiere",
      "glow",
      "lueur",
      "sceau-rotation",
      "sol-avance",
      "balayage-hud",
      "pulsation-signal",
      "filet-defile",
    ]) {
      expect(FEUILLE, `admin.css contient encore « ${mot} »`).not.toContain(mot);
    }
  });

  /**
   * Une animation en boucle n'a rien à announceer dans un outil de travail :
   * elle se-repeat jusqu'à la fermeture de l'application. Seule l'exception
   * toléré est le balayage des squelettes, qui signale un travail en cours et
   * disparaît dès que les données arrivent.
   */
  it("ne laisse aucune boucle infinie hors du signal de chargement", () => {
    const boucles = Array.from(FEUILLE.matchAll(/animation:[^;]*infinite[^;]*/g), (m) => m[0]);

    expect(boucles).toEqual(["animation: balayage-squelette 1.6s linear infinite"]);
  });

  it(" borne les animations a une duree courte (<= 400ms)", () => {
    const dures = Array.from(FEUILLE.matchAll(/animation:\s*[\w-]+\s+(\d+)ms/g), (m) =>
      Number(m[1])
    );

    expect(dures.length).toBeGreaterThan(0);
    expect(Math.max(...dures)).toBeLessThanOrEqual(400);
  });
});
