import { useNavigate } from "react-router-dom";

import { BadgeStatut, Bouton, Panneau } from "@/components/ui";
import { VignetteMedia } from "@/features/medias/vignette-media";
import { formatDate, formatFcfa, VALEUR_ABSENTE } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

import { ActionsBien } from "./actions-bien";

import type { CapacitesImmobilier } from "./capacites";
import type { ActionsBiens } from "./use-biens-ecran";
import type { MediaAsset } from "@/schemas/media";
import type { BienImmobilier } from "@/schemas/immobilier";

export interface TableBiensProps {
  biens: BienImmobilier[];
  medias: readonly MediaAsset[];
  capacites: CapacitesImmobilier;
  actions: ActionsBiens;
  colonneActions: boolean;
}

export function TableBiens({
  biens,
  medias,
  capacites,
  actions,
  colonneActions,
}: TableBiensProps) {
  const naviguer = useNavigate();
  const mediasParId = new Map(medias.map((media) => [media.id, media]));

  return (
    <Panneau>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-encre text-sm font-semibold tracking-tight">
          Liste des biens immobiliers
        </h2>
        {capacites.creer ? (
          <Bouton
            variante="primaire"
            taille="petit"
            onClick={() =>
              naviguer(cheminAdmin("/catalogue/immobilier/nouveau"))
            }
          >
            Nouveau bien
          </Bouton>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">
            Biens immobiliers, dernière modification d'abord
          </caption>

          <thead>
            <tr className="border-ligne border-b text-left">
              <EnTete>Couverture</EnTete>
              <EnTete>Référence</EnTete>
              <EnTete>Titre</EnTete>
              <EnTete>Type</EnTete>
              <EnTete>Localisation</EnTete>
              <EnTete aligne="droite">Prix</EnTete>
              <EnTete aligne="droite">Surface</EnTete>
              <EnTete>Statut</EnTete>
              <EnTete>Modifié le</EnTete>
              {colonneActions ? <EnTete aligne="droite">Actions</EnTete> : null}
            </tr>
          </thead>

          <tbody className="divide-ligne divide-y">
            {biens.map((bien) => {
              const couverture = mediasParId.get(bien.couvertureMediaId ?? "");

              return (
                <tr key={bien.id} className="border-ligne border-b">
                  <td className="px-4 py-2.5">
                    {couverture ? (
                      <VignetteMedia media={couverture} />
                    ) : (
                      <span className="text-encre-3">—</span>
                    )}
                  </td>

                  <td className="px-4 py-2.5 text-encre tabular-nums font-medium">
                    {bien.reference}
                  </td>

                  <td className="px-4 py-2.5 text-encre">
                    <a
                      href={cheminAdmin(`/catalogue/immobilier/${bien.id}`)}
                      className="text-encre hover:underline"
                    >
                      {bien.titre}
                    </a>
                  </td>

                  <td className="text-encre-2 px-4 py-2.5 text-sm">
                    {bien.typeTransaction === "VENTE" ? "À vendre" : "À louer"}
                  </td>

                  <td className="text-encre-2 px-4 py-2.5 text-sm">
                    {bien.localisation}
                  </td>

                  <td className="text-encre-2 px-4 py-2.5 tabular-nums text-right">
                    {formatFcfa(bien.prixFcfa)}
                  </td>

                  <td className="text-encre-2 px-4 py-2.5 tabular-nums text-right">
                    {bien.surfaceM2 !== null ? `${bien.surfaceM2} m²` : VALEUR_ABSENTE}
                  </td>

                  <td className="px-4 py-2.5">
                    <BadgeStatut statut={bien.statut} />
                  </td>

                  <td className="text-encre-2 px-4 py-2.5 tabular-nums">
                    {formatDate(bien.misAJourLe)}
                  </td>

                  {colonneActions ? (
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <ActionsBien
                          bien={bien}
                          capacites={capacites}
                          actions={actions}
                        />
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
