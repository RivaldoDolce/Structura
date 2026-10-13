import type { LucideIcon } from "lucide-react";

/**
 * Type d'icône de l'interface.
 *
 * Un seul nommage pour toute la surface : Lucide, SVG réels, jamais d'emoji
 * ni d'icône dessinée à la main dans un composant. Ce type existe pour que
 * les données de navigation — qui sont des données, pas du JSX — puissent
 * transporter une icône sans devenir un composant.
 */
export type Icone = LucideIcon;
