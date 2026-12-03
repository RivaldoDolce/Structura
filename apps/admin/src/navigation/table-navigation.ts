import {
  Boxes,
  ClipboardList,
  Contact,
  CreditCard,
  FileText,
  FolderTree,
  Hammer,
  Image,
  LayoutDashboard,
  Package,
  Receipt,
  Ruler,
  ScrollText,
  Settings,
  Tags,
  Truck,
  Users,
} from "lucide-react";

import type { GroupeNavigation } from "@/types/navigation";

/**
 * Table de navigation du back-office (cahier §46).
 *
 * Elle est la seule source de vérité de l'architecture administrative :
 * la sidebar, la palette de commandes et le fil d'Ariane la consomment. Une
 * entrée ajoutée ici apparaît partout — et nulle part ailleurs.
 *
 * `disponible: false` = module prévu mais pas encore livré. L'entrée reste
 * visible et étiquetée « Bientôt » : elle explique l'absence du module
 * au lieu de laisser un opérateur se demander où il est passé. Un lien mort
 * ou un module invisible sans explication sont tous deux des défauts.
 *
 * Les routes sont celles du cahier ; le préfixe `/admin` est ajouté par la
 * sidebar et par le routeur, jamais écrit en dur ici.
 *
 * `permission: null` marque les modules dont le cahier §28.1 ne définit pas
 * encore de droit (chantiers) : ils restent réservés aux rôles
 * d'administration plutôt qu'exposés sur une permission inventée. La
 * permission écrite arrivera avec la phase qui livre le module.
 */
export const NAVIGATION: GroupeNavigation[] = [
  {
    id: "accueil",
    libelle: "Accueil",
    entrees: [
      {
        id: "dashboard",
        libelle: "Tableau de bord",
        route: "/",
        permission: "dashboard.read",
        disponible: true,
        icone: LayoutDashboard,
      },
    ],
  },
  {
    id: "structure",
    libelle: "Structure",
    entrees: [
      {
        id: "sections",
        libelle: "Sections",
        route: "/structure/sections",
        permission: "sections.read",
        disponible: true,
        icone: FolderTree,
      },
      {
        id: "categories",
        libelle: "Catégories",
        route: "/structure/categories",
        // Les catégories d'une section s'ouvrent sous la route des sections :
        // c'est bien le module catégories qui doit être éclairé là-bas.
        sousRoutes: ["/structure/sections/:sectionId/categories"],
        permission: "categories.read",
        disponible: true,
        icone: Tags,
      },
    ],
  },
  {
    id: "contenu",
    libelle: "Contenu",
    entrees: [
      {
        id: "contenus",
        libelle: "Contenus",
        route: "/contenus",
        permission: "content.read",
        disponible: true,
        icone: FileText,
      },
      {
        id: "medias",
        libelle: "Médiathèque",
        route: "/contenu/medias",
        permission: "media.read",
        disponible: true,
        icone: Image,
      },
      {
        id: "portfolio",
        libelle: "Portfolio",
        route: "/contenu/portfolio",
        permission: "portfolio.read",
        disponible: true,
        icone: Boxes,
      },
    ],
  },
  {
    id: "catalogue",
    libelle: "Catalogue",
    entrees: [
      {
        id: "plans",
        libelle: "Plans",
        route: "/catalogue/plans",
        permission: "plans.read",
        disponible: true,
        icone: Ruler,
      },
      {
        id: "ebenisterie",
        libelle: "Ébénisterie",
        route: "/catalogue/ebenisterie",
        permission: "ebenisterie.read",
        disponible: true,
        icone: Hammer,
      },
      {
        id: "immobilier",
        libelle: "Immobilier",
        route: "/catalogue/immobilier",
        permission: "immobilier.read",
        disponible: true,
        icone: Package,
      },
    ],
  },
  {
    id: "relation-client",
    libelle: "Relation client",
    entrees: [
      {
        id: "leads",
        libelle: "Leads",
        route: "/leads",
        permission: "leads.read",
        disponible: true,
        icone: Contact,
      },
      {
        id: "devis",
        libelle: "Devis",
        route: "/devis",
        permission: "devis.read",
        disponible: true,
        icone: Receipt,
      },
      {
        id: "commandes",
        libelle: "Commandes",
        route: "/commandes",
        permission: "commandes.read",
        disponible: true,
        icone: Truck,
      },
      {
        id: "paiements",
        libelle: "Paiements",
        route: "/paiements",
        permission: "paiements.read",
        disponible: true,
        icone: CreditCard,
      },
    ],
  },
  {
    id: "operations",
    libelle: "Opérations",
    entrees: [
      {
        id: "chantiers",
        libelle: "Chantiers",
        route: "/chantiers",
        permission: "chantiers.read",
        disponible: true,
        icone: ClipboardList,
      },
    ],
  },
  {
    id: "systeme",
    libelle: "Système",
    entrees: [
      {
        id: "utilisateurs",
        libelle: "Utilisateurs",
        route: "/systeme/utilisateurs",
        permission: "users.read",
        disponible: true,
        icone: Users,
      },
      {
        id: "activite",
        libelle: "Activité",
        route: "/systeme/activite",
        permission: "audit.read",
        disponible: true,
        icone: ScrollText,
      },
      {
        id: "parametres",
        libelle: "Paramètres",
        route: "/systeme/parametres",
        permission: "settings.read",
        disponible: true,
        icone: Settings,
      },
    ],
  },
];
