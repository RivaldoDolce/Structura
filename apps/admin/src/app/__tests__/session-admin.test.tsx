import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FournisseurSession, useSessionCourante } from "../session-admin";
import { sessionPourRole } from "@/fixtures/session";

/**
 * Les écrans doivent décider ce qu'ils affichent **avant** de le demander au
 * serveur. Une session dans le contexte évite à chaque écran de refaire une
 * lecture, et garantit que deux écrans de la même page ne voient jamais deux
 * rôles différents.
 */
function EcranQuiLitLeRole() {
  const session = useSessionCourante();
  return <span>Rôle : {session.utilisateur.role}</span>;
}

describe("contexte de session", () => {
  it("transmet la session courante", () => {
    render(
      <FournisseurSession session={sessionPourRole("CHEF_DE_PROJET")}>
        <EcranQuiLitLeRole />
      </FournisseurSession>
    );
    expect(screen.getByText("Rôle : CHEF_DE_PROJET")).toBeInTheDocument();
  });

  it("échoue explicitement hors fournisseur", () => {
    // Un écran sans session afficherait des actions qu'il ne peut pas
    // justifier : mieux vaut un échec bruyant en test qu'un écran trompeur.
    expect(() => render(<EcranQuiLitLeRole />)).toThrow(/FournisseurSession/);
  });
});
