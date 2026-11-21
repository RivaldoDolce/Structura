import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatChargement, EtatErreur, EtatInterdit, EtatIntrouvable, EtatVide } from "@/components/etat";
import { Bouton, Selecteur } from "@/components/ui";
import { useRessource } from "@/hooks/use-ressource";
import { cheminAdmin } from "@/navigation/chemins";

import { capacitesCategories } from "./capacites";
import { ArbreCategories } from "./arbre-categories";
import { lignesVisibles } from "./liste-categories";
import { useCategoriesEcran } from "./use-categories-ecran";

import type { CapacitesCategories } from "./capacites";
import type { ActionsCategories } from "./use-categories-ecran";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { Categorie } from "@/schemas/categorie";

/**
 * Écran « Catégories » — l'arbre des contenus d'une section (cahier §16).
 *
 * La lecture est gardée par `categories.read` : sans elle, un refus
 * s'affiche sans jamais appeler le service. Les états non-happy passent
 * avant le happy path, et une seule région « live » porte tous les
 * messages — chargement, confirmations d'action, refus — car deux régions
 * concurrentes se couperaient la parole au lecteur d'écran.
 *
 * L'annonce de création/édition voyage dans l'état de navigation : elle
 * est produite par l'écran de formulaire, consommée par l'arbre au retour,
 * sans second aller-retour au dépôt.
 */
export function EcranCategories() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const localisation = useLocation();
  const { sectionId } = useParams<{ sectionId: string }>();
  const capacites = capacitesCategories(session.utilisateur.role);
  const { etat, categories, annonce, recharger, actions } = useCategoriesEcran(
    depot,
    session.utilisateur.role,
    sectionId ?? null
  );
  const etatSections = useRessource(() => depot.listSections(), [depot]);
  const [annonceDepart] = useState(
    () => (localisation.state as { annonce?: string } | null)?.annonce ?? null
  );

  const section =
    etatSections.statut === "succes"
      ? etatSections.donnees.find((s) => s.id === sectionId)
      : undefined;

  if (!capacites.lire) {
    return <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />;
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-encre text-xl font-semibold tracking-tight">Catégories</h1>
          <p className="text-encre-2 max-w-2xl text-sm leading-relaxed">
            Arbre des contenus de la section — trois niveaux au maximum. La place choisie ici est
            celle du site public.
          </p>
        </div>
        {etatSections.statut === "succes" && etatSections.donnees.length > 0 ? (
          <div className="w-full max-w-64">
            <Selecteur
              id="categories-section-courante"
              label="Section"
              valeur={sectionId ?? ""}
              options={etatSections.donnees.map((s) => ({ valeur: s.id, libelle: s.nom }))}
              onChangement={(valeur) =>
                naviguer(cheminAdmin(`/structure/sections/${valeur}/categories`))
              }
            />
          </div>
        ) : null}
      </div>

      <Annonce
        texte={annonce ?? annonceDepart ?? (etat.statut === "chargement" ? "Chargement des catégories" : "")}
      />

      <Contenu
        etat={etat}
        categories={categories}
        sectionId={sectionId ?? ""}
        sectionManquante={etatSections.statut === "succes" && !section}
        capacites={capacites}
        actions={actions}
        onRecharger={recharger}
        onRetourSections={() => naviguer(cheminAdmin("/structure/sections"))}
        onCreerRacine={() =>
          naviguer(cheminAdmin(`/structure/sections/${sectionId}/categories/nouvelle`))
        }
      />
    </div>
  );
}

/**
 * Région d'annonce unique, toujours montée.
 *
 * Elle existe avant que le message n'arrive : une région live ajoutée au
 * moment du message n'est pas annoncée par les lecteurs d'écran. Elle réserve
 * sa hauteur pour ne pas déplacer l'arbre quand le texte apparaît.
 */
function Annonce({ texte }: { texte: string }) {
  return (
    <p
      role="status"
      aria-live="polite"
      className="text-encre-2 mb-4 min-h-5 text-sm text-pretty empty:mb-0"
    >
      {texte}
    </p>
  );
}

interface ProprietesContenu {
  etat: EtatRessource<Categorie[]>;
  categories: Categorie[];
  sectionId: string;
  sectionManquante: boolean;
  capacites: CapacitesCategories;
  actions: ActionsCategories;
  onRecharger: () => void;
  onRetourSections: () => void;
  onCreerRacine: () => void;
}

function Contenu({
  etat,
  categories,
  sectionId,
  sectionManquante,
  capacites,
  actions,
  onRecharger,
  onRetourSections,
  onCreerRacine,
}: ProprietesContenu) {
  switch (etat.statut) {
    case "chargement":
      return <SqueletteArbre />;
    case "erreur":
      return <EtatErreur erreur={etat.erreur} relance={onRecharger} />;
    case "interdit":
      return <EtatInterdit retour={onRetourSections} />;
    case "succes":
      if (sectionManquante) {
        return <EtatIntrouvable retour={onRetourSections} />;
      }
      return categories.length === 0 ? (
        <EtatVide
          titre="Aucune catégorie dans cette section"
          message="Les catégories découpent la section en rubriques publiées sur le site public. Créez la première pour commencer à structurer ses contenus."
          action={
            capacites.creer ? (
              <Bouton variante="primaire" onClick={onCreerRacine}>
                Créer la première catégorie
              </Bouton>
            ) : undefined
          }
        />
      ) : (
        <ArbreCategories
          sectionId={sectionId}
          categories={categories}
          lignes={lignesVisibles(categories)}
          capacites={capacites}
          actions={actions}
        />
      );
  }
}

/**
 * Squelette calé sur les lignes réelles de l'arbre.
 *
 * Un anneau tournant au centre de l'écran ferait disparaître la structure ;
 * ici, l'interface garde exactement la forme qu'elle aura une fois chargée.
 */
function SqueletteArbre() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-2">
      {Array.from({ length: 4 }, (_, rang) => (
        <div
          key={rang}
          className="bg-surface-2 h-11 animate-pulse rounded-lg"
          style={{ marginInlineStart: `${(rang % 3) * 24}px` }}
        />
      ))}
    </div>
  );
}

/**
 * Entrée globale « structure/catégories ».
 *
 * L'arbre vit toujours dans sa section : cette adresse ne fait que
 * rediriger vers la première section lue, ou invite à en créer une quand
 * le site n'en a encore aucune. Deux écrans pour un même contenu auraient
 * signifié deux vérités.
 */
export function EcranCategoriesRacine() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const capacites = capacitesCategories(session.utilisateur.role);
  const [tentative, setTentative] = useState(0);
  const etat = useRessource(() => depot.listSections(), [depot, tentative]);

  const premiere =
    etat.statut === "succes" ? etat.donnees.find((s) => s.supprimeLe === null) : undefined;

  useEffect(() => {
    if (premiere) {
      naviguer(cheminAdmin(`/structure/sections/${premiere.id}/categories`), { replace: true });
    }
  }, [premiere, naviguer]);

  if (!capacites.lire) {
    return <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />;
  }
  if (etat.statut === "chargement") {
    return <EtatChargement libelle="Chargement des sections" />;
  }
  if (etat.statut === "interdit") {
    return <EtatInterdit />;
  }
  if (etat.statut === "erreur") {
    return <EtatErreur erreur={etat.erreur} relance={() => setTentative((c) => c + 1)} />;
  }
  if (!premiere) {
    return (
      <EtatVide
        titre="Aucune section pour l'instant"
        message="Une arborescence de catégories vit toujours à l'intérieur d'une section. Créez d'abord la première section, puis revenez ici."
        action={
          <Bouton
            variante="secondaire"
            onClick={() => naviguer(cheminAdmin("/structure/sections/nouvelle"))}
          >
            Créer une section
          </Bouton>
        }
      />
    );
  }
  return <EtatChargement libelle="Ouverture de l'arbre des catégories" />;
}
