import { useEffect, useRef, useState } from "react";
import type { DependencyList } from "react";

import { normaliserErreur } from "@/repositories/erreur-repository";
import type { ErreurRepository } from "@/repositories/erreur-repository";

/**
 * Machine d'états commune à tous les écrans du back-office.
 *
 * Quatre états, et pas trois : « interdit » est séparé de « erreur » parce
 * que les suites diffèrent. Une erreur se fait réessayer ; un refus de
 * permission s'explique et se tourne vers un administrateur — présenter les
 * deux comme le même problème ferait réessayer en boucle un opérateur à qui
 * la porte ne s'ouvrira jamais.
 *
 * Le déclenchement est piloté par `dependances`, sur le modèle de
 * `useEffect` : la fonction `charger` n'est jamais suivie par référence,
 * une lambda recréée à chaque rendu ne recharge donc rien.
 *
 * L'état interne mémorise les dépendances du lancement : si elles ont
 * changé depuis, l'affichage retombe sur « chargement » — dérivé, et non
 * écrit — ce qui évite de présenter des données périmées comme fraîches
 * pendant un rechargement, sans provoquer de rendu en cascade.
 */
export type EtatRessource<T> =
  | { statut: "chargement" }
  | { statut: "succes"; donnees: T }
  | { statut: "erreur"; erreur: ErreurRepository }
  | { statut: "interdit"; erreur: ErreurRepository };

/** État mémorisé, indexé par les dépendances du lancement qui l'a produit. */
interface EtatIndexe<T> {
  dependances: DependencyList;
  etat: EtatRessource<T>;
}

export function useRessource<T>(
  charger: () => Promise<T>,
  dependances: DependencyList
): EtatRessource<T> {
  const [interne, setInterne] = useState<EtatIndexe<T>>(() => ({
    dependances,
    etat: { statut: "chargement" },
  }));

  // Dernière version de la fonction : l'effet de chargement lit toujours la
  // plus récente, même si ce n'est pas elle qui a déclenché son exécution.
  const chargerRef = useRef(charger);
  useEffect(() => {
    chargerRef.current = charger;
  }, [charger]);

  useEffect(() => {
    // Drapeau d'annulation : une promesse qui se résout après un changement
    // de ressource ou un démontage ne doit rien écrire dans l'état.
    let actif = true;
    const lancement = dependances;

    void chargerRef.current().then(
      (donnees) => {
        if (actif) {
          setInterne({ dependances: lancement, etat: { statut: "succes", donnees } });
        }
      },
      (cause: unknown) => {
        if (actif) {
          setInterne({ dependances: lancement, etat: versEtatErreur<T>(cause) });
        }
      }
    );

    return () => {
      actif = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tableau de dépendances fourni par l'appelant, identique au contrat de useEffect.
  }, dependances);

  return memeListe(interne.dependances, dependances) ? interne.etat : { statut: "chargement" };
}

/** Égalité structurelle de deux listes de dépendances, au sens de React. */
function memeListe(gauche: DependencyList, droite: DependencyList): boolean {
  return (
    gauche.length === droite.length &&
    gauche.every((valeur, index) => Object.is(valeur, droite[index]))
  );
}

/** Classe une cause de rejet dans l'un des trois états non-happy. */
function versEtatErreur<T>(cause: unknown): EtatRessource<T> {
  const erreur = normaliserErreur(cause);
  return erreur.code === "FORBIDDEN"
    ? { statut: "interdit", erreur }
    : { statut: "erreur", erreur };
}
