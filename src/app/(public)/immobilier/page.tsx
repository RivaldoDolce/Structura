import type { Metadata } from "next";
import Link from "next/link";
import { CtaChaud } from "@/frontend/components/sections/cta-chaud";
import { HeroEnTete } from "@/frontend/components/sections/hero-en-tete";
import { MosaiqueAsymetrique } from "@/frontend/components/sections/mosaique-asymetrique";
import { PanneauDonnees } from "@/frontend/components/sections/panneau-donnees";
import { ButtonTech } from "@/frontend/components/signature/button-tech";
import { FilAriane } from "@/frontend/components/signature/fil-ariane";
import { FONDS_HEROS } from "@/frontend/data/fonds";
import { magasinPublic } from "@/lib/data/magasin-public";
import type { BienImmobilierPublic } from "@/lib/data/types-publics";

export const metadata: Metadata = {
  title: "Immobilier — STRUCTURA",
  description:
    "Villas, immeubles et terrains vérifiés à Yaoundé : sélection, accompagnement, remise des clés.",
};

/*
 * Les biens publiés du magasin public : chaque bien a une surface, une
 * localisation, une image. La fiche détaillée n'existe pas encore : la carte
 * mène au contact plutôt qu'à une route inexistante.
 */
function projeterBiens(biens: readonly BienImmobilierPublic[]) {
  return biens.map((bien) => ({
    id: bien.reference,
    title: bien.titre,
    description: bien.description ?? "",
    imageUrl: bien.imageUrl ?? "/photos/immobilier/04-49_terrain-nsimalen-bornes.png",
    alt: bien.titre,
    location: bien.localisation,
    year: "",
    surface: bien.surfaceM2 ? `${bien.surfaceM2} m²` : "",
    href: "/contact",
  }));
}

/*
 * Ce que nous vérifions avant de proposer un bien : chaque contrôle engage
 * notre responsabilité, il est donc écrit noir sur blanc.
 */
const VERIFICATIONS = [
  { label: "Titre foncier", valeur: "Vérifié au cadastre" },
  { label: "Structure", valeur: "Contrôle visuel et calculs" },
  { label: "Second œuvre", valeur: "Plomberie, électricité, étanchéité" },
  { label: "Environnement", valeur: "Accès, pente, drainage du terrain" },
  { label: "Charges et taxes", valeur: "Estimées avant l'offre" },
  { label: "Transcription", valeur: "Accompagnement chez le notaire" },
];

export default async function PageImmobilier() {
  const biens = projeterBiens(await magasinPublic.listerBiensImmobilierPublies());

  return (
    <>
      <HeroEnTete
        ariane={<FilAriane items={[{ label: "Immobilier" }]} />}
        kicker={{ number: "01", label: "IMMOBILIER" }}
        titre="Immobilier clé en main"
        accroche="Biens vérifiés — foncier, structure, finitions — puis accompagnement jusqu'à la remise des clés."
        image={FONDS_HEROS.immobilier}
        alt="Villa contemporaine de nuit à Yaoundé"
        annotation="SÉLECTION VÉRIFIÉE"
      >
        <div className="mt-8">
          <ButtonTech asChild variant="conversion" size="lg">
            <Link href="/contact">Prendre contact</Link>
          </ButtonTech>
        </div>
      </HeroEnTete>

      <MosaiqueAsymetrique
        items={biens}
        kicker={{ number: "02", label: "BIENS DISPONIBLES" }}
        titre="Des biens que nous avons visités avant vous"
        accroche="Villas, immeubles et duplex livrés : chaque bien présenté ici a été contrôlé sur place."
      />

      <PanneauDonnees
        kicker={{ number: "03", label: "VÉRIFICATION" }}
        titre="Six contrôles avant toute proposition"
        accroche="Un bien qui ne passe pas ces six contrôles ne vous est jamais présenté."
        lignes={VERIFICATIONS}
        lumiere="beton"
      >
        <ButtonTech asChild variant="conversion" size="lg">
          <Link href="/contact">Faire vérifier un bien</Link>
        </ButtonTech>
      </PanneauDonnees>

      <CtaChaud
        kicker={{ number: "04", label: "ACHETER" }}
        titre="Acheter en confiance, ou ne pas acheter du tout."
        accroche="Dites-nous ce que vous cherchez : nous vous répondons sous 24 heures ouvrées."
        actionPrincipale={{ label: "Prendre contact", href: "/contact" }}
      />
    </>
  );
}
