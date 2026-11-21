import { ImageOff } from "lucide-react";

import { Panneau } from "@/components/ui";
import { VignetteMedia } from "@/features/medias/vignette-media";

import { apercuDepuisValeurs } from "./valeurs-formulaire-contenu";

import type { ValeursFormulaireContenu } from "./valeurs-formulaire-contenu";
import type { MediaAsset } from "@/schemas/media";

/**
 * Aperçu éditorial d'un contenu, pendant la saisie.
 *
 * Il montre ce que l'opérateur est en train d'écrire — type, rattachement,
 * titre, extrait, couverture — et le bloc de référencement tel qu'il sera lu.
 * Il ne simule pas le rendu du site public : celui-ci n'est pas branché, et
 * une maquette qui prétendrait le contraire ferait valider autre chose que ce
 * qui sera publié.
 */
export interface ApercuContenuProps {
  valeurs: ValeursFormulaireContenu;
  section?: { nom: string };
  categorie?: { nom: string };
  couverture: MediaAsset | null;
}

export function ApercuContenu({ valeurs, section, categorie, couverture }: ApercuContenuProps) {
  const apercu = apercuDepuisValeurs(valeurs, section, categorie);

  return (
    <Panneau titre="Aperçu" niveauTitre={3}>
      <div className="flex flex-col gap-3 p-4">
        <article className="border-ligne overflow-hidden rounded-lg border">
          <div className="bg-surface-2 aspect-[16/10] overflow-hidden">
            {couverture ? (
              <VignetteMedia media={couverture} />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-1.5 px-3 text-center">
                <ImageOff aria-hidden="true" className="text-encre-3 size-5" strokeWidth={1.75} />
                <span className="text-encre-3 text-[0.6875rem] leading-tight">
                  Sans couverture
                </span>
              </div>
            )}
          </div>

          <div className="px-3 py-3">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="text-encre-3 font-mono text-[0.6875rem] font-semibold tracking-wide uppercase">
                {apercu.typeLibelle}
              </span>
              <span aria-hidden="true" className="text-encre-3 text-xs">
                ·
              </span>
              <span className="text-encre-2 text-xs text-pretty">
                {apercu.sectionNom}
                {apercu.categorieNom === null ? "" : ` › ${apercu.categorieNom}`}
              </span>
            </div>

            <h4 className="text-encre mt-1 text-base leading-tight font-semibold tracking-tight text-pretty">
              {apercu.titre}
            </h4>

            {apercu.extrait === null ? (
              <p className="text-encre-3 mt-1 text-sm italic">
                Aucun extrait : la carte montrera le titre seul.
              </p>
            ) : (
              <p className="text-encre-2 mt-1 line-clamp-3 text-sm leading-snug text-pretty">
                {apercu.extrait}
              </p>
            )}
          </div>
        </article>

        <div className="border-ligne border-t pt-3">
          <h4 className="text-encre-2 text-[0.6875rem] font-semibold tracking-wide uppercase">
            Référencement
          </h4>
          <p className="text-encre mt-1 text-sm leading-snug text-pretty">
            {apercu.seoTitre ?? (
              <span className="text-encre-3">Titre SEO non renseigné</span>
            )}
          </p>
          <p className="text-encre-2 mt-1 text-xs leading-snug text-pretty">
            {apercu.seoDescription ?? (
              <span className="text-encre-3">Description SEO non renseignée</span>
            )}
          </p>
        </div>

        <p className="text-encre-3 border-ligne border-t pt-3 text-[0.6875rem] leading-snug text-pretty">
          Le site public n'est pas branché : cet aperçu montre la carte éditoriale, pas le rendu
          final.
        </p>
      </div>
    </Panneau>
  );
}
