"use client";
import { X } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { VerrouMarque } from "@/frontend/components/brand";
import { cn } from "@/frontend/lib/cn";
import { useReducedMotion } from "@/frontend/hooks/use-reduced-motion";
import { durations, easings } from "@/frontend/lib/tokens";
import { ButtonTech } from "../signature/button-tech";

export interface NavLink {
  href: string;
  label: string;
}

export interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
  navLinks: NavLink[];
}

// Menu mobile plein écran : cascade 50ms par lien, focus piégé en boucle,
// fermeture par Escape, overlay, bouton ou lien. Les animations sont
// coupées si le système les réduit.
export function MobileNav({ isOpen, onClose, navLinks }: MobileNavProps) {
  const animationsReduites = useReducedMotion();
  const boutonFermerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    boutonFermerRef.current?.focus();

    const gereClavier = (evenement: KeyboardEvent): void => {
      if (evenement.key === "Escape") {
        onClose();
        return;
      }
      if (evenement.key !== "Tab") return;

      const menu = document.getElementById("mobile-nav");
      if (!menu) return;
      const focusables = menu.querySelectorAll<HTMLElement>(
        'a, button, [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) return;
      const premier = focusables[0] as HTMLElement;
      const dernier = focusables[focusables.length - 1] as HTMLElement;

      if (evenement.shiftKey && document.activeElement === premier) {
        evenement.preventDefault();
        dernier.focus();
      } else if (!evenement.shiftKey && document.activeElement === dernier) {
        evenement.preventDefault();
        premier.focus();
      }
    };

    document.addEventListener("keydown", gereClavier);
    return () => document.removeEventListener("keydown", gereClavier);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: animationsReduites ? 0 : durations.standard }}
          onClick={onClose}
          className="bg-fond/95 fixed inset-0 z-50 backdrop-blur-md"
        >
          <div
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navigation"
            data-reveal="masque-cascade"
            onClick={(evenement) => evenement.stopPropagation()}
            className="flex h-full flex-col"
          >
            <div className="flex h-[var(--hauteur-en-tete)] items-center justify-between px-4">
              <Link
                href="/"
                onClick={onClose}
                aria-label="STRUCTURA — Accueil"
                className="rounded-control focus-visible:ring-signal focus-visible:ring-2 focus-visible:outline-none"
              >
                <VerrouMarque format="nom" />
              </Link>
              <button
                ref={boutonFermerRef}
                type="button"
                onClick={onClose}
                aria-label="Fermer le menu"
                className={cn(
                  "rounded-control flex h-12 w-12 items-center justify-center",
                  "text-ink hover:bg-elevated transition-colors",
                  "focus-visible:ring-signal focus-visible:ring-2 focus-visible:outline-none"
                )}
              >
                <X aria-hidden="true" className="h-6 w-6" />
              </button>
            </div>

            <nav aria-label="Navigation mobile" className="flex-1 px-4 py-8">
              <motion.ul
                initial="masquee"
                animate="visible"
                exit="sortie"
                variants={{
                  masquee: {},
                  visible: {
                    transition: { staggerChildren: animationsReduites ? 0 : durations.stagger },
                  },
                  sortie: {
                    transition: {
                      staggerChildren: animationsReduites ? 0 : durations.stagger / 2,
                      staggerDirection: -1,
                    },
                  },
                }}
                data-reveal="masque-cascade"
                className="space-y-6"
              >
                {navLinks.map((lien) => (
                  <motion.li
                    key={lien.href}
                    variants={{
                      masquee: { opacity: 0, x: -20 },
                      visible: {
                        opacity: 1,
                        x: 0,
                        transition: {
                          duration: animationsReduites ? 0 : durations.reveal,
                          ease: easings.outExpo,
                        },
                      },
                      sortie: {
                        opacity: 0,
                        x: -20,
                        transition: {
                          duration: animationsReduites ? 0 : durations.standard,
                          ease: easings.outExpo,
                        },
                      },
                    }}
                    data-sortie="miroir"
                  >
                    <Link
                      href={lien.href}
                      onClick={onClose}
                      className="font-display text-ink hover:text-signal text-h2 block font-semibold transition-colors"
                    >
                      {lien.label}
                    </Link>
                  </motion.li>
                ))}
              </motion.ul>
            </nav>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{
                duration: animationsReduites ? 0 : durations.reveal,
                delay: animationsReduites
                  ? 0
                  : navLinks.length * durations.stagger + durations.stagger,
              }}
              className="px-4 pb-8"
            >
              <ButtonTech asChild variant="conversion" size="lg" className="w-full">
                <Link href="/devis" onClick={onClose}>
                  Demander un devis
                </Link>
              </ButtonTech>
            </motion.div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
