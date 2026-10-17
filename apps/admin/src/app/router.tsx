import { useState } from "react";
import { Outlet, Route, Routes, useNavigate } from "react-router-dom";

import { CHEMIN_ADMIN } from "@/navigation/chemins";
import { AdminShell } from "@/components/shell/admin-shell";
import { EcranTableauDeBord } from "@/features/dashboard/tableau-de-bord";
import { EcranSections } from "@/features/sections/ecran-sections";
import {
  EtatChargement,
  EtatErreur,
  EtatInterdit,
  EtatIntrouvable,
  EtatVide,
} from "@/components/etat";
import { Bouton } from "@/components/ui";
import { useSession } from "@/hooks/use-session";

import { useDepot } from "./depot-admin";
import { FournisseurSession } from "./session-admin";

import type { SessionAdmin } from "@/schemas/admin";

/**
 * Routage du back-office.
 *
 * Trois chemins, trois décisions : le chemin de l'application, celui d'un
 * module annoncé mais pas encore livré, et celui d'une adresse inconnue.
 * Aucune des trois ne rend d'écran vide — un back-office qui affiche du vide
 * apprend à l'opérateur à se méfier de l'interface.
 */
export function RoutesAdmin() {
  return (
    <Routes>
      <Route path={CHEMIN_ADMIN} element={<Application />}>
        <Route index element={<EcranTableauDeBord />} />
        <Route path="structure/sections" element={<EcranSections />} />
        <Route path="*" element={<EcranEnPreparation />} />
      </Route>
      <Route path="*" element={<PageHorsBackOffice />} />
    </Routes>
  );
}

/**
 * Garde de session.
 *
 * Sans session, aucun écran ne s'ouvre : on ne devine pas les droits. Les
 * états de chargement, d'erreur et de refus sont écrits une fois pour toutes
 * ici plutôt qu'à chaque écran, pour qu'ils ne divergent jamais.
 */
function Application() {
  const depot = useDepot();
  const [tentative, setTentative] = useState(0);
  const etat = useSession(depot, tentative);

  if (etat.statut === "chargement") {
    return <EtatChargement libelle="Chargement de la session" />;
  }
  if (etat.statut === "erreur") {
    return (
      <EtatErreur erreur={etat.erreur} relance={() => setTentative((compteur) => compteur + 1)} />
    );
  }
  if (etat.statut === "interdit") {
    return <EtatInterdit />;
  }
  return <Shell session={etat.donnees} />;
}

/**
 * Coquille de l'application.
 *
 * La session validée est posée dans un contexte : chaque écran décide ainsi
 * de ce qu'il affiche (permissions, capacités) sans refaire la lecture, et
 * deux écrans d'une même page ne peuvent pas voir deux rôles différents.
 */
function Shell({ session }: { session: SessionAdmin }) {
  return (
    <FournisseurSession session={session}>
      <AdminShell session={session}>
        <Outlet />
      </AdminShell>
    </FournisseurSession>
  );
}

/**
 * Module listé dans la navigation mais pas encore livré.
 *
 * L'écran le dit franchement et renvoie au tableau de bord. Un module
 * « bientôt » qui mène à une page blanche ferait croire à une panne.
 */
function EcranEnPreparation() {
  const naviguer = useNavigate();
  return (
    <EtatVide
      titre="Écran en préparation"
      message="Ce module fait partie de l'architecture du back-office, mais son écran n'est pas encore livré."
      action={
        <Bouton variante="secondaire" onClick={() => naviguer(CHEMIN_ADMIN)}>
          Retour au tableau de bord
        </Bouton>
      }
    />
  );
}

/** Adresse hors back-office : 404 sans le chrome, donc sans navigation inutile. */
function PageHorsBackOffice() {
  const naviguer = useNavigate();
  return <EtatIntrouvable retour={() => naviguer(CHEMIN_ADMIN)} />;
}
