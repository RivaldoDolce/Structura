import Image from "next/image";
import { cn } from "@/frontend/lib/cn";
import { VERROU_RATIOS } from "@/frontend/lib/tokens";

/**
 * Formats du verrou de marque, tels que la charte les nomme (pages 2 à 5).
 *
 * - `bloc` — logo complet, activités sur une ligne : les grands espaces (pied
 *   de page, couverture, panneau). Nom rendu ≈ 49 px, format « grand format ».
 * - `blocCompact` — logo complet au format réduit, activités sur deux lignes :
 *   l'en-tête du site. Nom rendu ≈ 30 px, capitales à 8 px, les deux planchers
 *   de la page 5.
 * - `nom` — signature et STRUCTURA, sans baseline ni ligne d'activités : la
 *   barre compactée et le mobile, où le bloc ne tiendrait plus. Nom ≈ 20 px.
 * - `signature` — la console seule, au-dessus du plancher de 16 px : favicon,
 *   chargement, très petit format.
 */
export type FormatVerrou = "bloc" | "blocCompact" | "nom" | "signature";

/** Support du verrou : encre claire sur bleu nuit, encre foncée sur papier. */
export type SupportVerrou = "sombre" | "clair";

/**
 * Plans de découpe : la proportion mesurée sur le `viewBox` du kit et la
 * hauteur rendue qui tient les tailles minimales.
 *
 * Les planches sombres sont fournies sans leur aplat de fond (dérivation faite
 * par `scripts/generer-marque.mjs`) : posé tel quel, ce rectangle bleu nuit
 * imprimerait un sticker sur la photographie du hero.
 */
const PLANS: Record<FormatVerrou, { ratio: number; hauteur: number }> = {
  bloc: { ratio: VERROU_RATIOS.bloc, hauteur: 180 },
  blocCompact: { ratio: VERROU_RATIOS.blocCompact, hauteur: 128 },
  nom: { ratio: VERROU_RATIOS.nom, hauteur: 50 },
  signature: { ratio: VERROU_RATIOS.signature, hauteur: 32 },
};

const CHEMINS: Record<FormatVerrou, Record<SupportVerrou, string>> = {
  bloc: { sombre: "/brand/bloc.svg", clair: "/brand/bloc-clair.svg" },
  blocCompact: {
    sombre: "/brand/bloc-compact.svg",
    clair: "/brand/bloc-compact-clair.svg",
  },
  nom: { sombre: "/brand/nom.svg", clair: "/brand/nom-clair.svg" },
  // La signature est identique sur les deux lumières : ses faces sont la
  // latérite du logo, qui se lit aussi bien sur blanc que sur bleu nuit.
  signature: { sombre: "/brand/signature.svg", clair: "/brand/signature.svg" },
};

/**
 * Le nom de la marque, écrit une seule fois.
 *
 * Un verrou est un tout indissociable — signature, baseline et ligne
 * d'activités — donc un seul fichier, jamais un logo accompagné d'un titre
 * recopié en texte. Sans `legende`, l'image est décorative : c'est le lien qui
 * l'enveloppe qui porte le nom de la marque.
 */
export interface VerrouMarqueProps {
  format?: FormatVerrou;
  /** `clair` sur une bande papier ou béton, `sombre` (défaut) sur bleu nuit. */
  support?: SupportVerrou;
  /**
   * Texte de l'image quand aucun lien ne la porte : pied de page, couverture.
   * Absent, le verrou est décoratif (`alt=""`).
   */
  legende?: string;
  /**
   * `hauteur` (défaut) impose la taille minimale de la charte ; `fluide`
   * réduit le verrou à la largeur disponible, hauteur proportionnelle — ce
   * qu'on demande dans une colonne de pied de page sur mobile.
   */
  dimensionnement?: "hauteur" | "fluide";
  className?: string;
  /** À réserver à l'en-tête et au premier écran. */
  priority?: boolean;
}

export function VerrouMarque({
  format = "blocCompact",
  support = "sombre",
  legende,
  dimensionnement = "hauteur",
  className,
  priority = false,
}: VerrouMarqueProps) {
  const { ratio, hauteur } = PLANS[format];
  const largeur = Math.round(hauteur * ratio);

  return (
    <Image
      src={CHEMINS[format][support]}
      alt={legende ?? ""}
      width={largeur}
      height={hauteur}
      // Le fichier est déjà vectoriel : le passer par l'optimiseur Next le
      // re-encoderait en WebP avec pertes et flouterait les arêtes du logo.
      unoptimized
      priority={priority}
      className={cn("block", className)}
      style={
        dimensionnement === "fluide"
          ? { width: "100%", maxWidth: largeur, height: "auto" }
          : { height: hauteur, width: "auto" }
      }
    />
  );
}
