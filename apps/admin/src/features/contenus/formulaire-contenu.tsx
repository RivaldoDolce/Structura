import { useState } from "react";

import type { FormEvent } from "react";

import { Bouton, Champ, ConfirmationAction, Panneau, Selecteur, Zone } from "@/components/ui";
import {
  DESCRIPTIONS_TYPE_CONTENU,
  LIBELLES_TYPE_CONTENU,
  LONGUEUR_CONTENU_MAX,
  LONGUEUR_EXTRAIT_MAX,
  LONGUEUR_SEO_DESCRIPTION_MAX,
  LONGUEUR_SEO_TITRE_MAX,
  LONGUEUR_SLUG_CONTENU_MAX,
  LONGUEUR_TITRE_CONTENU_MAX,
  TYPES_CONTENU,
  slugDepuisTitre,
} from "@/domaine/contenu";
import { messageRefusAction } from "@/lib/message-erreur";
import { normaliserErreur } from "@/repositories/erreur-repository";

import { ApercuContenu } from "./apercu-contenu";
import { ChoixCouverture } from "@/features/medias/choix-couverture";
import { erreursFormulaireContenu } from "./valeurs-formulaire-contenu";

import type { ReferencesEditoriales } from "@/features/references-editoriales";
import type { ErreursFormulaireContenu, ValeursFormulaireContenu } from "./valeurs-formulaire-contenu";
import type { TypeContenu } from "@/domaine/contenu";
import type { MediaAsset } from "@/schemas/media";

/**
 * Formulaire d'un contenu, en deux colonnes (cahier §15.2).
 *
 * À gauche, ce qui décide de la page : type, titre, adresse, rattachement,
 * textes. À droite, ce que l'opérateur doit voir pendant qu'il écrit : la
 * couverture et la carte publique. L'aperçu n'est pas un décor — il rend
 * visibles les conséquences d'une saisie avant l'enregistrement.
 *
 * Le type est figé après création : il décide de la forme publique, et le
 * changer reviendrait à transformer la page sous son adresse. Le slug, lui,
 * suit le titre tant que l'opérateur ne l'a pas touché ; dès qu'il le corrige,
 * sa décision prime.
 *
 * Aucune publication ici (N9) : on ne publie que ce qui est enregistré, et un
 * formulaire modifié publierait une version que l'aperçu ne montre pas.
 */
export interface FormulaireContenuProps {
  mode: "creation" | "edition";
  valeursInitiales: ValeursFormulaireContenu;
  references: ReferencesEditoriales;
  medias: readonly MediaAsset[];
  /** Vrai si le rôle peut lire la médiathèque. */
  peutChoisirCouverture: boolean;
  /** Enregistre et navigue ; une erreur est affichée sans perdre la saisie. */
  onEnregistrer: (valeurs: ValeursFormulaireContenu) => Promise<void>;
  onAnnuler: () => void;
}

/** Ordre visuel des champs : sert au focus et au nettoyage des erreurs. */
const CHAMPS_AFFICHES = [
  "type",
  "titre",
  "slug",
  "sectionId",
  "extrait",
  "contenu",
  "seoTitre",
  "seoDescription",
] as const satisfies readonly (keyof ErreursFormulaireContenu)[];

const IDS_CHAMPS: Record<keyof ErreursFormulaireContenu, string> = {
  type: "contenu-type",
  titre: "contenu-titre",
  slug: "contenu-slug",
  sectionId: "contenu-section",
  extrait: "contenu-extrait",
  contenu: "contenu-contenu",
  seoTitre: "contenu-seo-titre",
  seoDescription: "contenu-seo-description",
};

/** Champs dont la valeur est une chaîne libre : tout sauf le type fermé. */
type ChampTexte = Exclude<keyof ValeursFormulaireContenu, "type">;

export function FormulaireContenu({
  mode,
  valeursInitiales,
  references,
  medias,
  peutChoisirCouverture,
  onEnregistrer,
  onAnnuler,
}: FormulaireContenuProps) {
  const [valeurs, setValeurs] = useState(valeursInitiales);
  const [erreurs, setErreurs] = useState<ErreursFormulaireContenu>({});
  const [soumis, setSoumis] = useState(false);
  const [erreurGlobale, setErreurGlobale] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [slugTouche, setSlugTouche] = useState(mode === "edition");
  const [modifie, setModifie] = useState(false);
  const [sortieDemandee, setSortieDemandee] = useState(false);

  const categories = references.categoriesParSection.get(valeurs.sectionId) ?? [];
  const section = references.sectionsParId.get(valeurs.sectionId);
  const categorie = references.categoriesParId.get(valeurs.categorieId);
  const couverture = medias.find((media) => media.id === valeurs.couvertureMediaId) ?? null;

  /** Signale une frappe : l'état devient « à enregistrer », l'erreur tombe. */
  function signaler(champ: keyof ValeursFormulaireContenu): void {
    setModifie(true);
    setErreurGlobale(null);
    setErreurs((courantes) => effacerErreur(courantes, champ));
  }

  function changerTexte(champ: ChampTexte, valeur: string): void {
    setValeurs((courantes) => {
      const suivantes = { ...courantes, [champ]: valeur };

      // Le slug suit le titre tant que l'opérateur ne l'a pas repris : une
      // adresse recopiée à la main pour chaque contenu est une faute en attente.
      if (champ === "titre" && !slugTouche) {
        suivantes.slug = slugDepuisTitre(valeur);
      }

      // La catégorie appartient à sa section : changer de section vide la
      // sélection, sinon le formulaire enregistrerait un croisement impossible.
      if (champ === "sectionId") {
        suivantes.categorieId = "";
      }

      return suivantes;
    });

    signaler(champ);
  }

  /**
   * Le type vient d'un `<select>` : une valeur forgée ne doit pas entrer dans
   * l'état. Une valeur inconnue retombe sur « à choisir », et la validation
   * l'exigera de nouveau.
   */
  function changerType(valeur: string): void {
    const type = versType(valeur);
    setValeurs((courantes) => ({ ...courantes, type }));
    signaler("type");
  }

  function modifierSlug(valeur: string): void {
    setSlugTouche(true);
    changerTexte("slug", valeur);
  }

  async function soumettre(evenement: FormEvent<HTMLFormElement>): Promise<void> {
    evenement.preventDefault();
    if (enCours) {
      return;
    }

    const prochaines = erreursFormulaireContenu(valeurs);
    setSoumis(true);
    setErreurs(prochaines);

    const premier = CHAMPS_AFFICHES.find((champ) => prochaines[champ] !== undefined);
    if (premier !== undefined) {
      // Le focus dit où commencer : un message sous un champ hors écran ne
      // sert à rien. L'identifiant est stable, un seul formulaire par page.
      document.getElementById(IDS_CHAMPS[premier])?.focus();
      return;
    }

    setErreurGlobale(null);
    setEnCours(true);
    try {
      await onEnregistrer(valeurs);
      setModifie(false);
    } catch (cause) {
      // La saisie reste intacte : un conflit d'adresse se corrige, il ne se
      // ressaisit pas.
      setErreurGlobale(messageRefusAction(normaliserErreur(cause)));
    } finally {
      setEnCours(false);
    }
  }

  function demanderSortie(): void {
    if (modifie) {
      setSortieDemandee(true);
    } else {
      onAnnuler();
    }
  }

  const erreursVisibles = soumis ? erreurs : {};
  const nombreErreurs = Object.keys(erreursVisibles).length;

  return (
    <>
      <form
        noValidate
        onSubmit={(evenement) => void soumettre(evenement)}
        className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]"
      >
        <div className="flex min-w-0 flex-col gap-4">
          {erreurGlobale !== null ? (
            <p
              role="alert"
              className="border-danger/40 bg-danger/5 text-danger rounded-md border px-3 py-2 text-sm text-pretty"
            >
              {erreurGlobale}
            </p>
          ) : null}

          {nombreErreurs > 0 ? (
            <p
              role="alert"
              className="border-danger/40 bg-danger/5 text-danger rounded-md border px-3 py-2 text-sm text-pretty"
            >
              {nombreErreurs === 1
                ? "Un champ doit être corrigé avant d'enregistrer."
                : `${nombreErreurs} champs doivent être corrigés avant d'enregistrer.`}
            </p>
          ) : null}

          <Panneau titre="Contenu">
            <div className="flex flex-col gap-4 p-4">
              <Selecteur
                id={IDS_CHAMPS.type}
                label="Type de contenu"
                valeur={valeurs.type}
                options={[
                  { valeur: "", libelle: "Choisir un type…" },
                  ...TYPES_CONTENU.map((type) => ({
                    valeur: type,
                    libelle: LIBELLES_TYPE_CONTENU[type],
                  })),
                ]}
                onChangement={changerType}
                erreur={erreursVisibles.type}
                disabled={mode === "edition"}
                indice={
                  mode === "edition"
                    ? "Le type ne se change plus après création : il décide de la forme publique du contenu."
                    : valeurs.type === ""
                      ? "Le type décide de la forme publique du contenu."
                      : DESCRIPTIONS_TYPE_CONTENU[valeurs.type]
                }
              />

              <Champ
                id={IDS_CHAMPS.titre}
                label="Titre"
                value={valeurs.titre}
                onChange={(evenement) => changerTexte("titre", evenement.target.value)}
                erreur={erreursVisibles.titre}
                obligatoire
                maxLength={LONGUEUR_TITRE_CONTENU_MAX}
                placeholder="Ce que le site public affichera"
              />

              <Champ
                id={IDS_CHAMPS.slug}
                label="Adresse"
                value={valeurs.slug}
                onChange={(evenement) => modifierSlug(evenement.target.value)}
                erreur={erreursVisibles.slug}
                obligatoire
                maxLength={LONGUEUR_SLUG_CONTENU_MAX}
                indice="Minuscules, chiffres et tirets simples. Elle suit le titre tant que vous ne la modifiez pas."
                className="font-mono"
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Selecteur
                  id={IDS_CHAMPS.sectionId}
                  label="Section"
                  valeur={valeurs.sectionId}
                  options={[
                    { valeur: "", libelle: "Choisir une section…" },
                    ...references.sections.map((candidate) => ({
                      valeur: candidate.id,
                      libelle: candidate.supprimeLe === null ? candidate.nom : `${candidate.nom} (archivée)`,
                    })),
                  ]}
                  onChangement={(valeur) => changerTexte("sectionId", valeur)}
                  erreur={erreursVisibles.sectionId}
                />

                <Selecteur
                  id="contenu-categorie"
                  label="Catégorie"
                  valeur={valeurs.categorieId}
                  options={[
                    {
                      valeur: "",
                      libelle:
                        valeurs.sectionId === "" ? "Choisissez une section" : "Aucune catégorie",
                    },
                    ...categories.map((candidate) => ({
                      valeur: candidate.id,
                      libelle: candidate.nom,
                    })),
                  ]}
                  onChangement={(valeur) => changerTexte("categorieId", valeur)}
                  disabled={valeurs.sectionId === ""}
                  indice="Facultative : une catégorie précise le rangement dans la section."
                />
              </div>

              <Zone
                id={IDS_CHAMPS.extrait}
                label="Extrait"
                rows={3}
                value={valeurs.extrait}
                onChange={(evenement) => changerTexte("extrait", evenement.target.value)}
                erreur={erreursVisibles.extrait}
                maxLength={LONGUEUR_EXTRAIT_MAX}
                indice="Le résumé affiché sur les cartes et dans les résultats de recherche."
              />

              <Zone
                id={IDS_CHAMPS.contenu}
                label="Contenu"
                rows={12}
                value={valeurs.contenu}
                onChange={(evenement) => changerTexte("contenu", evenement.target.value)}
                erreur={erreursVisibles.contenu}
                maxLength={LONGUEUR_CONTENU_MAX}
                indice="Texte brut : la mise en forme riche viendra avec l'éditeur structuré. Le HTML sera assaini côté serveur."
              />
            </div>
          </Panneau>

          <Panneau titre="Référencement">
            <div className="flex flex-col gap-4 p-4">
              <Champ
                id={IDS_CHAMPS.seoTitre}
                label="Titre SEO"
                value={valeurs.seoTitre}
                onChange={(evenement) => changerTexte("seoTitre", evenement.target.value)}
                erreur={erreursVisibles.seoTitre}
                maxLength={LONGUEUR_SEO_TITRE_MAX}
                indice={`${valeurs.seoTitre.length}/${LONGUEUR_SEO_TITRE_MAX} caractères. À défaut, le titre du contenu.`}
              />

              <Zone
                id={IDS_CHAMPS.seoDescription}
                label="Description SEO"
                rows={3}
                value={valeurs.seoDescription}
                onChange={(evenement) => changerTexte("seoDescription", evenement.target.value)}
                erreur={erreursVisibles.seoDescription}
                maxLength={LONGUEUR_SEO_DESCRIPTION_MAX}
                indice={`${valeurs.seoDescription.length}/${LONGUEUR_SEO_DESCRIPTION_MAX} caractères. À défaut, l'extrait.`}
              />
            </div>
          </Panneau>
        </div>

        <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
          <Panneau titre="Couverture" niveauTitre={3}>
            <div className="p-4">
              <ChoixCouverture
                medias={medias}
                valeur={valeurs.couvertureMediaId}
                onChange={(mediaId) => changerTexte("couvertureMediaId", mediaId)}
                peutChoisir={peutChoisirCouverture}
              />
            </div>
          </Panneau>

          <ApercuContenu
            valeurs={valeurs}
            section={section}
            categorie={categorie}
            couverture={couverture}
          />
        </aside>

        <div className="border-ligne bg-surface sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t py-3 lg:col-span-2">
          <p className="text-encre-3 text-xs">
            {mode === "creation"
              ? "Le contenu est créé en brouillon : la publication se fait depuis la liste."
              : "La publication se fait depuis la liste, une fois les modifications enregistrées."}
          </p>

          <div className="flex items-center gap-2">
            <Bouton variante="secondaire" onClick={demanderSortie} disabled={enCours}>
              Annuler
            </Bouton>
            <Bouton type="submit" chargement={enCours} disabled={enCours}>
              {mode === "creation" ? "Créer le contenu" : "Enregistrer les modifications"}
            </Bouton>
          </div>
        </div>
      </form>

      {sortieDemandee ? (
        <ConfirmationAction
          titre="Abandonner les modifications ?"
          consequence="Les champs saisis ne seront pas enregistrés."
          libelleConfirmer="Abandonner"
          onConfirmer={() => {
            setSortieDemandee(false);
            onAnnuler();
          }}
          onFermer={() => setSortieDemandee(false)}
        />
      ) : null}
    </>
  );
}

/**
 * Retire l'erreur d'un champ sans recopier la liste des champs fautifs.
 *
 * Le formulaire ne garde que les erreurs visibles : une erreur corrigée qui
 * resterait affichée ferait douter de la correction elle-même.
 */
function effacerErreur(
  erreurs: ErreursFormulaireContenu,
  champ: keyof ValeursFormulaireContenu
): ErreursFormulaireContenu {
  const suivantes: ErreursFormulaireContenu = {};

  for (const cle of CHAMPS_AFFICHES) {
    const message = erreurs[cle];
    if (cle !== champ && message !== undefined) {
      suivantes[cle] = message;
    }
  }

  return suivantes;
}

/** Une valeur de `<select>` ne devient un type que si elle appartient au domaine. */
function versType(valeur: string): TypeContenu | "" {
  return TYPES_CONTENU.find((type) => type === valeur) ?? "";
}
