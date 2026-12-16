import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DevisWizard } from "../devis-wizard";

const mockSoumission = vi.fn();

beforeEach(() => {
  window.localStorage.clear();
  mockSoumission.mockReset();
});

function sauvegardeEtape(donnees: Record<string, unknown>) {
  window.localStorage.setItem("devis-wizard", JSON.stringify(donnees));
}

describe("DevisWizard", () => {
  it("annonce la première étape et une progression au quart", () => {
    render(<DevisWizard onSubmit={mockSoumission} />);

    const progression = screen.getByRole("progressbar", { name: "Progression du devis" });
    expect(progression).toHaveAttribute("aria-valuenow", "25");
    expect(screen.getByRole("status")).toHaveTextContent(/étape 1 sur 4/i);
  });

  it("sélectionne un type de projet et le sauvegarde avant l'étape suivante", async () => {
    const utilisateur = userEvent.setup();
    render(<DevisWizard onSubmit={mockSoumission} />);

    await utilisateur.click(screen.getByRole("radio", { name: /construction neuve/i }));
    await utilisateur.click(screen.getByRole("button", { name: /suivant/i }));

    expect(screen.getByRole("status")).toHaveTextContent(/étape 2 sur 4/i);
    expect(window.localStorage.getItem("devis-wizard")).toContain(
      '"typeProjet":"construction-neuve"'
    );
  });

  it("signale une description trop courte au sortir du champ", async () => {
    const utilisateur = userEvent.setup();
    sauvegardeEtape({ typeProjet: "construction-neuve", etape: 1 });
    render(<DevisWizard onSubmit={mockSoumission} />);

    const description = screen.getByLabelText(/décrivez votre besoin/i);
    await utilisateur.click(description);
    await utilisateur.tab();

    expect(await screen.findByText(/10 caractères minimum/i)).toBeInTheDocument();

    await utilisateur.type(description, "Villa duplex de 200 m² à Odza.");
    await utilisateur.tab();
    expect(screen.queryByText(/10 caractères minimum/i)).not.toBeInTheDocument();
  });

  it("reprend une saisie interrompue avec téléphone requis et WhatsApp coché", async () => {
    sauvegardeEtape({
      typeProjet: "construction-neuve",
      description: "Villa duplex de 200 m² à Odza.",
      etape: 3,
    });
    render(<DevisWizard onSubmit={mockSoumission} />);

    expect(await screen.findByRole("status")).toHaveTextContent(/étape 4 sur 4/i);

    const nom = screen.getByLabelText(/^nom$/i);
    expect(nom).toBeRequired();
    const telephone = screen.getByLabelText(/téléphone/i);
    expect(telephone).toBeRequired();
    expect(telephone).toHaveAttribute("inputMode", "tel");
    expect(screen.getByLabelText(/email/i)).not.toBeRequired();
    expect(screen.getByRole("checkbox", { name: /whatsapp/i })).toBeChecked();
  });

  it("refuse un téléphone invalide puis accepte un numéro camerounais", async () => {
    const utilisateur = userEvent.setup();
    sauvegardeEtape({
      typeProjet: "construction-neuve",
      description: "Villa duplex de 200 m² à Odza.",
      etape: 3,
    });
    render(<DevisWizard onSubmit={mockSoumission} />);

    const telephone = await screen.findByLabelText(/téléphone/i);
    await utilisateur.type(telephone, "123");
    await utilisateur.tab();
    // L'aide permanente mentionne aussi « 9 chiffres » : on cible l'alerte d'erreur.
    expect(await screen.findByRole("alert")).toHaveTextContent(/9 chiffres/i);

    await utilisateur.clear(telephone);
    await utilisateur.type(telephone, "690123456");
    await utilisateur.tab();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("transmet la demande réelle et affiche la référence du serveur", async () => {
    const utilisateur = userEvent.setup();
    mockSoumission.mockResolvedValue({ ok: true, reference: "DV-202601-ABCDEFGH" });
    sauvegardeEtape({
      typeProjet: "construction-neuve",
      nom: "Awa Ngo Bassong",
      description: "Villa duplex de 200 m² à Odza.",
      telephone: "690123456",
      whatsapp: true,
      etape: 3,
    });
    render(<DevisWizard onSubmit={mockSoumission} />);

    await utilisateur.click(await screen.findByRole("button", { name: /envoyer/i }));

    expect(mockSoumission).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "INGENIERIE",
        nom: "Awa Ngo Bassong",
        telephone: "690123456",
        details: {
          typeProjet: "construction-neuve",
          whatsapp: true,
          pieces: [],
          fraisDemande: 25_000,
        },
      }),
      expect.stringMatching(/^[0-9a-f-]{36}$/)
    );
    expect(await screen.findByText("DV-202601-ABCDEFGH")).toBeInTheDocument();
    expect(await screen.findByText(/sous 24 h ouvrées/i)).toBeInTheDocument();
  });

  it("reste sur le formulaire et affiche l'erreur du serveur", async () => {
    const utilisateur = userEvent.setup();
    mockSoumission.mockResolvedValue({
      ok: false,
      message: "Trop de demandes. Réessayez dans quelques minutes.",
    });
    sauvegardeEtape({
      typeProjet: "construction-neuve",
      nom: "Awa Ngo Bassong",
      description: "Villa duplex de 200 m² à Odza.",
      telephone: "690123456",
      whatsapp: true,
      etape: 3,
    });
    render(<DevisWizard onSubmit={mockSoumission} />);

    await utilisateur.click(await screen.findByRole("button", { name: /envoyer/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/trop de demandes/i);
    expect(screen.getByRole("button", { name: /envoyer/i })).toBeEnabled();
    expect(screen.queryByText(/référence :/i)).not.toBeInTheDocument();
  });

  it("exige un nom avant tout appel réseau", async () => {
    const utilisateur = userEvent.setup();
    sauvegardeEtape({
      typeProjet: "construction-neuve",
      description: "Villa duplex de 200 m² à Odza.",
      telephone: "690123456",
      whatsapp: true,
      etape: 3,
    });
    render(<DevisWizard onSubmit={mockSoumission} />);

    await utilisateur.click(await screen.findByRole("button", { name: /envoyer/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/nom/i);
    expect(mockSoumission).not.toHaveBeenCalled();
  });

  it("dépose des pièces et les transmet avec la demande", async () => {
    const utilisateur = userEvent.setup();
    const fetchReseau = vi.fn(async (_chemin: RequestInfo | URL) =>
      Response.json({
        ok: true,
        data: {
          piece: { id: "b2c3d4e5-6f7a-4b8c-9d0e-1f2a3b4c5d66", nom: "plan.pdf", taille: 1024 },
        },
      })
    );
    vi.stubGlobal("fetch", fetchReseau);
    mockSoumission.mockResolvedValue({ ok: true, reference: "DV-202601-ABCDEFGH" });
    sauvegardeEtape({
      typeProjet: "construction-neuve",
      description: "Villa duplex de 200 m² à Odza.",
      etape: 1,
    });
    render(<DevisWizard onSubmit={mockSoumission} />);

    // Sous jsdom, les lames sortantes restent montées : le bouton actif est
    // toujours le dernier rendu.
    const boutonSuivant = async () => {
      const boutons = await screen.findAllByRole("button", { name: /suivant/i });
      return boutons.at(-1)!;
    };

    // Passage de l'étape Besoin à l'étape Pièces jointes.
    const description = screen.getByLabelText(/décrivez votre besoin/i);
    await utilisateur.type(description, "Villa duplex de 200 m² à Odza.");
    await utilisateur.click(await boutonSuivant());

    expect(screen.getByText(/frais de dossier/i)).toBeInTheDocument();
    expect(screen.getByText(/25\s?000 FCFA/i)).toBeInTheDocument();

    const fichier = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "plan.pdf", {
      type: "application/pdf",
    });
    const depot = screen.getByLabelText(/vos pièces/i);
    await utilisateur.upload(depot, fichier);

    expect(await screen.findByText("plan.pdf")).toBeInTheDocument();
    await utilisateur.click(await boutonSuivant());
    await utilisateur.type(await screen.findByLabelText(/^nom$/i), "Awa Ngo Bassong");
    await utilisateur.type(screen.getByLabelText(/téléphone/i), "690123456");
    await utilisateur.click(screen.getByRole("button", { name: /envoyer/i }));

    expect(mockSoumission).toHaveBeenCalledWith(
      expect.objectContaining({
        details: expect.objectContaining({
          pieces: ["b2c3d4e5-6f7a-4b8c-9d0e-1f2a3b4c5d66"],
          fraisDemande: 25_000,
        }),
      }),
      expect.any(String)
    );
    vi.unstubAllGlobals();
  });

  it("conserve la sélection en revenant en arrière", async () => {
    const utilisateur = userEvent.setup();
    sauvegardeEtape({ typeProjet: "renovation", etape: 1 });
    render(<DevisWizard onSubmit={mockSoumission} />);

    await utilisateur.click(await screen.findByRole("button", { name: /retour/i }));

    expect(screen.getByRole("status")).toHaveTextContent(/étape 1 sur 4/i);
    expect(screen.getByRole("radio", { name: /rénovation/i })).toHaveAttribute(
      "data-selected",
      "true"
    );
  });
});
