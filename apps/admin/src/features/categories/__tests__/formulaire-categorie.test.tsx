import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { FormulaireCategorie } from "../formulaire-categorie";
import { valeursViergesCategorie } from "../valeurs-formulaire-categorie";

import type { SaisieCategorie, SaisieCreationCategorie } from "@/schemas/categorie";

/**
 * Le formulaire : adresse proposée depuis le nom, erreurs par champ,
 * placement affiché mais jamais éditable — la place dans l'arbre se choisit
 * à la création (parent dans l'URL) ou par déplacement, pas ici.
 */
const SECTION_ID = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const PLACEMENT = {
  sectionId: SECTION_ID,
  parentId: null as string | null,
  libelleSection: "Ingénierie & construction",
  cheminParents: [] as string[],
};

function afficher(partiel: Partial<React.ComponentProps<typeof FormulaireCategorie>> = {}) {
  const onSoumettre = vi.fn();
  render(
    <FormulaireCategorie
      mode="creation"
      valeursInitiales={valeursViergesCategorie(2)}
      placement={PLACEMENT}
      onSoumettre={onSoumettre}
      {...partiel}
    />
  );
  return { onSoumettre };
}

describe("FormulaireCategorie — rendu", () => {
  it("présente les champs et l'emplacement fixé hors formulaire", () => {
    afficher();

    expect(screen.getByRole("textbox", { name: /nom/i })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /adresse/i })).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: /ordre/i })).toHaveValue(2);
    expect(screen.getByText("Ingénierie & construction")).toBeInTheDocument();
    expect(screen.getByText("Racine de la section")).toBeInTheDocument();
  });

  it("montre le chemin des parents quand la catégorie sera une sous-catégorie", () => {
    afficher({
      placement: { ...PLACEMENT, libelleSection: "Ingénierie", cheminParents: ["Gros oeuvre"] },
    });

    expect(screen.getByText("Sous « Gros oeuvre »")).toBeInTheDocument();
    expect(screen.getByText(/Niveau 2 sur 3/)).toBeInTheDocument();
  });
});

describe("FormulaireCategorie — saisie", () => {
  it("propose l'adresse depuis le nom, puis cesse de la réécrire après correction", async () => {
    const utilisateur = userEvent.setup();
    const { onSoumettre } = afficher();

    await utilisateur.type(screen.getByRole("textbox", { name: /nom/i }), "Secondoeuvre !");

    const adresse = screen.getByRole("textbox", { name: /adresse/i });
    expect(adresse).toHaveValue("secondoeuvre");

    await utilisateur.clear(adresse);
    await utilisateur.type(adresse, "second-oeuvre-custom");
    await utilisateur.type(screen.getByRole("textbox", { name: /nom/i }), "x");

    expect(adresse).toHaveValue("second-oeuvre-custom");
    await utilisateur.click(screen.getByRole("button", { name: /créer la catégorie/i }));
    expect(onSoumettre).toHaveBeenCalledWith(
      expect.objectContaining({ slug: "second-oeuvre-custom" })
    );
  });

  it("signale chaque champ fautif et n'envoie rien tant qu'une faute reste", async () => {
    const utilisateur = userEvent.setup();
    const { onSoumettre } = afficher({ valeursInitiales: valeursViergesCategorie(-3) });

    await utilisateur.click(screen.getByRole("button", { name: /créer la catégorie/i }));

    expect(onSoumettre).not.toHaveBeenCalled();
    expect(screen.getByText(/au moins 2 caractères/i)).toBeInTheDocument();
    expect(screen.getByText(/minuscules, chiffres et tirets/i)).toBeInTheDocument();
    expect(screen.getByText(/entier positif ou zéro/i)).toBeInTheDocument();
  });

  it("envoie la saisie de création avec le placement décidé hors formulaire", async () => {
    const utilisateur = userEvent.setup();
    const { onSoumettre } = afficher();

    await utilisateur.type(screen.getByRole("textbox", { name: /nom/i }), "Toiture");
    await utilisateur.click(screen.getByRole("button", { name: /créer la catégorie/i }));

    const premierAppel = onSoumettre.mock.calls[0];
    expect(premierAppel).toBeDefined();
    const saisie = premierAppel?.[0] as SaisieCreationCategorie;
    expect(saisie).toEqual({
      nom: "Toiture",
      slug: "toiture",
      description: null,
      ordre: 2,
      sectionId: SECTION_ID,
      parentId: null,
    });
  });

  it("en édition, n'emporte ni section ni parent : la place ne se change pas ici", async () => {
    const utilisateur = userEvent.setup();
    const { onSoumettre } = afficher({ mode: "edition" });

    await utilisateur.type(screen.getByRole("textbox", { name: /nom/i }), " bis");
    await utilisateur.click(screen.getByRole("button", { name: /enregistrer/i }));

    const premierAppel = onSoumettre.mock.calls[0];
    expect(premierAppel).toBeDefined();
    const saisie = premierAppel?.[0] as SaisieCategorie;
    expect(saisie).not.toHaveProperty("sectionId");
    expect(saisie).not.toHaveProperty("parentId");
  });
});
