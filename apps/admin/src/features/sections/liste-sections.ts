import type { SectionMetier } from "@/schemas/section";

/**
 * Manipulations de la liste affichée, isolées de l'interface.
 *
 * Ce sont des transformations pures : on peut donc affirmer, et vérifier par
 * test, ce que l'écran montre après la réponse du service — sans monter un
 * rendu ni se fier à une capture d'écran.
 */

/**
 * Remplace une ligne par la version que le service vient de renvoyer.
 *
 * La réponse du service fait foi pour cette ligne, et pour elle seule : une
 * publication ne réordonne pas la file, et n'ajoute pas une section qu'on ne
 * connaissait pas à une place devinée — la prochaine lecture s'en chargera.
 */
export function remplacerSection(
  liste: readonly SectionMetier[],
  section: SectionMetier
): SectionMetier[] {
  if (!liste.some((candidate) => candidate.id === section.id)) {
    return [...liste];
  }
  return liste.map((candidate) => (candidate.id === section.id ? section : candidate));
}

/** Sens d'un déplacement unitaire : vers le haut, ou vers le bas. */
export type Sens = -1 | 1;

/**
 * Ordre complet après déplacement d'une ligne d'un rang (cahier §11.3).
 *
 * Le contrat de réordonnancement reçoit toujours l'ordre entier parce que le
 * serveur réécrit toutes les positions en une transaction. Rendre `null` en
 * butée de liste, plutôt qu'un ordre amputé, garantit qu'aucun appel ne peut
 * laisser deux sections au même rang.
 */
export function ordreDeplace(
  liste: readonly SectionMetier[],
  rang: number,
  sens: Sens
): string[] | null {
  const destination = rang + sens;
  if (rang < 0 || rang >= liste.length || destination < 0 || destination >= liste.length) {
    return null;
  }

  const identifiants = liste.map((section) => section.id);
  const deplacee = identifiants.splice(rang, 1);
  identifiants.splice(destination, 0, ...deplacee);
  return identifiants;
}
