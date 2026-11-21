import { Bouton, Panneau } from "@/components/ui";
import { LIBELLES_STATUTS_DEVIS, raisonRefusModificationDevis } from "@/domaine/devis";
import { formatDate, formatFcfa } from "@/lib/formatage";

import { BadgeStatutDevis } from "./badge-statut-devis";

import type { Devis } from "@/schemas/devis";
import type { MediaAsset } from "@/schemas/media";

/**
 * Fiche d'un devis clos, en lecture seule.
 *
 * Un devis accepté, refusé ou expiré ne se modifie plus : plutôt qu'un
 * formulaire désactivé — qui laisserait croire qu'un champ va s'ouvrir — la
 * fiche montre ce qui a été décidé, les montants, l'échéance et l'historique.
 */
export interface FicheDevisCloseProps {
  devis: Devis;
  medias: readonly MediaAsset[];
  onRetour: () => void;
}

export function FicheDevisClose({ devis, medias, onRetour }: FicheDevisCloseProps) {
  const fichier = medias.find((media) => media.id === devis.pdf) ?? null;
  const motif = raisonRefusModificationDevis(devis);

  return (
    <div className="flex flex-col gap-4">
      {motif !== null ? (
        <p className="border-ligne bg-surface-2 text-encre-2 rounded-md border px-3 py-2 text-sm text-pretty">
          {motif}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panneau titre="Client">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 p-4 text-sm">
            <dt className="text-encre-2">Nom</dt>
            <dd className="text-encre">{devis.clientNom}</dd>
            <dt className="text-encre-2">Email</dt>
            <dd className="text-encre">{devis.clientEmail ?? "—"}</dd>
            <dt className="text-encre-2">Téléphone</dt>
            <dd className="text-encre tabular-nums">{devis.clientTelephone ?? "—"}</dd>
            <dt className="text-encre-2">Statut</dt>
            <dd>
              <BadgeStatutDevis statut={devis.statut} />
            </dd>
          </dl>
        </Panneau>

        <Panneau titre="Proposition">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 p-4 text-sm">
            <dt className="text-encre-2">Montant estimé</dt>
            <dd className="text-encre text-right tabular-nums">
              {formatFcfa(devis.montantEstime)}
            </dd>
            <dt className="text-encre-2">Montant final</dt>
            <dd className="text-encre text-right tabular-nums">
              {devis.montantFinal === null ? "—" : formatFcfa(devis.montantFinal)}
            </dd>
            <dt className="text-encre-2">Expiration</dt>
            <dd className="text-encre text-right tabular-nums">
              {formatDate(devis.expiration)}
            </dd>
            <dt className="text-encre-2">Décision</dt>
            <dd className="text-encre text-right">
              {LIBELLES_STATUTS_DEVIS[devis.statut]}
            </dd>
          </dl>
        </Panneau>

        <Panneau titre="PDF">
          <div className="p-4 text-sm">
            {fichier === null ? (
              <p className="text-encre-3">Aucun PDF attaché à ce devis.</p>
            ) : (
              <div className="flex flex-col gap-1">
                <p className="text-encre font-mono text-xs">{fichier.nomFichier}</p>
                <p className="text-encre-2">{fichier.titre ?? "Sans titre"}</p>
              </div>
            )}
          </div>
        </Panneau>

        <Panneau titre="Notes">
          <div className="p-4">
            <p className="text-encre-2 text-sm whitespace-pre-line">
              {devis.notes ?? "Aucune note."}
            </p>
          </div>
        </Panneau>
      </div>

      {devis.historique !== null ? (
        <Panneau titre="Historique">
          <div className="p-4">
            <p className="text-encre-2 text-xs leading-relaxed whitespace-pre-line">
              {devis.historique}
            </p>
          </div>
        </Panneau>
      ) : null}

      <div>
        <Bouton variante="secondaire" onClick={onRetour}>
          Retour aux devis
        </Bouton>
      </div>
    </div>
  );
}
