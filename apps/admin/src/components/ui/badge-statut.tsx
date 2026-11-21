import { Badge } from "./badge";

import type { StatutPublication } from "@/schemas/base";

/**
 * Statut éditorial, écrit en toutes lettres.
 *
 * La couleur le confirme, elle ne le porte jamais seule : « Brouillon » et
 * « Publié » se distinguent d'abord par le mot, y compris pour un daltonien et
 * pour un lecteur d'écran. Le composant est partagé par les tables et les
 * écrans d'édition des contenus et du portfolio, pour qu'une même ligne ne
 * porte jamais deux libellés différents.
 */
export function BadgeStatut({ statut }: { statut: StatutPublication }) {
  switch (statut) {
    case "PUBLIE":
      return <Badge ton="succes">Publié</Badge>;
    case "ARCHIVE":
      return <Badge ton="neutre">Archivé</Badge>;
    default:
      return <Badge ton="attention">Brouillon</Badge>;
  }
}
