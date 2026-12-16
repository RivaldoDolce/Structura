"use client";
import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { VerrouMarque } from "@/frontend/components/brand";
import { ButtonTech } from "@/frontend/components/signature/button-tech";
import { cn } from "@/frontend/lib/cn";
import { useReducedMotion } from "@/frontend/hooks/use-reduced-motion";
import { NAVIGATION } from "@/shared/constants/navigation";
import { CONTACT } from "@/shared/constants/site";
import { MobileNav } from "./mobile-nav";
import type { NavLink } from "./mobile-nav";

// Le header vitrine met en avant les pages métier ; l'accueil est atteint via
// le verrou de marque, le tunnel de conversion via l'appel à l'action dédié.
const LIENS_NAVIGATION: NavLink[] = NAVIGATION.public.filter(
  (lien) => lien.href !== "/" && lien.href !== "/contact"
);

// Deux seuils de défilement (V3 §5.6), jamais simultanés : le fond se densifie
// dès que le titre du hero quitte le haut de l'écran, et la barre ne se
// compacte qu'une fois le défilement engagé.
const SEUIL_FLOU = 24;
// Le bandeau de marque n'existe qu'à partir de `md`, et son seuil de bascule est
// vérifié contre sa hauteur par `charte.test.ts` : un défilement de 96 px ne
// doit jamais tronquer les 176 px du verrou complet.
const SEUIL_COMPACT = 96;

/**
 * En-tête fixe — le bandeau de marque de la charte (page 8 du PDF).
 *
 * Tant que la page n'a pas défilé, la barre prend la hauteur du bandeau
 * (`--hauteur-en-tete-bandeau`, 176 px) : c'est le seul endroit du site où le
 * verrou complet — nom, baseline et ligne d'activités — se lit à sa taille de
 * référence, et l'appel à l'action latérite s'y pose à l'extrême droite. Une
 * fois le défilement engagé, la barre retombe à `--hauteur-en-tete` (72 px) et
 * le verrou au nom seul : la charte veut bien un logo imposant, pas un bandeau
 * qui mange la lecture.
 *
 * La page courante est signalée par `aria-current`, seul état visuel du trait —
 * `.st-lien` reste l'unique définition du soulignement.
 */
export function SiteHeader() {
  const [defile, setDefile] = useState(false);
  const [compact, setCompact] = useState(false);
  const [menuOuvert, setMenuOuvert] = useState(false);
  const animationsReduites = useReducedMotion();
  const chemin = usePathname();

  useEffect(() => {
    const actualise = (): void => {
      setDefile(window.scrollY > SEUIL_FLOU);
      setCompact(window.scrollY > SEUIL_COMPACT);
    };
    actualise();
    window.addEventListener("scroll", actualise, { passive: true });
    return () => window.removeEventListener("scroll", actualise);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOuvert ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOuvert]);

  return (
    <>
      <header
        role="banner"
        aria-label="En-tête du site STRUCTURA"
        data-compact={compact ? "true" : "false"}
        className={cn(
          "fixed top-0 right-0 left-0 z-40 border-b",
          compact
            ? "h-[var(--hauteur-en-tete)]"
            : "h-[var(--hauteur-en-tete)] md:h-[var(--hauteur-en-tete-bandeau)]",
          defile ? "border-line bg-fond/92 backdrop-blur-md" : "border-transparent",
          // Propriétés nommées, jamais `all` : la hauteur est animable sans
          // reflow du document, l'en-tête étant hors du flux.
          !animationsReduites &&
            "duration-standard ease-out-expo transition-[background-color,border-color,backdrop-filter,height]"
        )}
      >
        <div className="max-w-content mx-auto h-full w-full px-4 md:px-6">
          {/* Grille 3 zones : verrou à l'extrême gauche, navigation centrée,
              appel à l'action à l'extrême droite. Le conteneur est borné
              (`max-w-*`) et rempli (`w-full`) : sans cela, la grille s'étire sur
              toute la fenêtre large et le verrou dérive de l'aplomb du contenu
              au lieu d'en être le point d'ancrage. */}
          <div data-barre className="grid h-full grid-cols-[auto_1fr_auto] items-center gap-4">
            <Link
              href="/"
              aria-label="STRUCTURA — Accueil"
              className="rounded-control focus-visible:ring-signal group/verrou flex items-center focus-visible:ring-2 focus-visible:outline-none"
            >
              {/* Deux rendus, un seul visible : changer de fichier au petit
                  écran par JavaScript ferait sauter la mise en page. */}
              <VerrouMarque format="nom" priority={!compact} className="md:hidden" />
              <span className="hidden md:block">
                {compact ? <VerrouMarque format="nom" /> : <VerrouMarque format="blocCompact" />}
              </span>
            </Link>

            <nav
              aria-label="Navigation principale"
              className="hidden items-center justify-center gap-8 md:flex"
            >
              {LIENS_NAVIGATION.map((lien) => (
                <Link
                  key={lien.href}
                  href={lien.href}
                  aria-current={chemin === lien.href ? "page" : undefined}
                  className="st-lien text-ink-soft hover:text-ink duration-micro text-sm font-medium transition-colors"
                >
                  {lien.label}
                </Link>
              ))}
            </nav>

            <div className="hidden flex-col items-end gap-2 md:flex">
              <span
                data-cartouche-contact
                className="st-cartouche text-ink-mute hidden items-center gap-3 lg:flex"
              >
                <a
                  href={`tel:${CONTACT.telephone}`}
                  className="hover:text-signal transition-colors"
                  aria-label={`Appeler STRUCTURA au ${CONTACT.telephone}`}
                >
                  {CONTACT.telephone}
                </a>
                <span aria-hidden="true" className="bg-line h-3 w-px" />
                <a
                  href={`mailto:${CONTACT.email}`}
                  className="hover:text-signal transition-colors"
                  aria-label={`Écrire à STRUCTURA à ${CONTACT.email}`}
                >
                  {CONTACT.email}
                </a>
              </span>
              <ButtonTech asChild variant="conversion" size="sm">
                <Link href="/devis">Demander un devis</Link>
              </ButtonTech>
            </div>

            <button
              type="button"
              onClick={() => setMenuOuvert((ouvert) => !ouvert)}
              aria-label={menuOuvert ? "Fermer le menu" : "Ouvrir le menu"}
              aria-expanded={menuOuvert}
              aria-controls="mobile-nav"
              className={cn(
                "rounded-control flex h-12 w-12 items-center justify-center",
                // En dessous de `md`, la navigation et l'appel à l'action sont
                // absents : le bouton se retrouve seul dans la colonne centrale.
                // Sans `justify-self-end`, il quitterait le bord droit.
                "justify-self-end",
                "text-ink hover:bg-elevated transition-colors",
                "focus-visible:ring-signal focus-visible:ring-2 focus-visible:outline-none",
                "md:hidden"
              )}
            >
              <Menu aria-hidden="true" className="h-6 w-6" />
            </button>
          </div>
        </div>
      </header>

      <MobileNav
        isOpen={menuOuvert}
        onClose={() => setMenuOuvert(false)}
        navLinks={LIENS_NAVIGATION}
      />
    </>
  );
}
