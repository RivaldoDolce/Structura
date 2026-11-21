import { useNavigate } from "react-router-dom";

import { BadgeStatut, Bouton, Panneau } from "@/components/ui";
import { VignetteMedia } from "@/features/medias/vignette-media";
import { formatDate, formatFcfa, VALEUR_ABSENTE } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

import { ActionsProduit } from "./actions-produit";

import type { CapacitesEbenisterie } from "./capacites";
import type { ActionsProduits } from "./use-produits-ecran";
import type { MediaAsset } from "@/schemas/media";
import type { ProduitEbenisterie } from "@/schemas/ebenisterie";

/**
 * Table dense du catalogue d'ébénisterie (cahier §21).
 *
 * C'est une file de travail : chaque colonne répond à une question que
 * l'opérateur se pose avant d'agir — quelle pièce, quelle essence, quelles
 * dimensions, à quel prix, vendue combien de fois, publiée ou non.
 *
 * Les ventes sont affichées en lecture seule : elles appartiennent au domaine
 * commerce, qui les alimentera en Phase 5.
 */
export interface TableProduitsProps {
  produits: ProduitEbenisterie[];
  medias: readonly MediaAsset[];
  capacites: CapacitesEbenisterie;
  actions: ActionsProduits;
  colonneActions: boolean;
}

export function TableProduits({
  produits,
  medias,
  capacites,
  actions,
  colonneActions,
}: TableProduitsProps) {
  const naviguer = useNavigate();
  const mediasParId = new Map(medias.map((media) => [media.id, media]));

  return (
    <Panneau>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-encre text-sm font-semibold tracking-tight">
          Liste des produits d'ébénisterie
        </h2>
        {capacites.creer ? (
          <Bouton
            variante="primaire"
            taille="petit"
            onClick={() =>
              naviguer(cheminAdmin("/catalogue/ebenisterie/nouveau"))
            }
          >
            Nouveau produit
          </Bouton>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">
            Produits d'ébénisterie, dernière modification d'abord
          </caption>

          <thead>
            <tr className="border-ligne border-b text-left">
              <EnTete>Couverture</EnTete>
              <EnTete>Référence</EnTete>
              <EnTete>Nom</EnTete>
              <EnTete>Essence</EnTete>
              <EnTete>Dimensions</EnTete>
              <EnTete aligne="droite">Prix</EnTete>
              <EnTete aligne="droite">Ventes</EnTete>
              <EnTete>Statut</EnTete>
              <EnTete>Modifié le</EnTete>
              {colonneActions ? <EnTete aligne="droite">Actions</EnTete> : null}
            </tr>
          </thead>

          <tbody className="divide-ligne divide-y">
            {produits.map((produit) => {
              const couverture = mediasParId.get(
                produit.couvertureMediaId ?? ""
              );


              return (
                <tr key={produit.id} className="border-ligne border-b">
                  <td className="px-4 py-2.5">
                    {couverture ? (
                      <VignetteMedia media={couverture} />
                    ) : (
                      <span className="text-encre-3">—</span>
                    )}
                  </td>

                  <td className="px-4 py-2.5 text-encre tabular-nums font-medium">
                    {produit.reference}
                  </td>

                  <td className="px-4 py-2.5 text-encre">
                    <a
                      href={cheminAdmin(`/catalogue/ebenisterie/${produit.id}`)}
                      className="text-encre hover:underline"
                    >
                      {produit.nom}
                    </a>
                  </td>

                  <td className="text-encre-2 px-4 py-2.5 text-sm">
                    {produit.essenceBois}
                  </td>

                  <td className="text-encre-2 px-4 py-2.5 text-sm tabular-nums">
                    {dimensions(produit)}
                  </td>

                  <td className="text-encre-2 px-4 py-2.5 tabular-nums text-right">
                    {formatFcfa(produit.prixFcfa)}
                  </td>

                  <td className="text-encre-2 px-4 py-2.5 tabular-nums text-right">
                    {produit.nbVentes}
                  </td>

                  <td className="px-4 py-2.5">
                    <BadgeStatut statut={produit.statut} />
                  </td>

                  <td className="text-encre-2 px-4 py-2.5 tabular-nums">
                    {formatDate(produit.misAJourLe)}
                  </td>

                  {colonneActions ? (
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <ActionsProduit
                          produit={produit}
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

/** Dimensions d'un produit. */
function dimensions(produit: ProduitEbenisterie): string {
  const morceaux: string[] = [];
  if (produit.longueurCm !== null) {
    morceaux.push(`${produit.longueurCm} cm`);
  }
  if (produit.largeurCm !== null) {
    morceaux.push(`${produit.largeurCm} cm`);
  }
  if (produit.hauteurCm !== null) {
    morceaux.push(`${produit.hauteurCm} cm`);
  }
  return morceaux.length === 0 ? VALEUR_ABSENTE : morceaux.join(" × ");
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