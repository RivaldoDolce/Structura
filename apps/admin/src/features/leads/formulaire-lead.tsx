import { useState } from "react";

import type { FormEvent } from "react";

import {
  Bouton,
  Champ,
  ConfirmationAction,
  Panneau,
  Selecteur,
  Zone,
} from "@/components/ui";
import {
  CHAMPS_SAISIE_LEAD,
  LIBELLES_SOURCES,
  LONGUEUR_ASSIGNE_LEAD_MAX,
  LONGUEUR_BESOIN_LEAD_MAX,
  LONGUEUR_EMAIL_LEAD_MAX,
  LONGUEUR_NOM_LEAD_MAX,
  LONGUEUR_REFERENCE_LEAD_MAX,
  LONGUEUR_TELEPHONE_LEAD_MAX,
  LONGUEUR_VILLE_LEAD_MAX,
  SOURCES_LEAD,
} from "@/domaine/leads";
import { messageRefusAction } from "@/lib/message-erreur";
import { normaliserErreur } from "@/repositories/erreur-repository";

import { BadgeStatutLead } from "./badge-statut-lead";
import {
  erreursFormulaireLead,
  referenceProposee,
  versSaisieLead,
} from "./valeurs-formulaire-lead";

import type { ChampSaisieLead } from "@/domaine/leads";
import type {
  ErreursFormulaireLead,
  ValeursFormulaireLead,
} from "./valeurs-formulaire-lead";
import type { Lead } from "@/schemas/leads";

/**
 * Formulaire d'un lead (cahier §24).
 *
 * À gauche, l'identité du contact et son besoin. À droite, l'état commercial :
 * le statut courant et le score, tous deux en lecture seule parce qu'ils
 * appartiennent au domaine, pas à un champ de saisie.
 *
 * La référence suit le nom tant que l'opérateur ne l'a pas corrigée ; elle est
 * ensuite figée à l'édition. Corriger un numéro n'est pas un contact client :
 * le formulaire ne touche jamais à la date de dernière activité.
 */
export interface FormulaireLeadProps {
  mode: "creation" | "edition";
  valeursInitiales: ValeursFormulaireLead;
  /** Statut courant, `null` à la création : un lead naît nouveau. */
  statutActuel: Lead["statut"] | null;
  /** Score courant, calculé par le domaine, `null` à la création. */
  scoreActuel: number | null;
  onEnregistrer: (valeurs: ValeursFormulaireLead) => Promise<void>;
  onAnnuler: () => void;
}

const IDS_CHAMPS: Record<ChampSaisieLead, string> = {
  nom: "lead-nom",
  source: "lead-source",
  telephone: "lead-telephone",
  email: "lead-email",
  ville: "lead-ville",
  budget: "lead-budget",
  besoin: "lead-besoin",
  assigne: "lead-assigne",
};

const ID_REFERENCE = "lead-reference";

export function FormulaireLead({
  mode,
  valeursInitiales,
  statutActuel,
  scoreActuel,
  onEnregistrer,
  onAnnuler,
}: FormulaireLeadProps) {
  const [valeurs, setValeurs] = useState(valeursInitiales);
  const [erreurs, setErreurs] = useState<ErreursFormulaireLead>({});
  const [soumis, setSoumis] = useState(false);
  const [erreurGlobale, setErreurGlobale] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [referenceTouchee, setReferenceTouchee] = useState(mode === "edition");
  const [modifie, setModifie] = useState(false);
  const [sortieDemandee, setSortieDemandee] = useState(false);

  function signaler(...champs: Array<ChampSaisieLead | "reference">): void {
    setModifie(true);
    setErreurGlobale(null);
    setErreurs((courantes) => champs.reduce(effacerErreur, courantes));
  }

  function changerTexte(champ: keyof ValeursFormulaireLead, valeur: string): void {
    const referenceAuto =
      champ === "nom" && mode === "creation" && !referenceTouchee;

    setValeurs((courantes) => {
      const suivantes = { ...courantes, [champ]: valeur };
      if (referenceAuto) {
        suivantes.reference = referenceProposee(valeur);
      }
      return suivantes;
    });

    const aSignaler: Array<ChampSaisieLead | "reference"> = referenceAuto
      ? ["nom", "reference"]
      : [champ as ChampSaisieLead];
    signaler(...aSignaler);
  }

  function modifierReference(valeur: string): void {
    setReferenceTouchee(true);
    setValeurs((courantes) => ({ ...courantes, reference: valeur }));
    signaler("reference");
  }

  async function soumettre(evenement: FormEvent<HTMLFormElement>): Promise<void> {
    evenement.preventDefault();
    if (enCours) {
      return;
    }

    const prochaines = erreursFormulaireLead(valeurs, mode);
    setSoumis(true);
    setErreurs(prochaines);

    const premierChamp = premierChampFautif(prochaines);
    const premier = premierChamp === null ? null : IDS_CHAMPS[premierChamp];
    if (premier !== null) {
      document.getElementById(premier)?.focus();
      return;
    }
    if (prochaines.reference !== undefined) {
      document.getElementById(ID_REFERENCE)?.focus();
      return;
    }

    setErreurGlobale(null);
    setEnCours(true);
    try {
      await onEnregistrer(valeurs);
      setModifie(false);
    } catch (cause) {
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
  const cible = versSaisieLead(valeurs);

  return (
    <>
      <form
        noValidate
        onSubmit={(evenement) => void soumettre(evenement)}
        className="flex flex-col gap-4"
      >
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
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
                  ? "Un point doit être corrigé avant d'enregistrer."
                  : `${nombreErreurs} points doivent être corrigés avant d'enregistrer.`}
              </p>
            ) : null}

            <Panneau titre="Identité du contact">
              <div className="flex flex-col gap-4 p-4">
                <Champ
                  id={ID_REFERENCE}
                  label="Référence"
                  value={valeurs.reference}
                  onChange={(evenement) => modifierReference(evenement.target.value)}
                  erreur={erreursVisibles.reference}
                  maxLength={LONGUEUR_REFERENCE_LEAD_MAX}
                  obligatoire
                  disabled={mode === "edition"}
                  indice={
                    mode === "edition"
                      ? "La référence est figée après création."
                      : "Majuscules, chiffres et tirets simples. Proposée depuis le nom, elle reste unique."
                  }
                />

                <Champ
                  id={IDS_CHAMPS.nom}
                  label="Nom du contact"
                  value={valeurs.nom}
                  onChange={(evenement) => changerTexte("nom", evenement.target.value)}
                  erreur={erreursVisibles.nom}
                  maxLength={LONGUEUR_NOM_LEAD_MAX}
                  obligatoire
                  placeholder="M. Diaw Bâtiment"
                />

                <Selecteur
                  id={IDS_CHAMPS.source}
                  label="Source du lead"
                  valeur={valeurs.source}
                  options={[
                    { valeur: "", libelle: "Choisir une source" },
                    ...SOURCES_LEAD.map((source) => ({
                      valeur: source,
                      libelle: LIBELLES_SOURCES[source],
                    })),
                  ]}
                  onChangement={(valeur) => changerTexte("source", valeur)}
                  erreur={erreursVisibles.source}
                />

                <Champ
                  id={IDS_CHAMPS.assigne}
                  label="Assigné à"
                  value={valeurs.assigne}
                  onChange={(evenement) =>
                    changerTexte("assigne", evenement.target.value)
                  }
                  erreur={erreursVisibles.assigne}
                  maxLength={LONGUEUR_ASSIGNE_LEAD_MAX}
                  indice="Facultatif. Un lead non assigné reste dans la file commune."
                />
              </div>
            </Panneau>

            <Panneau titre="Coordonnées">
              <div className="grid gap-4 p-4 sm:grid-cols-2">
                <Champ
                  id={IDS_CHAMPS.telephone}
                  label="Téléphone"
                  type="tel"
                  value={valeurs.telephone}
                  onChange={(evenement) =>
                    changerTexte("telephone", evenement.target.value)
                  }
                  erreur={erreursVisibles.telephone}
                  maxLength={LONGUEUR_TELEPHONE_LEAD_MAX}
                  placeholder="+221 77 123 45 67"
                />

                <Champ
                  id={IDS_CHAMPS.email}
                  label="Email"
                  type="email"
                  value={valeurs.email}
                  onChange={(evenement) => changerTexte("email", evenement.target.value)}
                  erreur={erreursVisibles.email}
                  maxLength={LONGUEUR_EMAIL_LEAD_MAX}
                  placeholder="contact@exemple.sn"
                />

                <Champ
                  id={IDS_CHAMPS.ville}
                  label="Ville"
                  value={valeurs.ville}
                  onChange={(evenement) => changerTexte("ville", evenement.target.value)}
                  erreur={erreursVisibles.ville}
                  maxLength={LONGUEUR_VILLE_LEAD_MAX}
                  placeholder="Dakar"
                />

                <Champ
                  id={IDS_CHAMPS.budget}
                  label="Budget (FCFA)"
                  inputMode="numeric"
                  value={valeurs.budget}
                  onChange={(evenement) => changerTexte("budget", evenement.target.value)}
                  erreur={erreursVisibles.budget}
                  placeholder="15000000"
                  indice="Nombre entier, sans espace. Il entre dans le calcul du score."
                />
              </div>
            </Panneau>

            <Panneau titre="Besoin">
              <div className="p-4">
                <Zone
                  id={IDS_CHAMPS.besoin}
                  label="Besoin exprimé"
                  rows={5}
                  value={valeurs.besoin}
                  onChange={(evenement) => changerTexte("besoin", evenement.target.value)}
                  erreur={erreursVisibles.besoin}
                  maxLength={LONGUEUR_BESOIN_LEAD_MAX}
                  indice={`${valeurs.besoin.length}/${LONGUEUR_BESOIN_LEAD_MAX} caractères. Texte brut, facultatif.`}
                />
              </div>
            </Panneau>
          </div>

          <aside className="flex min-w-0 flex-col gap-4">
            <Panneau titre="État commercial" niveauTitre={3}>
              <div className="flex flex-col gap-3 p-4">
                <BadgeStatutLead statut={statutActuel ?? "NOUVEAU"} />

                <dl className="border-ligne grid grid-cols-2 gap-x-3 gap-y-2 border-t pt-3 text-sm">
                  <dt className="text-encre-2">Score</dt>
                  <dd className="text-encre text-right tabular-nums">
                    {scoreActuel === null ? "—" : `${scoreActuel}/100`}
                  </dd>
                </dl>

                <p className="text-encre-2 text-xs leading-snug text-pretty">
                  Le statut change depuis la liste, par une transition explicite
                  (qualifier, convertir, perdre). Le score est recalculé par le
                  domaine à partir de la source et du budget.
                </p>
              </div>
            </Panneau>

            <Panneau titre="Contact" niveauTitre={3}>
              <div className="flex flex-col gap-1.5 p-4 text-sm">
                <p className="text-encre font-medium">{cible.nom || "Nom à renseigner"}</p>
                <p className="text-encre-2">{cible.telephone ?? "Téléphone non renseigné"}</p>
                <p className="text-encre-3">{cible.email ?? "Email non renseigné"}</p>
              </div>
            </Panneau>
          </aside>
        </div>

        <div className="border-ligne bg-surface sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t py-3">
          <p className="text-encre-3 text-xs text-pretty">
            {mode === "creation"
              ? "Le lead est créé en statut nouveau. Il pourra être qualifié depuis la liste."
              : "Corriger une fiche ne compte pas comme un contact : la date de dernière activité ne change pas."}
          </p>

          <div className="flex items-center gap-2">
            <Bouton variante="secondaire" onClick={demanderSortie} disabled={enCours}>
              Annuler
            </Bouton>
            <Bouton type="submit" chargement={enCours} disabled={enCours}>
              {mode === "creation" ? "Créer le lead" : "Enregistrer les modifications"}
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

function effacerErreur(
  erreurs: ErreursFormulaireLead,
  champ: ChampSaisieLead | "reference"
): ErreursFormulaireLead {
  if (erreurs[champ] === undefined) {
    return erreurs;
  }
  const suivantes = { ...erreurs };
  delete suivantes[champ];
  return suivantes;
}

/** Premier champ fautif dans l'ordre de lecture du formulaire. */
function premierChampFautif(
  erreurs: ErreursFormulaireLead
): ChampSaisieLead | null {
  for (const champ of CHAMPS_SAISIE_LEAD) {
    if (erreurs[champ] !== undefined) {
      return champ;
    }
  }
  return null;
}
