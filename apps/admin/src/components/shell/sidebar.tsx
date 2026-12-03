import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { libelleRole } from "@contracts/permissions";

import { ChevronDown } from "lucide-react";

import { LogoStructura } from "@/components/marque/logo-structura";
import { cn } from "@/lib/cn";
import { initiales } from "@/lib/formatage";
import { NAVIGATION } from "@/navigation/table-navigation";
import { cheminAdmin } from "@/navigation/chemins";
import { entreeActive } from "@/navigation/correspondance";
import { filtrerGroupes } from "@/permissions/filtrer-navigation";
import { groupesDeDroits, resuméDeDroits } from "@/domaine/droits";

import type { EntreeNavigation, GroupeNavigation, ModuleId } from "@/types/navigation";
import type { SessionAdmin } from "@/schemas/admin";

export interface ProprietesSidebar {
  session: SessionAdmin;
  /** Notifié après un choix : le tiroir mobile se referme sur la navigation. */
  onNavigation?: () => void;
}

/**
 * Cartouche de session, en pied de colonne.
 *
 * Il répond aux deux questions que personne n'ose poser à voix haute : « qui
 * suis-je ici ? » et « qu'est-ce que j'ai le droit de faire ? ». La seconde se
 * déplie sur place, en familles et avec les mots du contrat — pas en clés
 * `leads.update` que chacun devrait traduire. La liste est bornée en hauteur :
 * un super administrateur compte soixante-trois droits, et ils ne doivent pas
 * faire disparaître la navigation.
 */
function CartoucheSession({
  prenom,
  nom,
  role,
  permissions,
}: {
  prenom: string;
  nom: string;
  role: string;
  /** Clés brutes de la session : le domaine écarte celles qu'il ne connaît pas. */
  permissions: readonly string[];
}) {
  const [ouvert, setOuvert] = useState(false);
  const groupes = groupesDeDroits(permissions);

  return (
    <div className="border-ligne shrink-0 border-t">
      <button
        type="button"
        aria-expanded={ouvert}
        aria-controls="droits-session"
        onClick={() => setOuvert((precedent) => !precedent)}
        className="hover:bg-surface-2 flex w-full items-center gap-2.5 px-4 py-3 text-left transition-colors duration-100"
      >
        <span
          aria-hidden="true"
          className="border-ligne bg-surface-2 text-encre-2 flex size-8 shrink-0 items-center justify-center rounded-xs border font-mono text-xs font-medium"
        >
          {initiales(prenom, nom)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="text-encre block truncate text-sm leading-5 font-medium">
            {prenom} {nom}
          </span>
          <span className="text-encre-2 block truncate text-xs leading-4">
            {role} · {resuméDeDroits(permissions)}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "text-encre-3 size-4 shrink-0 transition-transform duration-100",
            ouvert && "rotate-180"
          )}
          strokeWidth={1.75}
        />
      </button>

      {ouvert ? (
        <div
          id="droits-session"
          role="group"
          aria-label="Droits de la session"
          className="border-ligne entree-revelation max-h-64 overflow-y-auto border-t px-4 py-3"
        >
          {groupes.length === 0 ? (
            <p className="text-encre-2 text-xs leading-4">Aucun droit pour ce rôle.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {groupes.map((groupe) => (
                <li key={groupe.famille}>
                  <p className="text-encre-3 font-mono text-xs leading-4">{groupe.famille}</p>
                  <ul className="mt-1 flex flex-col gap-0.5">
                    {groupe.droits.map((droit) => (
                      <li key={droit.permission} className="text-encre-2 text-xs leading-4">
                        {droit.libelle}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Colonne de navigation — v4 « atelier ».
 *
 * La colonne est coulée contre le bord gauche, séparée par un filet : c'est
 * le port d'attache de la console, pas une carte posée sur une scène. La
 * marque ouvre la colonne, le profil la ferme : deux repères fixes entre
 * lesquels la navigation défile.
 *
 * Trois états distincts pour une entrée, jamais deux :
 * — module livré et autorisé : un lien ;
 * — module livré mais interdit : rien ne s'affiche ;
 * — module non livré : le libellé reste lisible, avec la mention « Bientôt »
 * et sans lien. Un lien qui ne mène nulle part apprend à l'opérateur à ne
 * plus croire aux liens.
 *
 * L'entrée active est marquée par trois signes concordants — fond enfoncé,
 * encre pleine, liseré latérite — et par `aria-current`. L'accent reste
 * rare : la colonne entière ne compte qu'un liseré à la fois.
 */
export function Sidebar({ session, onNavigation }: ProprietesSidebar) {
  const { pathname } = useLocation();
  // Une seule question par rendu : « quelle entrée est active ? ». La réponse
  // est la plus spécifique du chemin, pas la première qui commence bien.
  const actif = entreeActive(pathname);
  const { utilisateur } = session;
  const groupes = filtrerGroupes(NAVIGATION, utilisateur.role);

  if (groupes.length === 0) {
    return <nav aria-label="Navigation principale" />;
  }

  return (
    <nav
      aria-label="Navigation principale"
      className="flex h-full flex-col overflow-hidden"
    >
      <div className="border-ligne flex shrink-0 items-center gap-2.5 border-b px-4 py-3">
        <LogoStructura taille={28} />
        <div className="min-w-0">
          <p className="text-encre font-display truncate text-sm leading-5 font-semibold">
            Structura
          </p>
          <p className="text-encre-3 font-mono text-xs leading-4">Back-office</p>
        </div>
      </div>

      <ol className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-2 py-4">
        {groupes.map((groupe) => (
          <li key={groupe.id}>
            <Groupe groupe={groupe} actif={actif} onNavigation={onNavigation} />
          </li>
        ))}
      </ol>

      <CartoucheSession
        prenom={utilisateur.prenom ?? ""}
        nom={utilisateur.nom}
        role={libelleRole(utilisateur.role)}
        permissions={session.permissions}
      />
    </nav>
  );
}

interface ProprietesGroupe {
  groupe: GroupeNavigation;
  actif: ModuleId | null;
  onNavigation?: () => void;
}

function Groupe({ groupe, actif, onNavigation }: ProprietesGroupe) {
  const identifiant = `groupe-navigation-${groupe.id}`;
  return (
    <div>
      <h2
        id={identifiant}
        className="text-encre-3 px-2 pb-1.5 text-xs leading-4 font-medium"
      >
        {groupe.libelle}
      </h2>
      <ul aria-labelledby={identifiant} className="flex flex-col gap-px">
        {groupe.entrees.map((entree) => (
          <Entree key={entree.id} entree={entree} actif={actif} onNavigation={onNavigation} />
        ))}
      </ul>
    </div>
  );
}

interface ProprietesEntree {
  entree: EntreeNavigation;
  actif: ModuleId | null;
  onNavigation?: () => void;
}

function Entree({ entree, actif, onNavigation }: ProprietesEntree) {
  const Icone = entree.icone;
  const courant = actif === entree.id;
  const style = "flex h-11 items-center gap-2.5 rounded-md px-2 text-sm lg:h-8";

  if (!entree.disponible) {
    return (
      <li
        aria-disabled="true"
        className={cn(style, "text-encre-3 cursor-default")}
        title="Module non livré"
      >
        <Icone aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
        <span className="truncate">{entree.libelle}</span>
        <span className="text-encre-3 ml-auto font-mono text-xs">Bientôt</span>
      </li>
    );
  }

  return (
    <li>
      <Link
        to={cheminAdmin(entree.route)}
        onClick={onNavigation}
        // La scène change par une View Transition ; le chrome (sidebar,
        // topbar) reste immobile. Les navigateurs sans API retombent sur
        // l'entrée `entree-scene`, sans erreur.
        viewTransition
        aria-current={courant ? "page" : undefined}
        className={cn(
          style,
          "hover:bg-surface-2 text-encre-2 transition-colors duration-100",
          // Actif : le fond s'enfonce d'un cran, l'encre passe au plein, et
          // un liseré de 2 px prend la place vacante du filet.
          courant && "bg-surface-2 carte-liser text-encre font-medium"
        )}
      >
        <Icone
          aria-hidden="true"
          className={cn("size-4 shrink-0", courant ? "text-accent" : "text-encre-3")}
          strokeWidth={1.75}
        />
        <span className="truncate">{entree.libelle}</span>
      </Link>
    </li>
  );
}
