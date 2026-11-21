import { Link, useLocation, useNavigate } from "react-router-dom";

import { ImageOff } from "lucide-react";

import { BadgeStatut, Bouton, Panneau } from "@/components/ui";
import { LIBELLES_TYPES_BATIMENT } from "@/domaine/plan";
import { VignetteMedia } from "@/features/medias/vignette-media";
import { formatDate, formatFcfa, VALEUR_ABSENTE } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

import { ActionsPlan } from "./actions-plan";

import type { CapacitesPlans } from "./capacites";
import type { ActionsPlans } from "./use-plans-ecran";
import type { MediaAsset } from "@/schemas/media";
import type { Plan } from "@/schemas/plan";

/**
 * Table dense du catalogue (cahier §20).
 *
 * C'est une file de travail, pas une vitrine : chaque colonne répond à une
 * question que l'opérateur se pose avant d'agir — quel plan, pour quel type,
 * à quel prix, vendu combien de fois, publié ou non. La couverture est montrée
 * en vignette parce qu'un plan se reconnaît d'abord à son image ; le statut est
 * écrit en toutes lettres : la couleur le confirme, elle ne le porte jamais
 * seule.
 *
 * Les ventes sont affichées en lecture seule : elles appartiennent au domaine
 * commerce, qui les alimentera en Phase 5. Aucun champ de cette table ne les
 * modifie.
 */
export interface TablePlansProps {
  plans: Plan[];
  medias: readonly MediaAsset[];
  capacites: CapacitesPlans;
  actions: ActionsPlans;
  /** Faux quand aucune action de ligne n'est permise : la colonne disparaît. */
  colonneActions: boolean;
}

export function TablePlans({
  plans,
  medias,
  capacites,
  actions,
  colonneActions,
}: TablePlansProps) {
  const naviguer = useNavigate();
  const location = useLocation();
  const mediasParId = new Map(medias.map((media) => [media.id, media]));

  return (
    <Panneau>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-encre text-sm font-semibold tracking-tight">Liste des plans</h2>
        {capacites.creer ? (
          <Bouton
            variante="primaire"
            taille="petit"
            onClick={() => naviguer(cheminAdmin("/catalogue/plans/nouveau"))}
          >
            Nouveau plan
          </Bouton>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Plans du catalogue, dernière modification d'abord</caption>

          <thead>
            <tr className="border-ligne border-b text-left">
              <EnTete>Plan</EnTete>
              <EnTete>Type</EnTete>
              <EnTete>Mesures</EnTete>
              <EnTete aligne="droite">Prix</EnTete>
              <EnTete aligne="droite">Ventes</EnTete>
              <EnTete>Statut</EnTete>
              <EnTete>Modifié le</EnTete>
              {colonneActions ? <EnTete aligne="droite">Actions</EnTete> : null}
            </tr>
          </thead>

          <tbody className="divide-ligne divide-y">
            {plans.map((plan) => {
              const modifiable = capacites.modifier && plan.statut !== "ARCHIVE";
              // Un plan archivé reste consultable : le lien mène à la fiche
              // en lecture seule, pas au formulaire. Sans ce lien, l'écran
              // d'édition ne serait accessible qu'en tapant l'adresse, ce qui
              // revient à ne pas rendre le travail consultable.
              const consultable = plan.statut === "ARCHIVE";
              const couverture =
                plan.couvertureMediaId === null
                  ? null
                  : (mediasParId.get(plan.couvertureMediaId) ?? null);

              return (
                <tr key={plan.id} className="align-middle">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <span className="border-ligne bg-surface-2 block h-11 w-16 shrink-0 overflow-hidden rounded border">
                        {couverture ? (
                          <VignetteMedia media={couverture} />
                        ) : (
                          <span
                            className="flex size-full items-center justify-center"
                            aria-label={
                              plan.couvertureMediaId === null
                                ? "Sans couverture"
                                : "Couverture non consultable"
                            }
                          >
                            <ImageOff
                              aria-hidden="true"
                              className="text-encre-3 size-4"
                              strokeWidth={1.75}
                            />
                          </span>
                        )}
                      </span>

                      <span className="min-w-0">
                        {modifiable || consultable ? (
                          <Link
                            to={{
                              pathname: cheminAdmin(`/catalogue/plans/${plan.id}`),
                              search: location.search,
                            }}
                            className="text-encre block truncate font-medium underline-offset-2 hover:underline focus-visible:underline"
                          >
                            {plan.titre}
                          </Link>
                        ) : (
                          <span className="text-encre block truncate font-medium">
                            {plan.titre}
                          </span>
                        )}
                        <span className="text-encre-3 block truncate font-mono text-xs">
                          {plan.reference}
                        </span>
                      </span>
                    </div>
                  </td>

                  <td className="text-encre px-4 py-2.5">
                    {LIBELLES_TYPES_BATIMENT[plan.typeBatiment]}
                  </td>

                  <td className="px-4 py-2.5">
                    <span className="text-encre block tabular-nums">
                      {plan.superficieM2 === null ? VALEUR_ABSENTE : `${plan.superficieM2} m²`}
                    </span>
                    <span className="text-encre-3 block text-xs tabular-nums">
                      {mesuresSecondaires(plan)}
                    </span>
                  </td>

                  <td className="text-encre px-4 py-2.5 text-right font-medium tabular-nums">
                    {formatFcfa(plan.prixFcfa)}
                  </td>

                  <td className="text-encre-2 px-4 py-2.5 text-right tabular-nums">
                    {plan.nbVentes}
                  </td>

                  <td className="px-4 py-2.5">
                    <BadgeStatut statut={plan.statut} />
                  </td>

                  <td className="text-encre-2 px-4 py-2.5 tabular-nums">
                    {formatDate(plan.misAJourLe)}
                  </td>

                  {colonneActions ? (
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        {consultable ? (
                          <Bouton
                            variante="discret"
                            taille="petit"
                            onClick={() =>
                              naviguer({
                                pathname: cheminAdmin(`/catalogue/plans/${plan.id}`),
                                search: location.search,
                              })
                            }
                            aria-label={`Consulter « ${plan.titre} »`}
                          >
                            Consulter
                          </Bouton>
                        ) : (
                          <>
                            {modifiable ? (
                              <Bouton
                                variante="discret"
                                taille="petit"
                                onClick={() =>
                                  naviguer({
                                    pathname: cheminAdmin(`/catalogue/plans/${plan.id}`),
                                    search: location.search,
                                  })
                                }
                                aria-label={`Modifier « ${plan.titre} »`}
                              >
                                Modifier
                              </Bouton>
                            ) : null}
                            <ActionsPlan
                              plan={plan}
                              capacites={capacites}
                              actions={actions}
                            />
                          </>
                        )}
                      </div>
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panneau>
  );
}

/**
 * Mesures secondaires d'un plan.
 *
 * Un terrain n'a ni niveau ni chambre : la ligne le dit par un tiret plutôt
 * que par un zéro, qui laisserait croire à un rez-de-chaussée sans pièce.
 */
function mesuresSecondaires(plan: Plan): string {
  const morceaux: string[] = [];
  if (plan.nbNiveaux !== null) {
    morceaux.push(`R+${Math.max(0, plan.nbNiveaux - 1)}`);
  }
  if (plan.nbChambres !== null) {
    morceaux.push(`${plan.nbChambres} ch.`);
  }
  if (plan.nbSallesDeBain !== null) {
    morceaux.push(`${plan.nbSallesDeBain} sdb`);
  }
  return morceaux.length === 0 ? VALEUR_ABSENTE : morceaux.join(" · ");
}

function EnTete({ children, aligne }: { children: string; aligne?: "droite" }) {
  return (
    <th
      scope="col"
      className={
        aligne === "droite"
          ? "text-encre-2 px-4 py-2 text-right text-xs font-semibold tracking-wide uppercase"
          : "text-encre-2 px-4 py-2 text-xs font-semibold tracking-wide uppercase"
      }
    >
      {children}
    </th>
  );
}
