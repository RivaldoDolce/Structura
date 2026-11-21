import { useMemo } from "react";

import { useNavigate, useSearchParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import {
  Annonce,
  EtatErreur,
  EtatInterdit,
  EtatVide,
  SqueletteListe,
} from "@/components/etat";
import { Bouton, Cartouche } from "@/components/ui";
import { filtrerProduits } from "@/domaine/ebenisterie";
import { cheminAdmin } from "@/navigation/chemins";
import { FILTRES_PRODUITS_VIDES } from "@/schemas/ebenisterie";

import { BarreFiltresProduits } from "./barre-filtres";
import { actionsLignePossibles } from "./capacites";
import { ecrireFiltresProduits, lireFiltresProduits } from "./filtres-url";
import { TableProduits } from "./table-produits";
import { useProduitsEcran } from "./use-produits-ecran";

import type { ActionsProduits, DonneesProduits } from "./use-produits-ecran";
import type { CapacitesEbenisterie } from "./capacites";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { FiltresProduits, ProduitEbenisterie } from "@/schemas/ebenisterie";
import type { MesureCartouche } from "@/components/ui";

export function EcranEbenisterie() {
  const depot = useDepot();
  const session = useSessionCourante();
  const role = session.utilisateur.role;
  const [parametres, setParametres] = useSearchParams();

  const { etat, produits, capacites, annonce, recharger, actions } =
    useProduitsEcran(depot, role);

  const requete = parametres.toString();
  const filtres = useMemo(() => lireFiltresProduits(requete), [requete]);
  const visibles = useMemo(() => filtrerProduits(produits, filtres), [
    produits,
    filtres,
  ]);

  function changerFiltres(nouveaux: FiltresProduits): void {
    setParametres(ecrireFiltresProduits(nouveaux), { replace: true });
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Ébénisterie
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Le catalogue des produits de l'atelier : référence technique, essence,
          dimensions, prix en FCFA et couverture. Un produit naît en brouillon ;
          il ne sera publiable qu'après enregistrement et choix d'une couverture.
        </p>
      </header>

      <Annonce
        texte={
          annonce ??
            (etat.statut === "chargement" ? "Chargement du catalogue" : "")
        }
      />

      <Contenu
        etat={etat}
        produits={produits}
        visibles={visibles}
        filtres={filtres}
        capacites={capacites}
        actions={actions}
        onChangementFiltres={changerFiltres}
        onRecharger={recharger}
      />
    </>
  );
}

interface ProprietesContenu {
  etat: EtatRessource<DonneesProduits>;
  produits: ProduitEbenisterie[];
  visibles: ProduitEbenisterie[];
  filtres: FiltresProduits;
  capacites: CapacitesEbenisterie;
  actions: ActionsProduits;
  onChangementFiltres: (filtres: FiltresProduits) => void;
  onRecharger: () => void;
}

function Contenu({
  etat,
  produits,
  visibles,
  filtres,
  capacites,
  actions,
  onChangementFiltres,
  onRecharger,
}: ProprietesContenu) {
  const naviguer = useNavigate();

  switch (etat.statut) {
    case "chargement":
      return <SqueletteListe />;

    case "erreur":
      return (
        <EtatErreur erreur={etat.erreur} relance={onRecharger} />
      );

    case "interdit":
      return <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />;

    case "succes":
      return (
        <div className="flex flex-col gap-4">
          <Cartouche
            reference="Ébénisterie"
            statut={libelleStatut(produits.length)}
            misAJour={dernierEcrit(produits)}
            mesures={mesuresDe(produits)}
            note="Le site public n'est pas branché : publier enregistre un statut, pas encore une page de catalogue."
          />

          {produits.length === 0 ? (
            <EtatVide
              titre="Aucun produit pour l'instant"
              message={
                "Le catalogue d'ébénisterie est vide. Créez un premier produit pour le proposer à la vente."
              }
              action={
                capacites.creer ? (
                  <Bouton
                    variante="primaire"
                    onClick={() =>
                      naviguer(cheminAdmin("/catalogue/ebenisterie/nouveau"))
                    }
                  >
                    Créer un produit
                  </Bouton>
                ) : undefined
              }
            />
          ) : (
            <>
              <BarreFiltresProduits
                filtres={filtres}
                resultats={visibles.length}
                total={produits.length}
                onChangement={onChangementFiltres}
              />

              {visibles.length === 0 ? (
                <EtatVide
                  titre="Aucun produit ne correspond à ces filtres"
                  message={
                    "D'autres produits existent. Réinitialisez les filtres pour les retrouver."
                  }
                  action={
                    <Bouton
                      variante="secondaire"
                      onClick={() => onChangementFiltres(FILTRES_PRODUITS_VIDES)}
                    >
                      Réinitialiser les filtres
                    </Bouton>
                  }
                />
              ) : (
                <TableProduits
                  produits={visibles}
                  medias={etat.donnees.medias}
                  capacites={capacites}
                  actions={actions}
                  colonneActions={actionsLignePossibles(capacites)}
                />
              )}
            </>
          )}
        </div>
      );
  }
}

function libelleStatut(total: number): string {
  if (total === 0) {
    return "Aucun produit";
  }
  return `${total} produit${total > 1 ? "s" : ""}`;
}

/** Dernière écriture du catalogue, ou absence assumée. */
function dernierEcrit(produits: ProduitEbenisterie[]): string | null {
  return produits.reduce<string | null>(
    (derniere, produit) =>
      derniere === null || produit.misAJourLe > derniere
        ? produit.misAJourLe
        : derniere,
    null
  );
}
/** Mesures du cartouche : ce que le catalogue contient vraiment. */
function mesuresDe(produits: ProduitEbenisterie[]): MesureCartouche[] {
  const compter = (statut: ProduitEbenisterie["statut"]) =>
    produits.filter((produit) => produit.statut === statut).length;
  const ventes = produits.reduce((total, produit) => total + produit.nbVentes, 0);

  return [
    { libelle: "Brouillons", valeur: String(compter("BROUILLON")) },
    { libelle: "Publiés", valeur: String(compter("PUBLIE")) },
    { libelle: "Archivés", valeur: String(compter("ARCHIVE")) },
    { libelle: "Ventes", valeur: String(ventes) },
  ];
}