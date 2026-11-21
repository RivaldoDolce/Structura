import type { DimensionsImage, FichierDepose } from "./preparation-import";

/**
 * Mesure réelle d'une image, par décodage navigateur (M3).
 *
 * Une dimension inventée se propagerait jusqu'au site public : le site public
 * doit donc servir ce que le fichier mesure réellement, pas ce qu'un formulaire
 * suppose. Cette mesure est une **capacité du navigateur**, pas une règle : si
 * le format n'est pas décodable, si l'objet n'est pas un fichier — un
 * environnement sans `Blob` en test — ou si le décodage échoue, on rend `null`
 * et l'import se poursuit. Un fichier qui n'a pas de dimension affichée reste
 * parfaitement importable : mieux vaut une information absente qu'une fausse.
 */
export async function lireDimensionsImage(fichier: FichierDepose): Promise<DimensionsImage | null> {
  if (typeof Image === "undefined" || typeof URL === "undefined") {
    return null;
  }
  if (typeof Blob === "undefined" || !(fichier instanceof Blob) || typeof URL.createObjectURL !== "function") {
    return null;
  }

  const url = URL.createObjectURL(fichier);
  try {
    return await new Promise<DimensionsImage | null>((resolve) => {
      const image = new Image();
      image.onload = () => resolve({ largeur: image.naturalWidth, hauteur: image.naturalHeight });
      image.onerror = () => resolve(null);
      image.src = url;
    });
  } catch {
    // Une URL d'objet refusée par l'environnement ne doit pas casser l'import.
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}