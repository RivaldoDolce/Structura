import { useState } from "react";

import { Bouton, Case, Champ, Panneau, Zone } from "@/components/ui";
import { codeDepuisNom, slugDepuisNom } from "@/domaine/sections";
import type { ChampSaisie } from "@/domaine/sections";
import { erreursSaisie } from "@/domaine/sections";
import { apercuDepuisValeurs } from "./valeurs-formulaire-section";
import { versSaisieCreation } from "./valeurs-formulaire-section";
import { versSaisieModification } from "./valeurs-formulaire-section";
import type { ValeursFormulaireSection } from "./valeurs-formulaire-section";
import type { SaisieCreationSection, SaisieSection } from "@/schemas/section";
/**
 * Formulaire de section, identite a gauche et apercu public a droite.
 * L'adresse est proposee depuis le nom tant que l'operateur ne l'a pas
 * corrige : la derivation se fait a l'ecriture, jamais dans un effet,
 * sinon le rendu suivant ecraserait la correction.
 */
export interface ProprietesFormulaireSection {
  mode?: "creation" | "edition";
  valeursInitiales: ValeursFormulaireSection;
  codeFige?: string;
  erreurService?: string | null;
  envoiEnCours?: boolean;
  onSoumettre: (saisie: SaisieCreationSection | SaisieSection) => void;
  onAnnuler?: () => void;
  onModifier?: () => void;
}

type ErreursChamps = Partial<Record<ChampSaisie, string>>;

export function FormulaireSection({
  mode = "creation",
  valeursInitiales,
  codeFige,
  erreurService,
  envoiEnCours = false,
  onSoumettre,
  onAnnuler,
  onModifier,
}: ProprietesFormulaireSection) {
  const [valeurs, setValeurs] = useState(valeursInitiales);
  const [erreurs, setErreurs] = useState<ErreursChamps>({});
  const [adresseTouchee, setAdresseTouchee] = useState(valeursInitiales.slug.trim().length > 0);
  const codeAffiche = mode === "edition" ? (codeFige ?? "") : codeDepuisNom(valeurs.nom);
  const apercu = apercuDepuisValeurs(valeurs);

  function modifier(partiel: Partial<ValeursFormulaireSection>): void {
    const suitNom = partiel.nom !== undefined && !adresseTouchee;
    setValeurs((precedentes) => {
      const suivantes = { ...precedentes, ...partiel };
      if (suitNom && partiel.nom !== undefined) {
        suivantes.slug = slugDepuisNom(partiel.nom);
      }
      return suivantes;
    });
    onModifier?.();
  }

  function effacerErreur(champ: ChampSaisie): void {
    setErreurs((precedentes) => {
      if (!precedentes[champ]) return precedentes;
      const suivantes = { ...precedentes };
      delete suivantes[champ];
      return suivantes;
    });
  }

  function soumettre(evenement: React.FormEvent): void {
    evenement.preventDefault();
    const saisie =
      mode === "creation" ? versSaisieCreation(valeurs) : versSaisieModification(valeurs);
    const fautes = erreursSaisie(saisie);
    setErreurs(fautes);
    if (Object.keys(fautes).length > 0) return;
    onSoumettre(saisie);
  }

  return (
    <form
      onSubmit={soumettre}
      noValidate
      className="grid items-start gap-4 lg:grid-cols-[1fr_22rem]"
    >
      <Panneau titre={mode === "creation" ? "Identite de la section" : "General"}>
        <div className="flex flex-col gap-4 px-4 py-4">
          <Champ
            id="section-nom"
            label="Nom"
            obligatoire
            value={valeurs.nom}
            onChange={(e) => {
              modifier({ nom: e.target.value });
              effacerErreur("nom");
            }}
            erreur={erreurs.nom}
            indice="Tel qu'il apparaitra sur le site public."
            placeholder="Ingenierie et construction"
            disabled={envoiEnCours}
            autoComplete="off"
            maxLength={80}
          />
          <div className="flex flex-col gap-1.5">
            <span id="section-code-libelle" className="text-encre text-sm font-medium">
              Identifiant technique
            </span>
            <p
              role="status"
              aria-labelledby="section-code-libelle"
              className="border-ligne bg-surface-2 text-encre-2 rounded-xs border px-3 py-2 font-mono text-sm"
            >
              {codeAffiche.length > 0 ? codeAffiche : "—"}
            </p>
            <p className="text-encre-2 text-xs leading-snug">
              {mode === "creation"
                ? "Genere depuis le nom, fige apres la creation."
                : "Fige a la creation : renommer ne casse pas les liens."}
            </p>
          </div>
          <Champ
            id="section-adresse"
            label="Adresse publique"
            obligatoire
            value={valeurs.slug}
            onChange={(e) => {
              setAdresseTouchee(true);
              modifier({ slug: e.target.value });
              effacerErreur("slug");
            }}
            erreur={erreurs.slug}
            indice="Minuscules, chiffres et tirets simples."
            placeholder="ingenierie"
            disabled={envoiEnCours}
            autoComplete="off"
            maxLength={60}
            inputMode="url"
          />
          <Champ
            id="section-resume"
            label="Resume"
            value={valeurs.resume}
            onChange={(e) => {
              modifier({ resume: e.target.value });
              effacerErreur("resume");
            }}
            erreur={erreurs.resume}
            indice="Une phrase, 200 caracteres au plus. Vide = absent."
            disabled={envoiEnCours}
            autoComplete="off"
            maxLength={200}
          />
          <Zone
            id="section-description"
            label="Description"
            value={valeurs.description}
            onChange={(e) => {
              modifier({ description: e.target.value });
              effacerErreur("description");
            }}
            erreur={erreurs.description}
            indice="Texte long, optionnel."
            disabled={envoiEnCours}
            rows={5}
            maxLength={4000}
          />
          <div className="grid gap-4 sm:grid-cols-[10rem_1fr] sm:items-start">
            <Champ
              id="section-ordre"
              label="Ordre"
              obligatoire
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={valeurs.ordre}
              onChange={(e) => {
                modifier({ ordre: e.target.value });
                effacerErreur("ordre");
              }}
              erreur={erreurs.ordre}
              indice="0 = premier."
              disabled={envoiEnCours}
            />
            <div className="pt-0 sm:pt-7">
              <Case
                id="section-navigation"
                label="Afficher dans la navigation"
                indice="Decochee : la page existe, mais le menu l'ignore."
                checked={valeurs.afficherDansNavigation}
                onChange={(e) => modifier({ afficherDansNavigation: e.target.checked })}
                disabled={envoiEnCours}
              />
            </div>
          </div>
          {erreurService ? (
            <p role="alert" className="text-danger text-sm leading-snug font-medium">
              {erreurService}
            </p>
          ) : null}
          <div className="border-ligne flex justify-end gap-2 border-t pt-4">
            {onAnnuler ? (
              <Bouton
                type="button"
                variante="secondaire"
                onClick={onAnnuler}
                disabled={envoiEnCours}
              >
                Annuler
              </Bouton>
            ) : null}
            <Bouton type="submit" variante="primaire" chargement={envoiEnCours}>
              {mode === "creation" ? "Creer la section" : "Enregistrer"}
            </Bouton>
          </div>
        </div>
      </Panneau>
      <Panneau titre="Apercu public">
        <div className="flex flex-col gap-2 px-4 py-4">
          <p className="font-mono text-encre-3 text-xs font-medium tracking-[0.04em] uppercase">
            Carte du site public
          </p>
          <p className="text-encre font-display text-sm leading-5 font-semibold">{apercu.nom}</p>
          {apercu.resume ? (
            <p className="text-encre-2 text-sm leading-relaxed">{apercu.resume}</p>
          ) : (
            <p className="text-encre-3 text-sm italic">Sans resume pour l'instant.</p>
          )}
          <p className="text-encre-3 font-mono text-xs">{apercu.route}</p>
          <p className="text-encre-2 text-xs leading-snug">
            {apercu.dansNavigation
              ? "Visible dans la navigation du site."
              : "Masquee de la navigation."}
          </p>
        </div>
      </Panneau>
    </form>
  );
}
