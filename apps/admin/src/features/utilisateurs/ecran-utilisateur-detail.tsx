import { ArrowLeft } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import {
  Annonce,
  EtatErreur,
  EtatInterdit,
  EtatVide,
  SqueletteFormulaire,
} from "@/components/etat";
import { Bouton, Panneau } from "@/components/ui";
import { nomComplet } from "@/domaine/utilisateurs";
import { formatDate, formatDateHeure, initiales } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

import { BadgeRole } from "./badge-role";
import { BadgeStatutUtilisateur } from "./badge-statut-utilisateur";
import { FormulaireIdentite } from "./formulaire-identite";
import { PanneauAcces } from "./panneau-acces";
import { PanneauRole } from "./panneau-role";
import { useUtilisateurDetail } from "./use-utilisateur-detail";

import type { ReactNode } from "react";
import type { CapacitesUtilisateurs } from "./capacites";
import type { ActeurUtilisateurs } from "@/domaine/utilisateurs";
import type { UtilisateurGestion } from "@/schemas/utilisateurs";

/**
 * Fiche d'un compte (cahier §28).
 *
 * Elle réunit les trois gestes du lot — identité, rôle, accès — et rappelle
 * pourquoi un geste est absent. Un bouton manquant sans explication se lit
 * comme un bug ; une phrase qui nomme l'autorité manquante se lit comme une
 * règle.
 */
export function EcranUtilisateurDetail() {
  const { utilisateurId } = useParams<{ utilisateurId: string }>();

  return (
    <FicheUtilisateur
      key={utilisateurId ?? ""}
      utilisateurId={utilisateurId ?? ""}
    />
  );
}

/** Corps de la fiche, remonté quand l'identifiant de la route change. */
function FicheUtilisateur({ utilisateurId }: { utilisateurId: string }) {
  const depot = useDepot();
  const session = useSessionCourante();
  const { etat, utilisateur, capacites, annonce, recharger, actions } =
    useUtilisateurDetail(depot, session.utilisateur, utilisateurId);

  return (
    <>
      <Link
        to={cheminAdmin("/systeme/utilisateurs")}
        className="text-encre-2 hover:text-encre mb-4 inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
      >
        <ArrowLeft className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
        Tous les utilisateurs
      </Link>

      <Annonce
        texte={
          annonce ??
          (etat.statut === "chargement" ? "Chargement de la fiche utilisateur" : "")
        }
      />

      {utilisateur ? (
        <Entete utilisateur={utilisateur} />
      ) : (
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Utilisateur
        </h1>
      )}

      <div className="mt-6">
        <Contenu
          etat={etat}
          utilisateur={utilisateur}
          capacites={capacites}
          acteur={session.utilisateur}
          onRecharger={recharger}
          onModifierIdentite={actions.modifierIdentite}
          onChangerRole={actions.changerRole}
          onRevoquer={actions.revoquer}
          onReactiver={actions.reactiver}
        />
      </div>
    </>
  );
}

function Entete({ utilisateur }: { utilisateur: UtilisateurGestion }) {
  return (
    <header className="flex flex-wrap items-center gap-4">
      <span
        aria-hidden="true"
        className="bg-surface-2 text-encre-2 flex size-14 shrink-0 items-center justify-center rounded-full text-base font-semibold tracking-wide"
      >
        {initiales(utilisateur.prenom, utilisateur.nom)}
      </span>
      <div className="min-w-0">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          {nomComplet(utilisateur)}
        </h1>
        <p className="text-encre-2 mt-0.5 truncate text-sm">{utilisateur.email}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
        <BadgeRole role={utilisateur.role} />
        <BadgeStatutUtilisateur statut={utilisateur.statut} />
      </div>
    </header>
  );
}

interface ProprietesContenu {
  etat: ReturnType<typeof useUtilisateurDetail>["etat"];
  utilisateur: UtilisateurGestion | null;
  capacites: CapacitesUtilisateurs;
  acteur: ActeurUtilisateurs;
  onRecharger: () => void;
  onModifierIdentite: ReturnType<typeof useUtilisateurDetail>["actions"]["modifierIdentite"];
  onChangerRole: ReturnType<typeof useUtilisateurDetail>["actions"]["changerRole"];
  onRevoquer: ReturnType<typeof useUtilisateurDetail>["actions"]["revoquer"];
  onReactiver: ReturnType<typeof useUtilisateurDetail>["actions"]["reactiver"];
}

function Contenu({
  etat,
  utilisateur,
  capacites,
  acteur,
  onRecharger,
  onModifierIdentite,
  onChangerRole,
  onRevoquer,
  onReactiver,
}: ProprietesContenu) {
  const naviguer = useNavigate();

  switch (etat.statut) {
    case "chargement":
      return <SqueletteFormulaire />;
    case "erreur":
      return <EtatErreur erreur={etat.erreur} relance={onRecharger} />;
    case "interdit":
      return <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />;
    case "succes":
      if (utilisateur === null) {
        return (
          <EtatVide
            titre="Utilisateur introuvable"
            message="Ce compte n’existe pas ou a été supprimé. L’annuaire reste la seule source des comptes actifs."
            action={
              <Bouton
                variante="secondaire"
                onClick={() => naviguer(cheminAdmin("/systeme/utilisateurs"))}
              >
                Retour à l’annuaire
              </Bouton>
            }
          />
        );
      }

      return (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <Panneau titre="Identité">
            <div className="p-5">
              {capacites.peutModifierIdentite(utilisateur) ? (
                <FormulaireIdentite
                  key={utilisateur.id}
                  utilisateur={utilisateur}
                  onEnregistrer={onModifierIdentite}
                />
              ) : (
                <IdentiteLecture seule={utilisateur} />
              )}
            </div>
          </Panneau>

          <div className="flex flex-col gap-4">
            <Panneau titre="Rôle">
              {capacites.peutChangerRole(utilisateur) ? (
                <PanneauRole
                  key={`${utilisateur.id}-${utilisateur.role}`}
                  utilisateur={utilisateur}
                  capacites={capacites}
                  onChanger={onChangerRole}
                />
              ) : (
                <p className="text-encre-2 p-5 text-sm leading-relaxed text-pretty">
                  {raisonRoleNonModifiable(utilisateur, capacites, acteur)}
                </p>
              )}
            </Panneau>

            <Panneau titre="Accès">
              {capacites.modifier ? (
                <PanneauAcces
                  utilisateur={utilisateur}
                  capacites={capacites}
                  onRevoquer={onRevoquer}
                  onReactiver={onReactiver}
                />
              ) : (
                <p className="text-encre-2 p-5 text-sm leading-relaxed text-pretty">
                  Votre rôle ne permet pas de modifier l’accès de ce compte.
                </p>
              )}
            </Panneau>

            <Panneau titre="Repères">
              <dl className="divide-ligne divide-y">
                <Ligne libelle="Dernière connexion">
                  {utilisateur.derniereConnexion === null
                    ? "Jamais connecté"
                    : formatDateHeure(utilisateur.derniereConnexion)}
                </Ligne>
                <Ligne libelle="Adresse vérifiée le">
                  {utilisateur.emailVerifieLe === null
                    ? "En attente de vérification"
                    : formatDate(utilisateur.emailVerifieLe)}
                </Ligne>
                <Ligne libelle="Compte créé le">
                  {formatDate(utilisateur.creeLe)}
                </Ligne>
                <Ligne libelle="Dernière mise à jour">
                  {formatDateHeure(utilisateur.misAJourLe)}
                </Ligne>
                {utilisateur.supprimeLe === null ? null : (
                  <Ligne libelle="Accès révoqué le">
                    {formatDate(utilisateur.supprimeLe)}
                  </Ligne>
                )}
              </dl>
            </Panneau>
          </div>
        </div>
      );
  }
}

function IdentiteLecture({ seule }: { seule: UtilisateurGestion }) {
  return (
    <dl className="divide-ligne divide-y">
      <Ligne libelle="Prénom">{seule.prenom ?? "Non renseigné"}</Ligne>
      <Ligne libelle="Nom">{seule.nom}</Ligne>
      <Ligne libelle="Téléphone">{seule.telephone ?? "Non renseigné"}</Ligne>
      <Ligne libelle="Pays">{seule.pays ?? "Non renseigné"}</Ligne>
    </dl>
  );
}

function Ligne({ libelle, children }: { libelle: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-5 py-3">
      <dt className="text-encre-2 text-xs">{libelle}</dt>
      <dd className="text-encre text-right text-sm font-medium">{children}</dd>
    </div>
  );
}

function raisonRoleNonModifiable(
  utilisateur: UtilisateurGestion,
  capacites: CapacitesUtilisateurs,
  acteur: ActeurUtilisateurs
): string {
  if (!capacites.gererRoles) {
    return "Votre rôle ne permet pas d’attribuer un rôle. Seul un super administrateur peut modifier les privilèges d’un compte.";
  }
  if (utilisateur.id === acteur.id) {
    return "Vous ne pouvez pas changer votre propre rôle : une session ne doit pas élever ses propres privilèges.";
  }
  if (utilisateur.statut === "REVOQUE") {
    return "Ce compte est révoqué. Réactivez-le avant de changer son rôle.";
  }
  return "Ce compte est de niveau égal ou supérieur au vôtre. Seule une autorité supérieure peut changer son rôle.";
}
