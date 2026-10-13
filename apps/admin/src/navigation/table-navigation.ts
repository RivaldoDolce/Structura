import {
  Boxes,
  ClipboardList,
  Contact,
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
 * encore de droit (portfolio, ébénisterie, immobilier, devis, commandes,
 * chantiers) : ils restent réservés aux rôles d'administration plutôt
 * qu'exposés sur une permission inventée. La permission écrite arrivera avec
 * la phase qui livre le module.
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
        disponible: false,
        icone: FolderTree,
      },
      {
        id: "categories",
        libelle: "Catégories",
        route: "/structure/categories",
        permission: "categories.read",
        disponible: false,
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
        disponible: false,
        icone: FileText,
      },
      {
        id: "medias",
        libelle: "Médiathèque",
        route: "/contenu/medias",
        permission: "media.read",
        disponible: false,
        icone: Image,
      },
      {
        id: "portfolio",
        libelle: "Portfolio",
        route: "/contenu/portfolio",
        permission: null,
        disponible: false,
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
        disponible: false,
        icone: Ruler,
      },
      {
        id: "ebenisterie",
        libelle: "Ébénisterie",
        route: "/catalogue/ebenisterie",
        permission: null,
        disponible: false,
        icone: Hammer,
      },
      {
        id: "immobilier",
        libelle: "Immobilier",
        route: "/catalogue/immobilier",
        permission: null,
        disponible: false,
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
        disponible: false,
        icone: Contact,
      },
      {
        id: "devis",
        libelle: "Devis",
        route: "/relation/devis",
        permission: null,
        disponible: false,
        icone: Receipt,
      },
      {
        id: "commandes",
        libelle: "Commandes",
        route: "/relation/commandes",
        permission: null,
        disponible: false,
        icone: Truck,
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
        route: "/operations/chantiers",
        permission: null,
        disponible: false,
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
        disponible: false,
        icone: Users,
      },
      {
        id: "activite",
        libelle: "Activité",
        route: "/systeme/activite",
        permission: "audit.read",
        disponible: false,
        icone: ScrollText,
      },
      {
        id: "parametres",
        libelle: "Paramètres",
        route: "/systeme/parametres",
        permission: "settings.read",
        disponible: false,
        icone: Settings,
      },
    ],
  },
];
