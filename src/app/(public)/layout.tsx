import * as React from "react";
import { SiteFooter, SiteHeader } from "@/frontend/components/layout";
import { LenisProvider } from "@/frontend/components/providers/lenis-provider";
import { WhatsAppFab } from "@/frontend/components/signature/whatsapp-fab";
import { magasinPublic } from "@/lib/data/magasin-public";

// Gabarit des pages vitrines : en-tête fixe, pied de page, défilement
// fluide global (coupé sur les tunnels et en animations réduites) et
// bouton WhatsApp. Le numéro vient de l'environnement, jamais en dur.
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  // Le numéro tombe sur une chaîne vide plutôt qu'une valeur fabriquée :
  // WhatsAppFab refuse alors de rendre un lien wa.me incomplet.
  const whatsapp = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";
  const sections = await magasinPublic.listerSectionsPubliees();

  return (
    <LenisProvider>
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        {/* Le rempart suit la hauteur de la barre compactée : à la première
            seconde, l'en-tête est transparent et le hero passe derrière. Les
            pages sans bandeau d'ouverture ajoutent leur propre respiration. */}
        <main className="flex-1 pt-[var(--hauteur-en-tete)]">{children}</main>
        <SiteFooter sections={sections} />
        <WhatsAppFab
          phoneNumber={whatsapp}
          defaultMessage="Bonjour, je suis intéressé par vos services STRUCTURA"
        />
      </div>
    </LenisProvider>
  );
}
