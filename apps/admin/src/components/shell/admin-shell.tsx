import { useCallback, useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import { EtatInterdit } from "@/components/etat";
import { Ambiance } from "@/components/shell/ambiance";
import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";
import { FilAriane } from "@/components/shell/fil-ariane";
import { PaletteCommandes } from "@/components/shell/palette-commandes";
import { useTheme } from "@/hooks/use-theme";

import { peut } from "@contracts/permissions";

import type { ReactNode } from "react";
import type { SessionAdmin } from "@/schemas/admin";

export interface ProprietesShell {
  session: SessionAdmin;
  children: ReactNode;
}

/**
 * Ossature du back-office (cahier §45).
 *
 * Trois zones stables : la navigation, la barre de commandes, et la zone de
 * contenu. Sur petit écran la navigation devient un tiroir — pas un desktop
 * écrasé (§47) — et la barre garde l'accès à la recherche et au thème.
 *
 * Deux règles de robustesse tient ici plutôt qu'à l'écran : le tiroir et la
 * palette s'excluent mutuellement (deux couches modales ouvertes à la fois
 * se volent le focus), et `⌘K` n'est pas capté pendant une saisie de texte.
 */
export function AdminShell({ session, children }: ProprietesShell) {
  const [tiroirOuvert, setTiroirOuvert] = useState(false);
  const [paletteOuverte, setPaletteOuverte] = useState(false);
  const { theme, basculer } = useTheme();

  const ouvrirPalette = useCallback(() => {
    setTiroirOuvert(false);
    setPaletteOuverte(true);
  }, []);

  const fermerPalette = useCallback(() => {
    setPaletteOuverte(false);
  }, []);

  useEffect(() => {
    const surTouche = (evenement: KeyboardEvent) => {
      if (!(evenement.ctrlKey || evenement.metaKey) || evenement.key.toLowerCase() !== "k") {
        return;
      }
      const cible = evenement.target as HTMLElement | null;
      const saisie =
        cible?.tagName === "INPUT" || cible?.tagName === "TEXTAREA" || cible?.isContentEditable;
      if (saisie) {
        return;
      }
      // Empêche le navigateur d'ouvrir sa propre recherche d'historique sur
      // `Ctrl+K`, qui n'a rien à faire dans un back-office.
      evenement.preventDefault();
      setPaletteOuverte((ouverte) => !ouverte);
    };

    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, []);

  if (!peut(session.utilisateur.role, "dashboard.read")) {
    return <EtatInterdit />;
  }

  return (
    <div className="bg-page text-encre relative isolate flex min-h-dvh flex-col lg:grid lg:grid-cols-[17rem_1fr]">
      <Ambiance />

      <a
        href="#contenu"
        className="focus:bg-surface focus:shadow-panneau sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:px-3 focus:py-2 focus:text-sm"
      >
        Aller au contenu principal
      </a>

      {/* La navigation est un panneau flottant, détaché du bord par une
          marge : l'écran n'est plus une grille de couloirs, c'est une
          console posée sur la scène. */}
      <aside className="relative z-10 hidden lg:sticky lg:top-0 lg:block lg:h-dvh lg:p-3 lg:pr-0">
        <Sidebar session={session} />
      </aside>

      <div className="relative z-10 flex min-w-0 flex-col">
        <header role="banner" className="sticky top-0 z-30">
          <Topbar
            theme={theme}
            onOuvrirMenu={() => {
              setPaletteOuverte(false);
              setTiroirOuvert(true);
            }}
            onOuvrirPalette={ouvrirPalette}
            onBasculerTheme={basculer}
          />
        </header>

        <div className="border-ligne/70 border-b px-5 py-2.5 lg:px-8">
          <FilAriane />
        </div>

        <main id="contenu" className="min-w-0 flex-1 px-5 py-7 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      <Dialog.Root open={tiroirOuvert} onOpenChange={setTiroirOuvert}>
        <Dialog.Portal>
          <Dialog.Overlay className="bg-overlay fixed inset-0 z-40" />
          <Dialog.Content
            aria-label="Navigation"
            className="border-ligne bg-surface fixed inset-y-2 left-2 z-50 w-72 rounded-lg border shadow-survol lg:hidden"
          >
            <Dialog.Title className="sr-only">Navigation</Dialog.Title>
            <Dialog.Description className="sr-only">
              Accès aux écrans du back-office.
            </Dialog.Description>

            <div className="border-ligne flex items-center justify-end border-b px-2 py-2">
              <button
                type="button"
                onClick={() => setTiroirOuvert(false)}
                aria-label="Fermer la navigation"
                className="text-encre-2 hover:bg-surface-2 hover:text-encre rounded-md p-2 transition-colors duration-150"
              >
                <X aria-hidden="true" className="size-5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="h-[calc(100%-3.25rem)]">
              <Sidebar session={session} onNavigation={() => setTiroirOuvert(false)} />
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <PaletteCommandes session={session} ouverte={paletteOuverte} onFermer={fermerPalette} />
    </div>
  );
}
