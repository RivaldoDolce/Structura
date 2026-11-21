import { FileText, ImageOff } from "lucide-react";

import { Panneau } from "@/components/ui";
import {
  LIBELLES_TYPES_BATIMENT,
  TYPES_BATIMENT,
  type TypeBatiment,
} from "@/domaine/plan";
import { VignetteMedia } from "@/features/medias/vignette-media";
import { formatFcfa } from "@/lib/formatage";

import type { ValeursFormulairePlan } from "./valeurs-formulaire-plan";
import type { MediaAsset } from "@/schemas/media";

/**
 * Aperçu éditorial d'un plan, pendant la saisie.
 *
 * Il montre la carte telle que la lira un visiteur — couverture, type, titre,
 * prix, mesures, traits et galerie — et l'ordre réel des images. Il ne simule
 * pas le rendu du site public : celui-ci n'est pas branché, et une maquette qui
 * prétendrait le contraire ferait valider autre chose que ce qui sera publié.
 *
 * Chaque absence est nommée : un cadre muet ferait croire à un défaut
 * d'affichage, alors que c'est une donnée qui manque encore.
 */
export interface ApercuPlanProps {
  valeurs: ValeursFormulairePlan;
  couverture: MediaAsset | null;
  galerie: readonly MediaAsset[];
  fichier: MediaAsset | null;
}

export function ApercuPlan({ valeurs, couverture, galerie, fichier }: ApercuPlanProps) {
  const titre = valeurs.titre.trim();
  const type = TYPES_BATIMENT.includes(valeurs.typeBatiment as TypeBatiment)
    ? LIBELLES_TYPES_BATIMENT[valeurs.typeBatiment as TypeBatiment]
    : "Type à préciser";
  const prix = prixAffiche(valeurs.prixFcfa);
  const mesures = mesuresDe(valeurs);
  const caracteristiques = valeurs.caracteristiques
    .split("\n")
    .map((ligne) => ligne.trim())
    .filter((ligne) => ligne.length > 0);

  return (
    <Panneau titre="Aperçu" niveauTitre={3}>
      <div className="flex flex-col gap-3 p-4">
        <article className="border-ligne overflow-hidden rounded-md border">
          <div className="bg-surface-2 relative aspect-[16/10]">
            {couverture ? (
              <VignetteMedia media={couverture} />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-2 px-4 text-center">
                <ImageOff aria-hidden="true" className="text-encre-3 size-5" strokeWidth={1.75} />
                <p className="text-encre-2 text-xs font-medium">Sans couverture</p>
              </div>
            )}
            <span className="bg-surface/95 text-encre border-ligne absolute top-2 left-2 rounded border px-1.5 py-0.5 text-[0.6875rem] font-semibold tracking-wide uppercase">
              {type}
            </span>
          </div>

          <div className="flex flex-col gap-2 p-3">
            <p className="text-encre-3 block truncate font-mono text-[0.6875rem]">
              {valeurs.reference.trim().length === 0 ? "Référence à préciser" : valeurs.reference}
            </p>

            <h4 className="text-encre text-base leading-snug font-semibold tracking-tight text-balance">
              {titre.length === 0 ? "Titre du plan" : titre}
            </h4>

            <p className="text-encre text-lg font-semibold tabular-nums">{prix}</p>

            <dl className="text-encre-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
              {mesures.map((mesure) => (
                <div key={mesure.libelle} className="flex gap-1">
                  <dt className="text-encre-3">{mesure.libelle}</dt>
                  <dd className="tabular-nums">{mesure.valeur}</dd>
                </div>
              ))}
            </dl>

            {caracteristiques.length > 0 ? (
              <ul className="text-encre-2 mt-1 flex list-disc flex-col gap-0.5 pl-4 text-xs">
                {caracteristiques.map((ligne) => (
                  <li key={ligne}>{ligne}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </article>

        {couverture === null ? (
          <p className="text-danger text-xs leading-snug font-medium">
            Une couverture est requise pour publier ce plan.
          </p>
        ) : null}

        <div className="border-ligne flex items-center gap-2 border-t pt-3">
          <FileText aria-hidden="true" className="text-encre-3 size-4 shrink-0" strokeWidth={1.75} />
          <p className="text-encre-2 min-w-0 truncate text-xs">
            {/* L'aperçu montre la carte du visiteur : il dit si le livrable
                est prévu, pas le nom interne du PDF — ce nom appartient au
                champ qui le choisit, pas à ce que le public lira. */}
            {fichier === null ? "Fichier complet à prévoir" : "Fichier complet fourni"}
          </p>
        </div>

        {galerie.length > 0 ? (
          <div className="flex flex-col gap-1.5">
            <p className="text-encre-2 text-xs font-medium tabular-nums">
              {`Galerie : ${galerie.length} image${galerie.length > 1 ? "s" : ""}, dans cet ordre`}
            </p>
            <ul className="grid grid-cols-4 gap-1.5">
              {galerie.slice(0, 4).map((media, index) => (
                <li
                  key={media.id}
                  className="border-ligne bg-surface-2 relative aspect-square overflow-hidden rounded border"
                >
                  <VignetteMedia media={media} />
                  <span className="bg-surface/95 text-encre border-ligne absolute top-0.5 left-0.5 rounded border px-1 font-mono text-[0.625rem] font-semibold tabular-nums">
                    {index + 1}
                  </span>
                </li>
              ))}
            </ul>
            {galerie.length > 4 ? (
              <p className="text-encre-3 text-xs tabular-nums">
                {`+ ${galerie.length - 4} autre${galerie.length - 4 > 1 ? "s" : ""}`}
              </p>
            ) : null}
          </div>
        ) : null}

        <p className="text-encre-3 text-xs leading-snug text-pretty">
          Le site public n'est pas branché : cet aperçu montre la carte éditoriale, pas le rendu
          final.
        </p>
      </div>
    </Panneau>
  );
}

/** Prix affiché : entier positif, sinon l'absence est nommée. */
function prixAffiche(valeur: string): string {
  const texte = valeur.trim();
  if (!/^\d+$/.test(texte)) {
    return "Prix à préciser";
  }
  return formatFcfa(Number(texte));
}

/** Mesures présentes, dans l'ordre où un visiteur les lit. */
function mesuresDe(valeurs: ValeursFormulairePlan): Array<{ libelle: string; valeur: string }> {
  const mesures: Array<{ libelle: string; valeur: string }> = [];

  if (valeurs.superficieM2.trim().length > 0) {
    mesures.push({ libelle: "Surface", valeur: `${valeurs.superficieM2.trim()} m²` });
  }
  if (valeurs.nbNiveaux.trim().length > 0) {
    mesures.push({ libelle: "Niveaux", valeur: valeurs.nbNiveaux.trim() });
  }
  if (valeurs.nbChambres.trim().length > 0) {
    mesures.push({ libelle: "Chambres", valeur: valeurs.nbChambres.trim() });
  }
  if (valeurs.nbSallesDeBain.trim().length > 0) {
    mesures.push({ libelle: "Salles de bain", valeur: valeurs.nbSallesDeBain.trim() });
  }

  return mesures;
}
