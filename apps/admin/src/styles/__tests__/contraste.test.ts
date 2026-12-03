import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { ratioContraste } from "@/lib/contraste";

/**
 * Contrôle de la palette des deux thèmes, sur les valeurs réellement
 * écrites dans `admin.css` : aucun test ne prétend qu'une couleur est
 * conforme sans la lire là où le navigateur la lira.
 *
 * Trois familles de seuils, distinctes parce que WCAG les traite différemment :
 * — texte : 1.4.3, 4,5:1 (3:1 pour le grand texte) ;
 * — composants graphiques et états de focus : 1.4.11, 3:1 ;
 * — séparations de carte : hors critère, contrôle de visibilité à 1,25:1.
 */
const CHEMIN_CSS = existsSync(resolve(process.cwd(), "src/styles/admin.css"))
  ? resolve(process.cwd(), "src/styles/admin.css")
  : resolve(process.cwd(), "apps/admin/src/styles/admin.css");
const FEUILLE = readFileSync(CHEMIN_CSS, "utf8");

interface PaireControlee {
  avant: string;
  arriere: string;
  seuil: number;
  famille: "texte" | "graphique" | "separation";
}

const PAIRES: PaireControlee[] = [
  // Texte courant, sur les quatre crans de surface
  ...(["--couleur-encre", "--couleur-encre-2", "--couleur-encre-3"] as const).flatMap((avant) =>
    (
      ["--couleur-surface", "--couleur-surface-2", "--couleur-surface-3", "--couleur-page"] as const
    ).map((arriere) => ({
      avant,
      arriere,
      seuil: 4.5,
      famille: "texte" as const,
    })),
  ),
  // Signal de marque : liens, icônes actives, statuts écrits en accent.
  { avant: "--couleur-accent", arriere: "--couleur-surface", seuil: 4.5, famille: "texte" },
  { avant: "--couleur-accent", arriere: "--couleur-surface-2", seuil: 4.5, famille: "texte" },
  { avant: "--couleur-accent", arriere: "--couleur-page", seuil: 4.5, famille: "texte" },
  {
    avant: "--couleur-accent-survol",
    arriere: "--couleur-surface",
    seuil: 4.5,
    famille: "texte",
  },
  {
    avant: "--couleur-accent-survol",
    arriere: "--couleur-surface-2",
    seuil: 4.5,
    famille: "texte",
  },
  // Textes de statut
  { avant: "--couleur-succes", arriere: "--couleur-surface", seuil: 4.5, famille: "texte" },
  { avant: "--couleur-succes", arriere: "--couleur-surface-2", seuil: 4.5, famille: "texte" },
  { avant: "--couleur-attention", arriere: "--couleur-surface", seuil: 4.5, famille: "texte" },
  { avant: "--couleur-attention", arriere: "--couleur-surface-2", seuil: 4.5, famille: "texte" },
  { avant: "--couleur-danger", arriere: "--couleur-surface", seuil: 4.5, famille: "texte" },
  { avant: "--couleur-danger", arriere: "--couleur-surface-2", seuil: 4.5, famille: "texte" },
  // Encre des surfaces pleines : bouton latérite, bouton danger, au survol
  {
    avant: "--couleur-accent-encre",
    arriere: "--couleur-accent-fond",
    seuil: 4.5,
    famille: "texte",
  },
  {
    avant: "--couleur-accent-encre",
    arriere: "--couleur-accent-fond-survol",
    seuil: 4.5,
    famille: "texte",
  },
  { avant: "--couleur-accent-encre", arriere: "--couleur-danger-fond", seuil: 4.5, famille: "texte" },
  // Graphiques : bordures de composants, anneau de focus, barre de mesure
  { avant: "--couleur-bordure", arriere: "--couleur-surface", seuil: 3, famille: "graphique" },
  { avant: "--couleur-bordure", arriere: "--couleur-page", seuil: 3, famille: "graphique" },
  { avant: "--couleur-bordure", arriere: "--couleur-surface-2", seuil: 3, famille: "graphique" },
  { avant: "--couleur-focus", arriere: "--couleur-surface", seuil: 3, famille: "graphique" },
  { avant: "--couleur-focus", arriere: "--couleur-page", seuil: 3, famille: "graphique" },
  {
    avant: "--couleur-accent-fond",
    arriere: "--couleur-surface",
    seuil: 3,
    famille: "graphique",
  },
  { avant: "--couleur-accent-fond", arriere: "--couleur-page", seuil: 3, famille: "graphique" },
  // Séparations : visibles sans être présomptueuses
  { avant: "--couleur-ligne", arriere: "--couleur-surface", seuil: 1.25, famille: "separation" },
  { avant: "--couleur-ligne", arriere: "--couleur-page", seuil: 1.25, famille: "separation" },
  // Un champ doit se détacher de la carte qui le contient
  {
    avant: "--couleur-surface-3",
    arriere: "--couleur-surface",
    seuil: 1.25,
    famille: "separation",
  },
];

/** Extrait les paires `variable: valeur;` d'un bloc de déclaration CSS. */
function lireBloc(selecteur: string): Record<string, string> {
  // Le sélecteur est réécrit en motif : caractères spéciaux échappés et
  // espaces tolérés, car `:root, [data-theme="light"]` est réparti sur deux
  // lignes dans la feuille pour rester lisible.
  const motif = new RegExp(
    `${selecteur.replace(/[[\]"=]/g, "\\$&").replace(/\s+/g, "\\s*")}[^{]*\\{([^}]*)\\}`,
    "m"
  );
  const correspondance = motif.exec(FEUILLE);
  if (!correspondance?.[1]) {
    throw new Error(`Bloc de thème introuvable dans admin.css : ${selecteur}`);
  }

  // Les commentaires portent eux aussi des `:` : les retirer avant de
  // découper, sinon un commentaire avalerait la déclaration qui le suit.
  const declarations: Record<string, string> = {};
  const bloc = correspondance[1].replace(/\/\*[\s\S]*?\*\//g, "");
  for (const declaration of bloc.split(";")) {
    const [nom, valeur] = declaration.split(":");
    if (nom && valeur) {
      declarations[nom.trim()] = valeur.trim();
    }
  }
  return declarations;
}

const THEMES = [
  { nom: "clair", bloc: lireBloc(':root, [data-theme="light"]') },
  { nom: "sombre", bloc: lireBloc('[data-theme="dark"]') },
];

/** Valeur d'une couleur, ou échec explicite : une couleur absente n'est pas une couleur blanche. */
function couleur(bloc: Record<string, string>, nom: string): string {
  const valeur = bloc[nom];
  if (!valeur) {
    throw new Error(`Couleur ${nom} absente du bloc de thème relu dans admin.css`);
  }
  return valeur;
}

describe("palette admin : contraste AA dans les deux thèmes", () => {
  it("déclare dans les deux thèmes toutes les couleurs que les composants lisent", () => {
    for (const { bloc } of THEMES) {
      for (const paire of PAIRES) {
        expect(couleur(bloc, paire.avant)).toBeTruthy();
        expect(couleur(bloc, paire.arriere)).toBeTruthy();
      }
    }
  });

  for (const { nom, bloc } of THEMES) {
    it(`respecte les seuils dans le thème ${nom}`, () => {
      for (const paire of PAIRES) {
        const avant = couleur(bloc, paire.avant);
        const arriere = couleur(bloc, paire.arriere);
        const mesure = ratioContraste(avant, arriere);
        expect(
          mesure,
          `${paire.avant} sur ${paire.arriere} : ${mesure}:1, seuil ${paire.seuil}:1`
        ).toBeGreaterThanOrEqual(paire.seuil);
      }
    });
  }

  it("pose color-scheme et data-theme pour que le navigateur s'aligne", () => {
    expect(FEUILLE).toContain('[data-theme="dark"]');
    expect(FEUILLE).toContain("color-scheme");
  });
});
