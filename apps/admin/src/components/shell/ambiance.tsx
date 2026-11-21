import { useEffect, useRef } from "react";
import type { RefObject } from "react";

/**
 * Ambiance de la console — v3.1 « NEXUS ».
 *
 * Quatre lumières, aucune décoration de composant : deux aurores lentes en
 * profondeur, un halo d'accent qui suit le pointeur, et une ligne de balayage
 * qui traverse la scène. Le tout est `aria-hidden` et `pointer-events: none` :
 * c'est une lumière derrière le travail, pas une couche avec laquelle on
 * interagit.
 *
 * Le halo et le projecteur de carte sont écrits directement en variables CSS,
 * hors du cycle React : un rendu par frame pour suivre une souris serait un
 * gaspillage pur, et ferait remonter chaque pixel de la page dans le
 * reconcileur. La boucle s'arrête dès que le pointeur est immobile.
 */
export function Ambiance() {
  const reference = useRef<HTMLDivElement>(null);
  usePointeurAmbiant(reference);

  return (
    <div ref={reference} aria-hidden="true" className="ambiance">
      <div className="ambiance-aurore ambiance-aurore-nord" />
      <div className="ambiance-aurore ambiance-aurore-sud" />
      <div className="ambiance-sol" />
      <div className="ambiance-voile" />
      <div className="ambiance-halo" />
      <div className="ambiance-balayage" />
    </div>
  );
}

/** Vitesse de poursuite du halo : proche d'un traînage de lumière, sans retard perçu. */
const INERTIE = 0.085;

/** Distance sous laquelle le halo est considéré comme arrivé. */
const SEUIL_IMMOBILE = 0.4;

/**
 * Suit le pointeur et projette une lumière sur la carte survolée.
 *
 * Deux effets pour un seul écouteur : le halo global converge vers le
 * pointeur par interpolation, et la carte sous le curseur reçoit ses
 * coordonnées locales (`--carte-x`, `--carte-y`) que la feuille de style
 * transforme en projecteur. Aucun état React n'est écrit.
 *
 * Désactivé si l'opérateur a demandé moins de mouvement ou si le pointeur est
 * grossier (tactile) : une lumière qui suit un doigt n'a pas de sens.
 */
function usePointeurAmbiant(reference: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const racine = reference.current;
    if (racine === null) {
      return;
    }

    const mouvementReduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointeurGrossier = window.matchMedia("(pointer: coarse)").matches;
    if (mouvementReduit || pointeurGrossier) {
      return;
    }

    let cibleX = Math.round(window.innerWidth * 0.62);
    let cibleY = Math.round(window.innerHeight * 0.16);
    let haloX = cibleX;
    let haloY = cibleY;
    let image = 0;
    let carteCourante: HTMLElement | null = null;

    const poserHalo = (): void => {
      racine.style.setProperty("--pointeur-x", `${haloX}px`);
      racine.style.setProperty("--pointeur-y", `${haloY}px`);
    };

    const oublierCarte = (): void => {
      if (carteCourante === null) {
        return;
      }
      carteCourante.style.removeProperty("--carte-x");
      carteCourante.style.removeProperty("--carte-y");
      carteCourante = null;
    };

    const animer = (): void => {
      haloX += (cibleX - haloX) * INERTIE;
      haloY += (cibleY - haloY) * INERTIE;
      poserHalo();

      if (Math.abs(cibleX - haloX) > SEUIL_IMMOBILE || Math.abs(cibleY - haloY) > SEUIL_IMMOBILE) {
        image = requestAnimationFrame(animer);
      } else {
        image = 0;
      }
    };

    const reveiller = (): void => {
      if (image === 0) {
        image = requestAnimationFrame(animer);
      }
    };

    const surDeplacement = (evenement: PointerEvent): void => {
      cibleX = evenement.clientX;
      cibleY = evenement.clientY;
      reveiller();

      const cible = evenement.target;
      const carte =
        cible instanceof Element ? (cible.closest(".carte-lumiere") as HTMLElement | null) : null;

      if (carte !== carteCourante) {
        oublierCarte();
        carteCourante = carte;
      }

      if (carte !== null) {
        const cadre = carte.getBoundingClientRect();
        carte.style.setProperty("--carte-x", `${evenement.clientX - cadre.left}px`);
        carte.style.setProperty("--carte-y", `${evenement.clientY - cadre.top}px`);
      }
    };

    const surSortie = (): void => {
      oublierCarte();
      cibleX = Math.round(window.innerWidth * 0.62);
      cibleY = Math.round(window.innerHeight * 0.16);
      reveiller();
    };

    poserHalo();
    window.addEventListener("pointermove", surDeplacement, { passive: true });
    window.addEventListener("pointerout", surSortie);

    return () => {
      window.removeEventListener("pointermove", surDeplacement);
      window.removeEventListener("pointerout", surSortie);
      if (image !== 0) {
        cancelAnimationFrame(image);
      }
      oublierCarte();
    };
  }, [reference]);
}
