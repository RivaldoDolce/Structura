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

import { capacitesEbenisterie } from "./capacites";
import { chargerDonneesFormulaireProduit } from "./donnees-formulaire";
import { FormulaireProduit } from "./formulaire-produit";
import { valeursDepuisProduit, versSaisieProduit } from "./valeurs-formulaire-produit";

import type { DonneesFormulaireProduit } from "./donnees-formulaire";
import type { ValeursFormulaireProduit } from "./valeurs-formulaire-produit";
import type { ProduitEbenisterie } from "@/schemas/ebenisterie";

interface DonneesEdition extends DonneesFormulaireProduit {
  produit: ProduitEbenisterie | null;
}

/**
 * Édition d'un produit d'ébénisterie.
 *
 * Le chargement est gardé par `ebenisterie.read` : un produit archivé reste
 * consultable en lecture seule, même pour un rôle qui ne peut pas modifier.
 * L'édition proprement dite exige `ebenisterie.update`.
 *
 * Le retour conserve la requête d'origine : revenir d'une édition doit
 * retrouver la file qu'on venait de quitter, avec ses filtres et sa recherche.
 * Le contrat n'expose pas de lecture unitaire : la liste fait foi et porte déjà
 * le tri.
 */
export function EcranProduitEdition() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const location = useLocation();
  const { produitId = "" } = useParams();
  const [tentative, setTentative] = useState(0);

  const capacites = capacitesEbenisterie(session.utilisateur.role);

  const etat = useRessource<DonneesEdition>(
    () =>
      capacites.lire
        ? Promise.all([
            chargerDonneesFormulaireProduit(depot, capacites),
            depot.listProduitsEbenisterie(),
          ]).then(([donnees, produits]) => ({
            ...donnees,
            produit: produits.find((produit) => produit.id === produitId) ?? null,
          }))
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle n'a pas le droit de lire le catalogue d'ébénisterie."
            )
          ),
    [depot, capacites.lire, capacites.lireMedias, produitId, tentative]
  );

  const produit = etat.statut === "succes" ? etat.donnees.produit : null;

  /** En-tête de l'écran. */
  let titreEcran = capacites.modifier ? "Modifier le produit" : "Consulter le produit";
  let descriptionEcran = etat.statut === "chargement" ? "Lecture de la fiche." : "";

  if (etat.statut === "succes") {
    if (produit === null) {
      titreEcran = "Produit introuvable";
    } else if (produit.statut !== "ARCHIVE") {
      descriptionEcran = `« ${produit.reference} » — dernière modification le ${formatDate(produit.misAJourLe)}.`;
    }
  }

  /** Retour à la liste avec la requête d'origine, filtres compris. */
  function revenir(): void {
    naviguer({ pathname: cheminAdmin("/catalogue/ebenisterie"), search: location.search });
  }

  async function enregistrer(valeurs: ValeursFormulaireProduit): Promise<void> {
    if (produit === null || !capacites.modifier) {
      return;
    }

    await depot.updateProduitEbenisterie(produit.id, versSaisieProduit(valeurs));
    revenir();
  }

  return (
    <>
      <header className="mb-7">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
            {titreEcran}
          </h1>
          {produit !== null && produit.statut !== "ARCHIVE" ? (
            <BadgeStatut statut={produit.statut} />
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

      {etat.statut === "succes" && produit === null ? (
        <EtatVide
          titre="Aucun produit à cette adresse"
          message="Cette adresse ne correspond à aucun produit. Il a peut-être été supprimé, ou le lien est incomplet."
          action={
            <Bouton variante="secondaire" onClick={revenir}>
              Retour aux produits
            </Bouton>
          }
        />
      ) : null}

      {etat.statut === "succes" &&
      produit !== null &&
      produit.statut !== "ARCHIVE" &&
      !capacites.modifier ? (
        <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />
      ) : null}

      {etat.statut === "succes" &&
      produit !== null &&
      produit.statut !== "ARCHIVE" &&
      capacites.modifier ? (
        <FormulaireProduit
          key={produit.id}
          mode="edition"
          valeursInitiales={valeursDepuisProduit(produit)}
          medias={etat.donnees.medias}
          capacites={capacites}
          statutActuel={produit.statut}
          onEnregistrer={enregistrer}
          onAnnuler={revenir}
        />
      ) : null}
    </>
  );
}