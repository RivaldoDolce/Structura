import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { Bouton } from "@/components/ui";
import { EtatChargement, EtatInterdit, EtatIntrouvable } from "@/components/etat";
import { useRessource } from "@/hooks/use-ressource";
import { messageRefusAction } from "@/lib/message-erreur";
import { normaliserErreur } from "@/repositories/erreur-repository";
import { capacitesSections } from "./capacites";
import { FormulaireSection } from "./formulaire-section";
import { valeursDepuisSection } from "./valeurs-formulaire-section";
/**
 * Edition d'une section : lecture via la liste, code fige affiche.
 * Quitter avec des modifications non enregistrees demande confirmation :
 * perdre un texte long sur un retour involontaire n'est pas reparable.
 */
export function EcranSectionEdition() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const { sectionId } = useParams<{ sectionId: string }>();
  const capacites = capacitesSections(session.utilisateur.role);
  const [modifie, setModifie] = useState(false);
  const [confirmer, setConfirmer] = useState(false);
  const [erreurService, setErreurService] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const etat = useRessource<SectionMetier[]>(() => depot.listSections(), [depot]);

  if (!capacites.modifier) return <EtatInterdit />;
  if (etat.statut === "chargement") {
    return <EtatChargement libelle="Chargement de la section" />;
  }
  if (etat.statut === "interdit") return <EtatInterdit />;
  if (etat.statut === "erreur") {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="text-encre text-xl font-semibold tracking-tight">Modifier la section</h1>
        <p role="alert" className="text-danger text-sm">
          {etat.erreur.message}
        </p>
      </div>
    );
  }

  const section = etat.donnees.find((c) => c.id === sectionId);
  if (!section) {
    return <EtatIntrouvable retour={() => naviguer(cheminListe())} />;
  }

  const retour = () => naviguer(cheminListe());
  const demanderRetour = () => {
    if (modifie) setConfirmer(true);
    else retour();
  };

  async function enregistrer(saisie: SaisieSection): Promise<void> {
    if (!sectionId) return;
    setEnvoi(true);
    setErreurService(null);
    try {
      await depot.updateSection(sectionId, saisie);
      retour();
    } catch (cause) {
      setErreurService(messageRefusAction(normaliserErreur(cause)));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="flex max-w-5xl flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-encre text-xl font-semibold tracking-tight">Modifier la section</h1>
          <p className="text-encre-2 text-sm leading-relaxed">
            {section.nom} — l&apos;identifiant technique reste figé dans le formulaire.
          </p>
        </div>
        <Bouton variante="secondaire" taille="petit" onClick={demanderRetour}>
          Retour à la liste
        </Bouton>
      </div>
      <FormulaireSection
        mode="edition"
        valeursInitiales={valeursDepuisSection(section)}
        codeFige={section.code}
        erreurService={erreurService}
        envoiEnCours={envoi}
        onSoumettre={(s) => void enregistrer(s as SaisieSection)}
        onAnnuler={demanderRetour}
        onModifier={() => setModifie(true)}
      />
      {confirmer ? (
        <Dialog.Root
          open
          onOpenChange={(o) => {
            if (!o) setConfirmer(false);
          }}
        >
          <Dialog.Portal>
            <Dialog.Overlay className="bg-overlay fixed inset-0 z-40" />
            <Dialog.Content className="border-ligne bg-surface fixed top-1/2 left-1/2 z-50 w-[min(26rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-lg border p-5">
              <Dialog.Title className="text-encre text-base font-semibold tracking-tight">
                Quitter sans enregistrer ?
              </Dialog.Title>
              <Dialog.Description className="text-encre-2 mt-2 text-sm leading-relaxed">
                Vos modifications non enregistrées seront perdues.
              </Dialog.Description>
              <div className="mt-5 flex justify-end gap-2">
                <Bouton variante="secondaire" onClick={() => setConfirmer(false)}>
                  Rester sur la page
                </Bouton>
                <Bouton variante="primaire" onClick={retour}>
                  Quitter sans enregistrer
                </Bouton>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      ) : null}
    </div>
  );
}

function cheminListe(): string {
  return `${CHEMIN_ADMIN}/structure/sections`;
}

import { CHEMIN_ADMIN } from "@/navigation/chemins";
import type { SaisieSection, SectionMetier } from "@/schemas/section";
