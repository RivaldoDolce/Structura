import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatChargement, EtatErreur, EtatInterdit, EtatIntrouvable } from "@/components/etat";
import { Bouton, ConfirmationAction } from "@/components/ui";
import { useRessource } from "@/hooks/use-ressource";
import { messageRefusAction } from "@/lib/message-erreur";
import { cheminAdmin } from "@/navigation/chemins";
import { ErreurRepository, normaliserErreur } from "@/repositories/erreur-repository";

import { capacitesCategories } from "./capacites";
import { ApercuArbre } from "./ecran-categorie-nouvelle";
import { cheminAncestres } from "./liste-categories";
import { FormulaireCategorie } from "./formulaire-categorie";
import { valeursDepuisCategorie } from "./valeurs-formulaire-categorie";

import type { SaisieCategorie } from "@/schemas/categorie";

/**
 * Édition d'une catégorie : l'identité et rien d'autre.
 *
 * La place dans l'arbre ne se change pas ici — elle se choisit à la
 * création ou par déplacement depuis l'arbre. Quitter un formulaire modifié
 * se confirme : une frappe perdue par un clic distrait coûte plus cher
 * qu'une confirmation de trop.
 */
export function EcranCategorieEdition() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const { sectionId, categorieId } = useParams<{ sectionId: string; categorieId: string }>();
  const capacites = capacitesCategories(session.utilisateur.role);
  const [erreurService, setErreurService] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [modifie, setModifie] = useState(false);
  const [confirmerQuitter, setConfirmerQuitter] = useState(false);

  const etatCategories = useRessource(
    () =>
      sectionId
        ? depot.listCategories(sectionId)
        : Promise.reject(
            new ErreurRepository("NOT_FOUND", "Cette section n'existe pas ou n'est plus atteignable.")
          ),
    [depot, sectionId]
  );
  const etatSections = useRessource(() => depot.listSections(), [depot]);

  const section =
    etatSections.statut === "succes"
      ? etatSections.donnees.find((s) => s.id === sectionId)
      : undefined;
  const cheminRetour = cheminAdmin(`/structure/sections/${sectionId}/categories`);
  const retour = () => naviguer(cheminRetour);

  if (!capacites.modifier) return <EtatInterdit retour={retour} />;
  if (etatCategories.statut === "chargement" || etatSections.statut === "chargement") {
    return <EtatChargement libelle="Chargement de la catégorie" />;
  }
  if (etatCategories.statut === "interdit" || etatSections.statut === "interdit") {
    return <EtatInterdit retour={retour} />;
  }
  if (etatCategories.statut === "erreur") {
    return <EtatErreur erreur={etatCategories.erreur} relance={retour} />;
  }
  if (etatSections.statut === "erreur") {
    return <EtatErreur erreur={etatSections.erreur} relance={retour} />;
  }
  if (!section) return <EtatIntrouvable retour={() => naviguer(cheminAdmin("/structure/sections"))} />;

  const categories = etatCategories.donnees;
  const categorie = categories.find((c) => c.id === categorieId);
  if (!categorie) {
    return (
      <div className="flex max-w-5xl flex-col gap-5">
        <h1 className="text-encre text-xl font-semibold tracking-tight">Catégorie introuvable</h1>
        <p role="alert" className="text-danger text-sm">
          Cette catégorie n'existe pas ou n'est plus atteignable dans cette section.
        </p>
        <div>
          <Bouton variante="secondaire" onClick={retour}>
            Retour à l'arbre
          </Bouton>
        </div>
      </div>
    );
  }

  const idCategorieCible = categorie.id;
  const placement = {
    sectionId: section.id,
    parentId: categorie.parentId,
    libelleSection: section.nom,
    cheminParents: cheminAncestres(categories, categorie.parentId).map((c) => c.nom),
  };
  const initiales = valeursDepuisCategorie(categorie);

  async function enregistrer(saisie: SaisieCategorie): Promise<void> {
    setEnvoi(true);
    setErreurService(null);
    try {
      await depot.updateCategorie(idCategorieCible, saisie);
      naviguer(cheminRetour, {
        replace: true,
        state: { annonce: `Catégorie « ${saisie.nom} » enregistrée.` },
      });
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
          <h1 className="text-encre text-xl font-semibold tracking-tight">Modifier la catégorie</h1>
          <p className="text-encre-2 text-sm leading-relaxed">
            Identité et classement au sein de sa fratrie. Pour changer de place dans l'arbre,
            revenez à l'arbre et déplacez la ligne.
          </p>
        </div>
        <Bouton
          variante="secondaire"
          taille="petit"
          onClick={() => (modifie ? setConfirmerQuitter(true) : retour())}
        >
          Retour à l'arbre
        </Bouton>
      </div>

      <FormulaireCategorie
        mode="edition"
        valeursInitiales={initiales}
        placement={placement}
        erreurService={erreurService}
        envoiEnCours={envoi}
        onSoumettre={(s) => void enregistrer(s as SaisieCategorie)}
        onAnnuler={() => (modifie ? setConfirmerQuitter(true) : retour())}
        onModifier={() => setModifie(true)}
      />

      {confirmerQuitter ? (
        <ConfirmationAction
          titre="Quitter sans enregistrer ?"
          consequence="Vos modifications non enregistrées seront perdues."
          libelleConfirmer="Quitter sans enregistrer"
          ton="danger"
          onConfirmer={retour}
          onFermer={() => setConfirmerQuitter(false)}
        />
      ) : null}

      <ApercuArbre categories={categories} parentId={categorie.parentId} />
    </div>
  );
}
