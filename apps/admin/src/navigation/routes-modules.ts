import { NAVIGATION } from "./table-navigation";

import type { ModuleId } from "@/types/navigation";

/**
 * Route d'entrée de chaque module, dérivée de la table de navigation.
 *
 * Le tableau de bord compte des leads, des devis, des commandes : la mesure
 * n'a d'intérêt que si elle mène à la file qu'elle décrit. Demander la route à
 * `NAVIGATION` plutôt que la recopier garantit qu'un écran renommé ou déplacé
 * emporte ses liens dans le même mouvement — un chemin recopié, lui, meurt en
 * silence.
 *
 * Le cast termine la dérivation : `Object.fromEntries` ne peut prouver au
 * compilateur que les dix-sept modules sont couverts. C'est le test
 * d'exhaustivité qui le prouve, et il échoue dès qu'une entrée manque.
 */
export const ROUTE_PAR_MODULE = Object.fromEntries(
  NAVIGATION.flatMap((groupe) => groupe.entrees).map((entree) => [entree.id, entree.route])
) as Record<ModuleId, string>;
