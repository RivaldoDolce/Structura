import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DEVIS_DEMO } from "@/fixtures/devis";
import { LEADS_DEMO } from "@/fixtures/leads";
import { MEDIAS_DEMO } from "@/fixtures/medias";

import { capacitesDevis } from "../capacites";
import { FormulaireDevis } from "../formulaire-devis";
import { valeursDepuisDevis, valeursDevisVierges } from "../valeurs-formulaire-devis";

import type { ValeursFormulaireDevis } from "../valeurs-formulaire-devis";
import type { StatutDevis } from "@/domaine/devis";

/**
 * Le formulaire tient quatre promesses : la référence suit le nom du client
 * tant qu'on ne l'a pas corrigée, choisir un lead ne remplit que les champs
 * vides, un devis clos n'est jamais proposé en édition, et l'historique n'est
 * pas un champ de saisie.
 */
function afficher(
  valeursInitiales: ValeursFormulaireDevis = valeursDevisVierges(),
  statutActuel: StatutDevis | null = null
) {
  const onEnregistrer = vi.fn(async (_valeurs: ValeursFormulaireDevis) => undefined);
  const onAnnuler = vi.fn();

  render(
    <FormulaireDevis
      mode={statutActuel === null ? "creation" : "edition"}
      valeursInitiales={valeursInitiales}
      leads={LEADS_DEMO}
      medias={MEDIAS_DEMO}
      capacites={capacitesDevis("ADMIN")}
      statutActuel={statutActuel}
      onEnregistrer={onEnregistrer}
      onAnnuler={onAnnuler}
    />
  );

  return { onEnregistrer, onAnnuler };
}

async function remplirBase() {
  await userEvent.type(
    screen.getByRole("textbox", { name: "Nom du client" }),
    "M. Diaw Bâtiment"
  );
  await userEvent.type(
    screen.getByRole("textbox", { name: "Montant estimé (FCFA)" }),
    "15000000"
  );
}

describe("FormulaireDevis", () => {
  it("dérive la référence du nom du client tant qu'elle n'est pas corrigée", async () => {
    afficher();

    await userEvent.type(
      screen.getByRole("textbox", { name: "Nom du client" }),
      "Diaw Bâtiment"
    );
    expect(screen.getByRole("textbox", { name: "Référence" })).toHaveValue(
      "DIAW-BATIMENT"
    );

    await userEvent.type(
      screen.getByRole("textbox", { name: "Référence" }),
      "-PAD"
    );
    await userEvent.type(
      screen.getByRole("textbox", { name: "Nom du client" }),
      " bis"
    );

    expect(screen.getByRole("textbox", { name: "Référence" })).toHaveValue(
      "DIAW-BATIMENT-PAD"
    );
  });

  it("fige la référence en édition", () => {
    const devis = DEVIS_DEMO[0]!;
    afficher(valeursDepuisDevis(devis), devis.statut);

    expect(screen.getByRole("textbox", { name: "Référence" })).toBeDisabled();
    expect(screen.getByText(/La référence est figée/)).toBeVisible();
  });

  it("préremplit les coordonnées vides depuis le lead choisi", async () => {
    afficher();
    const lead = LEADS_DEMO[0]!;

    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Lead associé" }),
      lead.id
    );

    expect(screen.getByRole("textbox", { name: "Nom du client" })).toHaveValue(lead.nom);
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue(lead.email);
    expect(screen.getByRole("textbox", { name: "Téléphone" })).toHaveValue(
      lead.telephone
    );
  });

  it("refuse d'enregistrer une saisie incomplète, sans appeler le service", async () => {
    const { onEnregistrer } = afficher();

    await userEvent.click(screen.getByRole("button", { name: "Créer le devis" }));

    expect(screen.getByText(/Référence invalide/)).toBeVisible();
    expect(screen.getByText(/Nom du client requis/)).toBeVisible();
    expect(onEnregistrer).not.toHaveBeenCalled();
  });

  it("transmet les valeurs saisies, montants et échéance compris", async () => {
    const { onEnregistrer } = afficher();
    await remplirBase();
    await userEvent.type(
      screen.getByRole("textbox", { name: "Montant final (FCFA)" }),
      "16500000"
    );
    await userEvent.type(screen.getByLabelText("Expiration"), "2026-12-31");

    await userEvent.click(screen.getByRole("button", { name: "Créer le devis" }));

    expect(onEnregistrer).toHaveBeenCalledTimes(1);
    const valeurs = onEnregistrer.mock.calls[0]![0];
    expect(valeurs.reference).toBe("M-DIAW-BATIMENT");
    expect(valeurs.montantEstime).toBe("15000000");
    expect(valeurs.montantFinal).toBe("16500000");
    expect(valeurs.expiration).toBe("2026-12-31");
  });

  it("affiche l'historique en lecture seule, jamais en champ", () => {
    const devis = DEVIS_DEMO[0]!;
    afficher(valeursDepuisDevis(devis), devis.statut);

    expect(screen.getByText("Historique")).toBeVisible();
    expect(screen.getByText(/Créé depuis le formulaire web/)).toBeVisible();
    expect(
      screen.queryByRole("textbox", { name: "Historique" })
    ).not.toBeInTheDocument();
  });
});
