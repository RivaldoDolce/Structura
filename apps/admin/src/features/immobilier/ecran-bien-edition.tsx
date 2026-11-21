import { useState } from "react";

import { useLocation, useNavigate, useParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatErreur, EtatInterdit, EtatVide, SqueletteFormulaire } from "@/components/etat";
import { BadgeStatut, Bouton } from "@/components/ui";
import { formatDate } from "@/lib/formatage";
import { useRessource } from "@/hooks/use-ressource";
import { cheminAdmin } from "@/navigation/chemins";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { capacitesImmobilier } from "./capacites";
import { chargerDonneesFormulaireBien } from "./donnees-formulaire";
import { FicheBienArchivee } from "./fiche-bien-archivee";
import { FormulaireBien } from "./formulaire-bien";
import { valeursDepuisBien, versSaisieBien } from "./valeurs-formulaire-bien";

import type { DonneesFormulaireBien } from "./donnees-formulaire";
import type { ValeursFormulaireBien } from "./valeurs-formulaire-bien";
import type { BienImmobilier } from "@/schemas/immobilier";

interface DonneesEdition extends DonneesFormulaireBien {
  bien: BienImmobilier | null;
}

export function EcranBienEdition() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const location = useLocation();
  const { bienId = "" } = useParams();
  const [tentative, setTentative] = useState(0);

  const capacites = capacitesImmobilier(session.utilisateur.role);

  const etat = useRessource<DonneesEdition>(
    () =>
      capacites.lire
        ? Promise.all([
            chargerDonneesFormulaireBien(depot, capacites),
            depot.listBiensImmobilier(),
          ]).then(([donnees, biens]) => ({
            ...donnees,
            bien: biens.find((bien) => bien.id === bienId) ?? null,
          }))
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle n'a pas le droit de lire les biens immobiliers."
            )
          ),
    [depot, capacites.lire, capacites.lireMedias, bienId, tentative]
  );

  const bien = etat.statut === "succes" ? etat.donnees.bien : null;

  let titreEcran = capacites.modifier ? "Modifier le bien" : "Consulter le bien";
  let descriptionEcran = etat.statut === "chargement" ? "Lecture de la fiche." : "";

  if (etat.statut === "succes") {
    if (bien === null) {
      titreEcran = "Bien introuvable";
    } else if (bien.statut === "ARCHIVE") {
      descriptionEcran = `« ${bien.reference} » — archivé le ${formatDate(bien.supprimeLe)}.`;
    } else {
      descriptionEcran = `« ${bien.reference} » — dernière modification le ${formatDate(bien.misAJourLe)}.`;
    }
  }

  function revenir(): void {
    naviguer({ pathname: cheminAdmin("/catalogue/immobilier"), search: location.search });
  }

  async function enregistrer(valeurs: ValeursFormulaireBien): Promise<void> {
    if (bien === null || !capacites.modifier) {
      return;
    }

    await depot.updateBienImmobilier(bien.id, versSaisieBien(valeurs));
    revenir();
  }

  return (
    <>
      <header className="mb-7">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
            {titreEcran}
          </h1>
          {bien !== null && bien.statut !== "ARCHIVE" ? (
            <BadgeStatut statut={bien.statut} />
          ) : null}
        </div>
        <p className="text-encre-2 mt-1 min-h-5 text-sm text-pretty">
          {descriptionEcran}
        </p>
      </header>

      <p
        role="status"
        aria-live="polite"
        className="text-encre-2 mb-4 min-h-5 text-sm text-pretty empty:mb-0"
      >
        {etat.statut === "chargement" ? "Chargement du formulaire" : ""}
      </p>

      {etat.statut === "chargement" ? <SqueletteFormulaire /> : null}

      {etat.statut === "erreur" ? (
        <EtatErreur
          erreur={etat.erreur}
          relance={() => setTentative((compteur) => compteur + 1)}
        />
      ) : null}

      {etat.statut === "interdit" ? (
        <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />
      ) : null}

      {etat.statut === "succes" && bien === null ? (
        <EtatVide
          titre="Aucun bien à cette adresse"
          message="Cette adresse ne correspond à aucun bien. Il a peut-être été supprimé, ou le lien est incomplet."
          action={
            <Bouton variante="secondaire" onClick={revenir}>
              Retour aux biens
            </Bouton>
          }
        />
      ) : null}

      {etat.statut === "succes" && bien !== null && bien.statut === "ARCHIVE" ? (
        <FicheBienArchivee
          bien={bien}
          medias={etat.donnees.medias}
          onRetour={revenir}
        />
      ) : null}

      {etat.statut === "succes" &&
      bien !== null &&
      bien.statut !== "ARCHIVE" &&
      !capacites.modifier ? (
        <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />
      ) : null}

      {etat.statut === "succes" &&
      bien !== null &&
      bien.statut !== "ARCHIVE" &&
      capacites.modifier ? (
        <FormulaireBien
          key={bien.id}
          mode="edition"
          valeursInitiales={valeursDepuisBien(bien)}
          medias={etat.donnees.medias}
          capacites={capacites}
          statutActuel={bien.statut}
          onEnregistrer={enregistrer}
          onAnnuler={revenir}
        />
      ) : null}
    </>
  );
}
