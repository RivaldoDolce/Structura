import { useState } from "react";
import { Outlet, Route, Routes, useNavigate } from "react-router-dom";

import { CHEMIN_ADMIN } from "@/navigation/chemins";
import { AdminShell } from "@/components/shell/admin-shell";
import { EcranTableauDeBord } from "@/features/dashboard/tableau-de-bord";
import { EcranSections } from "@/features/sections/ecran-sections";
import { EcranSectionNouvelle } from "@/features/sections/ecran-section-nouvelle";
import { EcranSectionEdition } from "@/features/sections/ecran-section-edition";
import { EcranCategories, EcranCategoriesRacine } from "@/features/categories/ecran-categories";
import { EcranCategorieNouvelle } from "@/features/categories/ecran-categorie-nouvelle";
import { EcranCategorieEdition } from "@/features/categories/ecran-categorie-edition";
import { EcranMedias } from "@/features/medias/ecran-medias";
import { EcranContenus } from "@/features/contenus/ecran-contenus";
import { EcranContenuNouvelle } from "@/features/contenus/ecran-contenu-nouvelle";
import { EcranContenuEdition } from "@/features/contenus/ecran-contenu-edition";
import { EcranPortfolio } from "@/features/portfolio/ecran-portfolio";
import { EcranProjetNouveau } from "@/features/portfolio/ecran-projet-nouveau";
import { EcranProjetEdition } from "@/features/portfolio/ecran-projet-edition";
import { EcranPlans } from "@/features/plans/ecran-plans";
import { EcranPlanNouveau } from "@/features/plans/ecran-plan-nouveau";
import { EcranPlanEdition } from "@/features/plans/ecran-plan-edition";
import { EcranEbenisterie } from "@/features/ebenisterie/ecran-ebenisterie";
import { EcranProduitNouveau } from "@/features/ebenisterie/ecran-produit-nouveau";
import { EcranProduitEdition } from "@/features/ebenisterie/ecran-produit-edition";
import { EcranImmobilier } from "@/features/immobilier/ecran-immobilier";
import { EcranBienNouveau } from "@/features/immobilier/ecran-bien-nouveau";
import { EcranBienEdition } from "@/features/immobilier/ecran-bien-edition";
import { EcranLeads } from "@/features/leads/ecran-leads";
import { EcranLeadNouveau } from "@/features/leads/ecran-lead-nouveau";
import { EcranLeadEdition } from "@/features/leads/ecran-lead-edition";
import { EcranDevis } from "@/features/devis/ecran-devis";
import { EcranDevisNouveau } from "@/features/devis/ecran-devis-nouveau";
import { EcranDevisEdition } from "@/features/devis/ecran-devis-edition";
import { EcranCommandes } from "@/features/commerce/ecran-commandes";
import { EcranCommandeDetail } from "@/features/commerce/ecran-commande-detail";
import { EcranPaiements } from "@/features/commerce/ecran-paiements";
import { EcranChantiers } from "@/features/chantiers/ecran-chantiers";
import { EcranChantierDetail } from "@/features/chantiers/ecran-chantier-detail";
import { EcranUtilisateurs } from "@/features/utilisateurs/ecran-utilisateurs";
import { EcranUtilisateurDetail } from "@/features/utilisateurs/ecran-utilisateur-detail";
import { EcranActivite } from "@/features/activite/ecran-activite";
import { EcranParametres } from "@/features/parametres/ecran-parametres";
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
        <Route path="structure/sections/nouvelle" element={<EcranSectionNouvelle />} />
        <Route path="structure/sections/:sectionId" element={<EcranSectionEdition />} />
        <Route path="structure/categories" element={<EcranCategoriesRacine />} />
        <Route
          path="structure/sections/:sectionId/categories"
          element={<EcranCategories />}
        />
        <Route
          path="structure/sections/:sectionId/categories/nouvelle"
          element={<EcranCategorieNouvelle />}
        />
        <Route
          path="structure/sections/:sectionId/categories/:categorieId"
          element={<EcranCategorieEdition />}
        />
        <Route path="contenu/medias" element={<EcranMedias />} />
        <Route path="contenus" element={<EcranContenus />} />
        <Route path="contenus/nouvelle" element={<EcranContenuNouvelle />} />
        <Route path="contenus/:contenuId" element={<EcranContenuEdition />} />
        <Route path="contenu/portfolio" element={<EcranPortfolio />} />
        <Route path="contenu/portfolio/nouveau" element={<EcranProjetNouveau />} />
        <Route path="contenu/portfolio/:projetId" element={<EcranProjetEdition />} />
        <Route path="catalogue/plans" element={<EcranPlans />} />
        <Route path="catalogue/plans/nouveau" element={<EcranPlanNouveau />} />
        <Route path="catalogue/plans/:planId" element={<EcranPlanEdition />} />
        <Route path="catalogue/ebenisterie" element={<EcranEbenisterie />} />
        <Route path="catalogue/ebenisterie/nouveau" element={<EcranProduitNouveau />} />
        <Route path="catalogue/ebenisterie/:produitId" element={<EcranProduitEdition />} />
        <Route path="catalogue/immobilier" element={<EcranImmobilier />} />
        <Route path="catalogue/immobilier/nouveau" element={<EcranBienNouveau />} />
        <Route path="catalogue/immobilier/:bienId" element={<EcranBienEdition />} />
        <Route path="leads" element={<EcranLeads />} />
        <Route path="leads/nouveau" element={<EcranLeadNouveau />} />
        <Route path="leads/:leadId" element={<EcranLeadEdition />} />
        <Route path="devis" element={<EcranDevis />} />
        <Route path="devis/nouveau" element={<EcranDevisNouveau />} />
        <Route path="devis/:devisId" element={<EcranDevisEdition />} />
        <Route path="commandes" element={<EcranCommandes />} />
        <Route path="commandes/:commandeId" element={<EcranCommandeDetail />} />
        <Route path="paiements" element={<EcranPaiements />} />
        <Route path="chantiers" element={<EcranChantiers />} />
        <Route path="chantiers/:chantierId" element={<EcranChantierDetail />} />
        <Route path="systeme/utilisateurs" element={<EcranUtilisateurs />} />
        <Route
          path="systeme/utilisateurs/:utilisateurId"
          element={<EcranUtilisateurDetail />}
        />
        <Route path="systeme/activite" element={<EcranActivite />} />
        <Route path="systeme/parametres" element={<EcranParametres />} />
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
