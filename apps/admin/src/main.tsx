import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import "@/styles/admin.css";

import { FournisseurDepot } from "@/app/depot-admin";
import { RoutesAdmin } from "@/app/router";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

/**
 * Point d'entrée du back-office.
 *
 * Le dépôt est choisi ici et nulle part ailleurs : c'est la seule ligne à
 * modifier en Phase 6 pour passer du jeu de démonstration à l'API réelle.
 * Aucun écran ne connaît l'implémentation, aucun ne lit une fixture.
 *
 * Aucun rôle n'est imposé : le dépôt livre son compte nominal, Samuel Talla,
 * super administrateur. C'est le compte qui ouvre la console — il doit donc
 * voir la totalité des actions, et le cartouche de session les énumère.
 */
const racine = document.getElementById("root");
if (!racine) {
  throw new Error("Élément #root introuvable : le document est-il conforme ?");
}

createRoot(racine).render(
  <StrictMode>
    <FournisseurDepot depot={new MockAdminRepository()}>
      <BrowserRouter>
        <RoutesAdmin />
      </BrowserRouter>
    </FournisseurDepot>
  </StrictMode>
);
