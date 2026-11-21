import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatChargement, EtatErreur, EtatInterdit, EtatIntrouvable } from "@/components/etat";
import { Panneau } from "@/components/ui";
import { ordreSuivantCategorie } from "@/domaine/categories";
import { useRessource } from "@/hooks/use-ressource";
import { messageRefusAction } from "@/lib/message-erreur";
import { cheminAdmin } from "@/navigation/chemins";
import { ErreurRepository, normaliserErreur } from "@/repositories/erreur-repository";

import { capacitesCategories } from "./capacites";
import { cheminAncestres, lignesVisibles } from "./liste-categories";
import { FormulaireCategorie } from "./formulaire-categorie";
import { valeursViergesCategorie } from "./valeurs-formulaire-categorie";

import type { SaisieCreationCategorie } from "@/schemas/categorie";
import type { Categorie } from "@/schemas/categorie";

/**
 * Création d'une catégorie : toujours un brouillon, jamais une publication.
 *
 * Le parent vient de l'URL (`?parentId=`) — c'est l'arbre qui décide où la
 * catégorie naît, pas un champ du formulaire. L'ordre proposé est la fin de
 * la fratrie choisie. Un aperçu de l'arbre accompagne le formulaire : on ne
 * place jamais un contenu sans voir où il tombera.
 */
export function EcranCategorieNouvelle() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const { sectionId } = useParams<{ sectionId: string }>();
  const [recherche] = useSearchParams();
  const parentId = recherche.get("parentId");
  const capacites = capacitesCategories(session.utilisateur.role);
  const [erreurService, setErreurService] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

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

  if (!capacites.creer) return <EtatInterdit retour={retour} />;
  if (etatCategories.statut === "chargement" || etatSections.statut === "chargement") {
    return <EtatChargement libelle="Chargement de la section" />;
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
  if (parentId !== null && !categories.some((c) => c.id === parentId)) {
    return <EtatIntrouvable retour={retour} />;
  }

  const placement = {
    sectionId: section.id,
    parentId,
    libelleSection: section.nom,
    cheminParents: cheminAncestres(categories, parentId).map((c) => c.nom),
  };
  const initiales = valeursViergesCategorie(ordreSuivantCategorie(categories, parentId));

  async function creer(saisie: SaisieCreationCategorie): Promise<void> {
    setEnvoi(true);
    setErreurService(null);
    try {
      await depot.createCategorie(saisie);
      naviguer(cheminRetour, {
        replace: true,
        state: { annonce: `Catégorie « ${saisie.nom} » créée.` },
      });
    } catch (cause) {
      // Le conflit reste dans le formulaire, à côté du champ fautif :
      // quitter l'écran ferait perdre la saisie pour un motif réparable.
      setErreurService(messageRefusAction(normaliserErreur(cause)));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="flex max-w-5xl flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-encre text-xl font-semibold tracking-tight">Nouvelle catégorie</h1>
        <p className="text-encre-2 text-sm leading-relaxed">
          La catégorie naît en brouillon : la publication reste un geste délibéré depuis l'arbre.
        </p>
      </div>

      <FormulaireCategorie
        mode="creation"
        valeursInitiales={initiales}
        placement={placement}
        erreurService={erreurService}
        envoiEnCours={envoi}
        onSoumettre={(s) => void creer(s as SaisieCreationCategorie)}
        onAnnuler={retour}
      />

      <ApercuArbre categories={categories} parentId={parentId} />
    </div>
  );
}

/**
 * Aperçu de l'arbre de la section, en lecture seule.
 *
 * Le futur parent est marqué : l'opérateur voit d'où sa catégorie va
 * pendre avant de la créer, sans qu'aucune action de l'arbre ne détourne
 * de la saisie en cours.
 */
export function ApercuArbre({
  categories,
  parentId,
}: {
  categories: readonly Categorie[];
  parentId: string | null;
}) {
  if (categories.length === 0) {
    return null;
  }
  return (
    <Panneau titre="Aperçu de l'arbre de la section">
      <ul className="divide-ligne divide-y">
        {lignesVisibles(categories).map(({ categorie, profondeur }) => (
          <li
            key={categorie.id}
            className="flex items-center gap-2 py-1.5"
            style={{ paddingInlineStart: `${16 + profondeur * 20}px` }}
            aria-current={categorie.id === parentId ? "true" : undefined}
          >
            <span
              className={
                categorie.id === parentId
                  ? "text-encre text-sm font-medium"
                  : "text-encre-2 text-sm"
              }
            >
              {categorie.nom}
            </span>
          </li>
        ))}
      </ul>
    </Panneau>
  );
}
