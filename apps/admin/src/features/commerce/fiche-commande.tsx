import { Bouton, Panneau } from "@/components/ui";
import {
  LIBELLES_ACTIONS_AUDIT_COMMERCE,
  LIBELLES_STATUTS_COMMANDE,
  LIBELLES_STATUTS_PAIEMENT,
  LIBELLES_TYPES_COMMANDE,
  montantRembourseDepuisPaiements,
} from "@/domaine/commerce";
import { formatDate, formatDateHeure, formatFcfa } from "@/lib/formatage";

import { ActionsCommande } from "./actions-commande";
import { BadgeStatutCommande } from "./badge-statut-commande";
import { TablePaiements } from "./table-paiements";

import type { CapacitesCommerce } from "./capacites";
import type { ActionsCommerce } from "./use-commerce-ecran";
import type { Commande, LigneAuditCommerce, Paiement } from "@/schemas/commerce";

export interface FicheCommandeProps {
  commande: Commande;
  paiements: Paiement[];
  capacites: CapacitesCommerce;
  actions: ActionsCommerce;
  onRetour: () => void;
}

/**
 * Fiche d’une commande : décision, argent, preuves et trace.
 *
 * Elle est volontairement en lecture seule, hors transitions. Un formulaire
 * d’édition laisserait croire qu’un montant peut être corrigé à la main, alors
 * que la seule vérité acceptable est celle des paiements CinetPay.
 */
export function FicheCommande({
  commande,
  paiements,
  capacites,
  actions,
  onRetour,
}: FicheCommandeProps) {
  const paiementsCommande = paiements.filter(
    (paiement) => paiement.commandeId === commande.id
  );
  const rembourse = montantRembourseDepuisPaiements(paiementsCommande);
  const reste = Math.max(
    0,
    commande.montantTotalFcfa - commande.montantPayeFcfa
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <BadgeStatutCommande statut={commande.statut} />
          <span className="text-encre-2 text-sm">
            {LIBELLES_TYPES_COMMANDE[commande.type]}
          </span>
          {commande.referenceArticle !== null ? (
            <span className="text-encre-3 font-mono text-xs">
              {commande.referenceArticle}
            </span>
          ) : null}
        </div>

        <ActionsCommande
          commande={commande}
          capacites={capacites}
          actions={actions}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panneau titre="Client">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 p-4 text-sm">
            <dt className="text-encre-2">Nom</dt>
            <dd className="text-encre">{commande.clientNom}</dd>
            <dt className="text-encre-2">Email</dt>
            <dd className="text-encre">{commande.clientEmail ?? "—"}</dd>
            <dt className="text-encre-2">Créée le</dt>
            <dd className="text-encre tabular-nums">
              {formatDate(commande.creeLe)}
            </dd>
            <dt className="text-encre-2">Modifiée le</dt>
            <dd className="text-encre tabular-nums">
              {formatDate(commande.misAJourLe)}
            </dd>
          </dl>
        </Panneau>

        <Panneau titre="Montants">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 p-4 text-sm">
            <dt className="text-encre-2">Total commande</dt>
            <dd className="text-encre text-right tabular-nums">
              {formatFcfa(commande.montantTotalFcfa)}
            </dd>
            <dt className="text-encre-2">Encaissé</dt>
            <dd className="text-encre text-right tabular-nums">
              {formatFcfa(commande.montantPayeFcfa)}
            </dd>
            <dt className="text-encre-2">Reste dû</dt>
            <dd className="text-encre text-right tabular-nums">
              {formatFcfa(reste)}
            </dd>
            <dt className="text-encre-2">Remboursé</dt>
            <dd className="text-encre text-right tabular-nums">
              {formatFcfa(rembourse)}
            </dd>
          </dl>
        </Panneau>

        <Panneau titre="Facture">
          <div className="p-4 text-sm">
            {commande.factureNumero === null ? (
              <p className="text-encre-3">Aucune facture émise.</p>
            ) : (
              <div className="flex flex-col gap-1">
                <p className="text-encre font-mono text-xs">
                  {commande.factureNumero}
                </p>
                {commande.factureUrl === null ? (
                  <p className="text-encre-3">Document non joint.</p>
                ) : (
                  <a
                    href={commande.factureUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent text-sm font-medium hover:underline"
                  >
                    Ouvrir la facture
                  </a>
                )}
              </div>
            )}
          </div>
        </Panneau>

        <Panneau titre="Notes">
          <div className="p-4">
            <p className="text-encre-2 text-sm whitespace-pre-line">
              {commande.notes ?? "Aucune note."}
            </p>
          </div>
        </Panneau>
      </div>

      {paiementsCommande.length === 0 ? (
        <Panneau titre="Paiements">
          <p className="text-encre-3 p-4 text-sm">
            Aucun paiement n’est encore rattaché à cette commande.
          </p>
        </Panneau>
      ) : (
        <TablePaiements
          paiements={paiementsCommande}
          commandes={[commande]}
          capacites={capacites}
          actions={actions}
          colonneActions={
            capacites.reconcilierPaiements || capacites.rembourserPaiements
          }
        />
      )}

      <Panneau titre="Journal d’audit">
        {commande.audit.length === 0 ? (
          <p className="text-encre-3 p-4 text-sm">
            Aucune transition enregistrée pour cette commande.
          </p>
        ) : (
          <ol className="divide-ligne divide-y">
            {commande.audit.map((ligne) => (
              <li key={ligne.id} className="px-4 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-encre text-sm font-medium">
                    {LIBELLES_ACTIONS_AUDIT_COMMERCE[ligne.action]}
                  </p>
                  <p className="text-encre-3 text-xs tabular-nums">
                    {formatDateHeure(ligne.horodatage)}
                  </p>
                </div>
                <p className="text-encre-2 mt-1 text-xs">
                  {libelleTransition(ligne)} · {ligne.acteur}
                </p>
                {ligne.motif !== null ? (
                  <p className="text-encre-2 mt-1 text-xs leading-relaxed">
                    « {ligne.motif} »
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </Panneau>

      <div>
        <Bouton variante="secondaire" onClick={onRetour}>
          Retour aux commandes
        </Bouton>
      </div>
    </div>
  );
}

/** Traduit les valeurs d’audit selon l’entité concernée par la ligne. */
function libelleTransition(ligne: LigneAuditCommerce): string {
  const libelles = ligne.action.startsWith("PAIEMENT")
    ? LIBELLES_STATUTS_PAIEMENT
    : LIBELLES_STATUTS_COMMANDE;

  return `${libelleValeur(ligne.avant, libelles)} → ${libelleValeur(
    ligne.apres,
    libelles
  )}`;
}

function libelleValeur(
  valeur: string | null,
  libelles: Partial<Record<string, string>>
): string {
  if (valeur === null) {
    return "—";
  }
  return libelles[valeur] ?? valeur;
}
