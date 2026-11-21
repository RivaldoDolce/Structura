import { ImageOff } from "lucide-react";

import { Panneau } from "@/components/ui";
import { VignetteMedia } from "@/features/medias/vignette-media";

import type { ValeursFormulaireProjet } from "./valeurs-formulaire-projet";
import type { MediaAsset } from "@/schemas/media";

/**
 * Aperçu éditorial d'un projet, pendant la saisie.
 *
 * Il montre la carte telle que la lira un visiteur — couverture, rattachement,
 * titre, résumé, faits, galerie — et l'ordre réel des images. Il ne simule pas
 * le rendu du site public : celui-ci n'est pas branché, et une maquette qui
 * prétendrait le contraire ferait valider autre chose que ce qui sera publié.
 *
 * La couverture manquante n'est pas un décor vide : elle est nommée, et la
 * règle de publication est rappelée à côté. L'opérateur découvre ici, pas au
 * moment du refus, que son projet n'est pas publiable.
 */
export interface ApercuProjetProps {
  valeurs: ValeursFormulaireProjet;
  section?: { nom: string };
  categorie?: { nom: string };
  couverture: MediaAsset | null;
  galerie: readonly MediaAsset[];
}

export function ApercuProjet({
  valeurs,
  section,
  categorie,
  couverture,
  galerie,
}: ApercuProjetProps) {
  const titre = valeurs.titre.trim();
  const resume = valeurs.resume.trim();
  const localisation = valeurs.localisation.trim();
  const annee = valeurs.annee.trim();
  const surface = valeurs.surface.trim();

  return (
    <Panneau titre="Aperçu" niveauTitre={3}>
      <div className="flex flex-col gap-3 p-4">
        <article className="border-ligne overflow-hidden rounded-md border">
          <div className="bg-surface-2 relative aspect-[16/10]">
            {couverture ? (
              <VignetteMedia media={couverture} />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-2 px-4 text-center">
                <ImageOff
                  aria-hidden="true"
                  className="text-encre-3 size-5"
                  strokeWidth={1.75}
                />
                <p className="text-encre-2 text-xs font-medium">Sans couverture</p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 p-3">
            <p className="text-encre-3 text-[0.6875rem] font-semibold tracking-wide uppercase">
              {section?.nom ?? "Section à préciser"}
              {categorie === undefined ? "" : ` · ${categorie.nom}`}
              {annee.length === 0 ? "" : ` · ${annee}`}
            </p>

            <h4 className="text-encre text-base leading-snug font-semibold tracking-tight text-balance">
              {titre.length === 0 ? "Titre du projet" : titre}
            </h4>

            <p className="text-encre-2 text-sm leading-relaxed text-pretty">
              {resume.length === 0 ? "Le résumé de la carte apparaîtra ici." : resume}
            </p>

            <dl className="text-encre-2 mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs">
              <div className="flex gap-1">
                <dt className="text-encre-3">Lieu</dt>
                <dd>{localisation.length === 0 ? "À préciser" : localisation}</dd>
              </div>
              {surface.length > 0 ? (
                <div className="flex gap-1">
                  <dt className="text-encre-3">Surface</dt>
                  <dd>{surface}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </article>

        {couverture === null ? (
          <p className="text-danger text-xs leading-snug font-medium">
            Une couverture est requise pour publier ce projet.
          </p>
        ) : null}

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
