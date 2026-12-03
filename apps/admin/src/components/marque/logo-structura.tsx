import { cn } from "@/lib/cn";

import signatureUrl from "@/assets/marque/signature.svg";
import signatureIconeUrl from "@/assets/marque/signature-icone.svg";

/**
 * Marque de la plateforme — le logo vectoriel officiel, pas una réécriture.
 *
 * Les deux fichiers viennent du kit graphique du client (`SVG-vectoriel/`) :
 * la signature complète pour les surfaces larges, l'icône seule pour les
 * emplacements de moins de 20 px, conformément à la charte. Le SVG est importé
 * comme URL : Vite le hash et le sert depuis le bundle, donc aucune couleur
 * naît dans le composant — c'est le fichier qui porte les trois faces de
 * latérite, et il les porte de la même façon dans les deux thèmes.
 */
export interface ProprietesLogo {
  Variante?: "signature" | "icone";
  /** Côté du carré de marque en pixels. */
  taille?: number;
  className?: string;
}

export function LogoStructura({
  Variante = "signature",
  taille = 32,
  className,
}: ProprietesLogo) {
  const source = Variante === "icone" ? signatureIconeUrl : signatureUrl;

  return (
    <img
      src={source}
      alt="Structura"
      width={taille}
      height={taille}
      // Le logo ne se déforme pas : la charte l'impose, `object-contain` le
      // garantit quel que soit le conteneur.
      style={{ width: taille, height: taille, objectFit: "contain" }}
      className={cn("block shrink-0", className)}
    />
  );
}
