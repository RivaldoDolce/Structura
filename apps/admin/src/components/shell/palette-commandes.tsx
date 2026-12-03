import { useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Link } from "react-router-dom";
import { CornerDownLeft } from "lucide-react";

import { cn } from "@/lib/cn";
import { cheminAdmin } from "@/navigation/chemins";
import { NAVIGATION } from "@/navigation/table-navigation";
import { filtrerEntrees } from "@/permissions/filtrer-navigation";

import type { SessionAdmin } from "@/schemas/admin";
import type { EntreeNavigation } from "@/types/navigation";

export interface ProprietesPalette {
  session: SessionAdmin;
  ouverte: boolean;
  onFermer: () => void;
}

/**
 * Palette de commandes (`⌘K`).
 *
 * Elle liste exactement ce que la navigation liste, moins les modules non
 * livrés : ici, une entrée est une promesse d'y aller tout de suite. Un
 * module « bientôt » dans une palette ferait perdre le temps de l'opérateur
 * pour rien — c'est le rôle de la sidebar, pas celui d'un raccourci.
 *
 * La couche modale est Radix : piège de focus, `Échap`, retour du focus au
 * déclencheur. Ces trois comportements sont trop faciles à rater pour être
 * réécrits à la main.
 */
export function PaletteCommandes({ session, ouverte, onFermer }: ProprietesPalette) {
  const [recherche, setRecherche] = useState("");

  const resultats = useMemo(() => {
    const accessibles = filtrerEntrees(
      NAVIGATION.flatMap((groupe) => groupe.entrees),
      session.utilisateur.role
    ).filter((entree) => entree.disponible);
    const terme = recherche.trim().toLocaleLowerCase("fr");
    if (terme.length === 0) {
      return accessibles;
    }
    return accessibles.filter((entree) => entree.libelle.toLocaleLowerCase("fr").includes(terme));
  }, [recherche, session.utilisateur.role]);

  return (
    <Dialog.Root
      open={ouverte}
      onOpenChange={(suivant) => {
        // Refermer remet la recherche à zéro : rouvrir doit proposer la
        // navigation complète, pas le filtrage de la dernière session.
        if (!suivant) {
          setRecherche("");
        }
        onFermer();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="bg-overlay fixed inset-0 z-40 backdrop-blur-[1px]" />
        <Dialog.Content
          aria-label="Recherche d'écran"
          className={cn(
            // La couche posée au-dessus du travail est la seule à avoir droit
            // à une ombre : sans elle, on ne sait plus sur quel plan on tape.
            "border-ligne bg-surface shadow-survol fixed top-1/4 left-1/2 z-50 w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-md border"
          )}
        >
          <Dialog.Title className="sr-only">Recherche d'écran</Dialog.Title>
          <Dialog.Description className="sr-only">
            Tapez le nom d'un écran pour y accéder.
          </Dialog.Description>

          <input
            type="text"
            value={recherche}
            onChange={(evenement) => setRecherche(evenement.target.value)}
            placeholder="Rechercher un écran"
            aria-label="Rechercher un écran"
            autoFocus
            className="border-ligne text-encre placeholder:text-encre-3 h-12 w-full border-b bg-transparent px-4 text-sm focus:outline-none"
          />

          {resultats.length === 0 ? (
            <p className="text-encre-2 px-4 py-6 text-center text-sm">
              Aucun écran ne correspond à « {recherche.trim()} ».
            </p>
          ) : (
            <ul className="max-h-72 overflow-y-auto py-1">
              {resultats.map((entree) => (
                <li key={entree.id}>
                  <Resultat entree={entree} onFermer={onFermer} />
                </li>
              ))}
            </ul>
          )}

          <div
            aria-hidden="true"
            className="border-ligne text-encre-3 flex items-center gap-3 border-t px-4 py-2 font-mono ] uppercase text-xs"
          >
            <Touche>↑</Touche>
            <Touche>↓</Touche>
            <span>naviguer</span>
            <Touche>↵</Touche>
            <span>ouvrir</span>
            <Touche>échap</Touche>
            <span>fermer</span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Resultat({ entree, onFermer }: { entree: EntreeNavigation; onFermer: () => void }) {
  const Icone = entree.icone;
  return (
    <Link
      to={cheminAdmin(entree.route)}
      onClick={onFermer}
      className="group text-encre-2 hover:bg-surface-2 hover:text-encre flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors duration-100"
    >
      <Icone aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
      {entree.libelle}
      <CornerDownLeft
        aria-hidden="true"
        className="text-encre-3 ml-auto size-3.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
        strokeWidth={1.75}
      />
    </Link>
  );
}

/** Touche du clavier, en pastille mono : un repère de lecture, pas un bouton. */
function Touche({ children }: { children: string }) {
  return (
    <kbd className="border-ligne bg-surface-2 text-encre-2 rounded-sm border px-1 py-0.5 text-xs">
      {children}
    </kbd>
  );
}
