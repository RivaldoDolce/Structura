import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatChargement, EtatInterdit } from "@/components/etat";
import { useRessource } from "@/hooks/use-ressource";
import { ordreSuivant } from "@/domaine/sections";
import { normaliserErreur } from "@/repositories/erreur-repository";
import { messageRefusAction } from "@/lib/message-erreur";
import { capacitesSections } from "./capacites";
import { FormulaireSection } from "./formulaire-section";
import { valeursVierges } from "./valeurs-formulaire-section";
import { CHEMIN_ADMIN } from "@/navigation/chemins";
/**
 * Creation d'une section : toujours un brouillon, jamais une publication.
 * L'ordre est propose en fin de file depuis la liste lue, le refus de
 * lecture vient du role sans appeler le service, et le conflit d'unicite
 * reste affiche dans le formulaire au lieu de fermer l'ecran.
 */
export function EcranSectionNouvelle() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const capacites = capacitesSections(session.utilisateur.role);
  const [erreurService, setErreurService] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const etat = useRessource<SectionMetier[]>(() => depot.listSections(), [depot]);

  if (!capacites.creer) return <EtatInterdit />;
  if (etat.statut === "chargement") {
    return <EtatChargement libelle="Chargement des sections" />;
  }
  if (etat.statut === "interdit") return <EtatInterdit />;
  if (etat.statut === "erreur") {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="text-encre text-xl font-semibold tracking-tight">Nouvelle section</h1>
        <p role="alert" className="text-danger text-sm">
          {etat.erreur.message}
        </p>
      </div>
    );
  }

  const initiales = valeursVierges(ordreSuivant(etat.donnees));
  const retour = () => naviguer(cheminListe());

  async function creer(saisie: SaisieCreationSection): Promise<void> {
    setEnvoi(true);
    setErreurService(null);
    try {
      await depot.createSection(saisie);
      retour();
    } catch (cause) {
      setErreurService(messageRefusAction(normaliserErreur(cause)));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="flex max-w-5xl flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-encre text-xl font-semibold tracking-tight">Nouvelle section</h1>
        <p className="text-encre-2 text-sm leading-relaxed">
          Une section structure le site public. Elle nait en brouillon : la publication reste un
          geste delibere depuis la liste.
        </p>
      </div>
      <FormulaireSection
        mode="creation"
        valeursInitiales={initiales}
        erreurService={erreurService}
        envoiEnCours={envoi}
        onSoumettre={(s) => void creer(s as SaisieCreationSection)}
        onAnnuler={retour}
      />
    </div>
  );
}

function cheminListe(): string {
  return `${CHEMIN_ADMIN}/structure/sections`;
}

import type { SaisieCreationSection, SectionMetier } from "@/schemas/section";
