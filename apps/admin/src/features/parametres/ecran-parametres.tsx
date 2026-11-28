import { useState } from "react";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { Annonce, EtatErreur, EtatInterdit, SqueletteFormulaire } from "@/components/etat";
import { Badge, Cartouche, Panneau } from "@/components/ui";
import { formatDateHeure } from "@/lib/formatage";
import { useRessource } from "@/hooks/use-ressource";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { capacitesParametres } from "./capacites";
import { FormulaireParametres } from "./formulaire-parametres";

import type { MesureCartouche } from "@/components/ui";
import type { ParametresPlateforme, SaisieParametres } from "@/schemas/parametres";

/**
 * Paramètres de la plateforme (cahier §30).
 *
 * Un seul objet, une seule écriture : les réglages sont lus ensemble et
 * enregistrés ensemble. Le formulaire reste monté après une sauvegarde pour
 * que l'opérateur voie le résultat sans perdre son contexte.
 */
export function EcranParametres() {
  const depot = useDepot();
  const session = useSessionCourante();
  const capacites = capacitesParametres(session.utilisateur);
  const [tentative, setTentative] = useState(0);
  const [courants, setCourants] = useState<ParametresPlateforme | null>(null);
  const [annonce, setAnnonce] = useState("");

  const etat = useRessource<ParametresPlateforme>(
    () =>
      capacites.lire
        ? depot.lireParametres()
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle n'a pas le droit de consulter les paramètres."
            )
          ),
    [depot, tentative, capacites.lire]
  );

  const parametres = courants ?? (etat.statut === "succes" ? etat.donnees : null);

  function recharger(): void {
    setCourants(null);
    setAnnonce("");
    setTentative((compteur) => compteur + 1);
  }

  async function enregistrer(saisie: SaisieParametres): Promise<void> {
    const enregistres = await depot.enregistrerParametres(saisie);
    setCourants(enregistres);
    setAnnonce("Paramètres enregistrés. Le site public les appliquera à la prochaine requête.");
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Paramètres
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Identité publique, délais de réponse et alertes de l'exploitation.
          Chaque enregistrement est signé et conservé dans le journal d'activité.
        </p>
      </header>

      <Annonce
        texte={
          etat.statut === "chargement" ? "Chargement des paramètres" : annonce
        }
      />

      {etat.statut === "chargement" ? <SqueletteFormulaire /> : null}
      {etat.statut === "interdit" ? <EtatInterdit /> : null}
      {etat.statut === "erreur" ? (
        <EtatErreur erreur={etat.erreur} relance={recharger} />
      ) : null}

      {parametres ? (
        <div className="flex flex-col gap-4">
          <Cartouche
            reference="Paramètres"
            statut={
              parametres.exploitation.maintenance
                ? "Maintenance active"
                : "Exploitation nominale"
            }
            mesures={mesures(parametres)}
            misAJour={parametres.misAJourLe}
            note={
              <span>
                Dernière écriture par <strong className="font-medium">{parametres.modifiePar}</strong>
                {" le "}
                {formatDateHeure(parametres.misAJourLe)}.
              </span>
            }
          />

          {capacites.modifier ? (
            <FormulaireParametres
              key={parametres.misAJourLe}
              parametres={parametres}
              onEnregistrer={enregistrer}
              onModifier={() => setAnnonce("")}
            />
          ) : (
            <LectureParametres parametres={parametres} />
          )}
        </div>
      ) : null}
    </>
  );
}

function mesures(parametres: ParametresPlateforme): MesureCartouche[] {
  const alertes = [
    parametres.notifications.nouveauLead,
    parametres.notifications.paiementEnAttente,
    parametres.notifications.budgetChantier,
  ].filter(Boolean).length;

  return [
    { libelle: "Réponse", valeur: `${parametres.exploitation.delaiReponseHeures} h` },
    {
      libelle: "Alerte paiement",
      valeur: `${parametres.exploitation.seuilAlertePaiementHeures} h`,
    },
    { libelle: "Alertes", valeur: `${alertes}/3` },
  ];
}

/**
 * Lecture seule pour un profil qui peut consulter mais pas modifier.
 *
 * Les valeurs restent affichées en clair : un formulaire grisé laisserait
 * croire à une panne, alors que le droit manque.
 */
function LectureParametres({ parametres }: { parametres: ParametresPlateforme }) {
  const { identite, exploitation, notifications } = parametres;

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_23rem]">
      <div className="flex min-w-0 flex-col gap-4">
        <Panneau titre="Identité de la plateforme">
          <dl className="flex flex-col gap-3 px-4 py-4">
            <LigneLecture label="Nom commercial">{identite.nomCommercial}</LigneLecture>
            <LigneLecture label="E-mail de contact">{identite.emailContact}</LigneLecture>
            <LigneLecture label="Téléphone">{identite.telephoneContact}</LigneLecture>
            <LigneLecture label="Adresse">{identite.adresse}</LigneLecture>
            <LigneLecture label="Ville">{identite.ville}</LigneLecture>
            <LigneLecture label="Pays">{identite.pays}</LigneLecture>
          </dl>
        </Panneau>

        <Panneau titre="Exploitation et continuité">
          <dl className="flex flex-col gap-3 px-4 py-4">
            <LigneLecture label="Délai de réponse">
              {exploitation.delaiReponseHeures} heures
            </LigneLecture>
            <LigneLecture label="Seuil d'alerte paiement">
              {exploitation.seuilAlertePaiementHeures} heures
            </LigneLecture>
            <LigneLecture label="Maintenance">
              <Badge ton={exploitation.maintenance ? "attention" : "succes"}>
                {exploitation.maintenance ? "Active" : "Inactive"}
              </Badge>
              {exploitation.maintenance && exploitation.messageMaintenance ? (
                <span className="text-encre-2 mt-1 block text-sm leading-relaxed">
                  {exploitation.messageMaintenance}
                </span>
              ) : null}
            </LigneLecture>
          </dl>
        </Panneau>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <Panneau titre="Alertes opérationnelles">
          <dl className="flex flex-col gap-3 px-4 py-4">
            <LigneLecture label="Nouveau lead">
              {notifications.nouveauLead ? "Activée" : "Désactivée"}
            </LigneLecture>
            <LigneLecture label="Paiement en attente">
              {notifications.paiementEnAttente ? "Activée" : "Désactivée"}
            </LigneLecture>
            <LigneLecture label="Budget de chantier">
              {notifications.budgetChantier ? "Activée" : "Désactivée"}
            </LigneLecture>
            <LigneLecture label="Copie des alertes">
              {notifications.emailCopie ?? "Aucune"}
            </LigneLecture>
          </dl>
        </Panneau>

        <p className="text-encre-2 text-xs leading-relaxed">
          Votre profil peut consulter ces réglages, pas les modifier. Une
          évolution se demande à un administrateur.
        </p>
      </div>
    </div>
  );
}

function LigneLecture({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[11rem_1fr] sm:gap-3">
      <dt className="text-encre-2 text-sm">{label}</dt>
      <dd className="text-encre text-sm font-medium text-pretty">{children}</dd>
    </div>
  );
}
