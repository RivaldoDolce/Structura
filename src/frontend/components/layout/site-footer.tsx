import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { VerrouMarque } from "@/frontend/components/brand";
import { cn } from "@/frontend/lib/cn";
import type { SectionPublique } from "@/lib/data/types-publics";
import { CONTACT, MARQUE_ACTIVITES, MARQUE_BASELINE } from "@/shared/constants/site";

export interface SiteFooterProps {
  telephone?: string;
  email?: string;
  className?: string;
  /**
   * Sections publiées fournies par le serveur. Sans cette prop, le pied de page
   * conserve la liste statique historique, utile aux tests et aux aperçus
   * isolés. Avec elle, la colonne Services suit la projection publique.
   */
  sections?: readonly SectionPublique[];
}

interface ColonnePied {
  titre: string;
  liens: { href: string; label: string }[];
}

const COLONNES: ColonnePied[] = [
  {
    titre: "Services",
    liens: [
      { href: "/ingenierie", label: "Ingénierie structure" },
      { href: "/ebenisterie", label: "Ébénisterie d'art" },
      { href: "/plans", label: "Plans de construction" },
      { href: "/immobilier", label: "Immobilier" },
      { href: "/devis", label: "Devis gratuit" },
    ],
  },
  {
    titre: "Entreprise",
    liens: [
      { href: "/a-propos", label: "À propos" },
      { href: "/portfolio", label: "Portfolio" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    titre: "Ressources",
    liens: [
      { href: "/plans", label: "Catalogue de plans" },
      { href: "/contact", label: "Poser une question" },
    ],
  },
  {
    titre: "Légal",
    liens: [
      { href: "/legal/mentions-legales", label: "Mentions légales" },
      { href: "/legal/cgv", label: "CGV" },
      { href: "/legal/confidentialite", label: "Confidentialité" },
    ],
  },
];

function colonnesPied(sections?: readonly SectionPublique[]): ColonnePied[] {
  if (!sections) return COLONNES;

  const services = [...sections]
    .filter((section) => section.publie)
    .sort((a, b) => a.ordre - b.ordre || a.nom.localeCompare(b.nom, "fr"))
    .map((section) => ({
      href: `/${section.slug}`,
      label: section.nom,
    }));

  return COLONNES.map((colonne) =>
    colonne.titre === "Services"
      ? {
          ...colonne,
          liens: [
            ...services,
            { href: "/plans", label: "Plans de construction" },
            { href: "/devis", label: "Devis gratuit" },
          ],
        }
      : colonne
  );
}

/**
 * Pied de page institutionnel (charte, page 9) : la planche de marque complète
 * — nom, baseline, ligne d'activités — à sa taille « grand format », les
 * coordonnées en cartouche mono, la navigation en colonnes, et la ligne légale
 * au dernier rang.
 *
 * Les mentions d'immatriculation (forme juridique, RCCM, NIU) ne sont pas
 * inventées ici : la charte les marque « à compléter après l'immatriculation ».
 */
export function SiteFooter({
  telephone = CONTACT.telephone,
  email = CONTACT.email,
  className,
  sections,
}: SiteFooterProps) {
  const annee = new Date().getFullYear();
  const colonnes = colonnesPied(sections);
  // Composition d'affichage : indicatif puis groupes de trois ; un numéro
  // hors gabarit est affiché brut, jamais bloqué.
  const telephoneAffiche = telephone.replace(/(\+\d{3})(\d{3})(\d{3})(\d{3})/, "$1 $2 $3 $4");

  return (
    <footer
      role="contentinfo"
      aria-label="Pied de page STRUCTURA"
      className={cn("border-line bg-surface border-t", className)}
    >
      <div className="max-w-content mx-auto px-4 py-16 md:px-6 md:py-24">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          {/* Planche de marque : le bloc complet, jamais une reprise en texte. */}
          <div className="md:col-span-5">
            <VerrouMarque
              format="bloc"
              dimensionnement="fluide"
              legende={`STRUCTURA — ${MARQUE_BASELINE} — ${MARQUE_ACTIVITES}`}
            />

            <div className="text-ink-soft mt-8 space-y-3 text-sm">
              <p className="flex items-start gap-3">
                <MapPin aria-hidden="true" className="text-signal mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {CONTACT.ville}
                  <br />
                  {CONTACT.pays}
                </span>
              </p>
              <a
                href={`tel:${telephone}`}
                className="hover:text-ink flex items-center gap-3 transition-colors"
              >
                <Phone aria-hidden="true" className="text-signal h-4 w-4" />
                <span>{telephoneAffiche}</span>
              </a>
              <a
                href={`mailto:${email}`}
                className="hover:text-ink flex items-center gap-3 transition-colors"
              >
                <Mail aria-hidden="true" className="text-signal h-4 w-4" />
                <span>{email}</span>
              </a>
            </div>
          </div>

          <nav
            aria-label="Navigation du pied de page"
            className="grid grid-cols-2 gap-8 md:col-span-7 md:grid-cols-4 md:gap-6"
          >
            {colonnes.map((colonne) => (
              <div key={colonne.titre}>
                <h3 className="text-mono-xs text-ink-mute font-mono uppercase">{colonne.titre}</h3>
                <ul className="mt-4 space-y-3">
                  {colonne.liens.map((lien) => (
                    <li key={`${lien.href}-${lien.label}`}>
                      <Link
                        href={lien.href}
                        className="st-lien text-ink-soft hover:text-ink text-sm transition-colors"
                      >
                        {lien.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="border-line mt-16 border-t pt-8">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
            <p className="text-ink-mute text-sm">
              © {annee} STRUCTURA. Tous droits réservés.
            </p>
            <p className="text-mono-xs text-ink-mute font-mono uppercase">
              {MARQUE_ACTIVITES}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
