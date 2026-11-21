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
  CHAMPS_SAISIE_DEVIS,
  LIBELLES_STATUTS_DEVIS,
  LONGUEUR_CLIENT_EMAIL_DEVIS_MAX,
  LONGUEUR_CLIENT_NOM_DEVIS_MAX,
  LONGUEUR_CLIENT_TELEPHONE_DEVIS_MAX,
  LONGUEUR_NOTES_DEVIS_MAX,
  LONGUEUR_REFERENCE_DEVIS_MAX,
  MONTANT_DEVIS_MAX,
} from "@/domaine/devis";
import { ChoixDocument } from "@/features/medias/choix-document";
import { formatFcfa } from "@/lib/formatage";
import { messageRefusAction } from "@/lib/message-erreur";
import { normaliserErreur } from "@/repositories/erreur-repository";

import { BadgeStatutDevis } from "./badge-statut-devis";
import {
  erreursFormulaireDevis,
  referenceProposee,
  versSaisieDevis,
} from "./valeurs-formulaire-devis";

import type { ChampSaisieDevis, StatutDevis } from "@/domaine/devis";
import type { CapacitesDevis } from "./capacites";
import type {
  ErreursFormulaireDevis,
  ValeursFormulaireDevis,
} from "./valeurs-formulaire-devis";
import type { Lead } from "@/schemas/leads";
import type { MediaAsset } from "@/schemas/media";

/**
 * Formulaire d'un devis, en deux colonnes (cahier §25).
 *
 * À gauche, la proposition : client, montants, échéance, notes. À droite, le
 * contexte commercial : lead associé, PDF, statut et historique. Le statut est
 * en lecture seule — il se gagne depuis la liste — et l'historique est une
 * trace, jamais un champ.
 *
 * La référence suit le nom du client tant que l'opérateur ne l'a pas corrigée,
 * puis reste figée à l'édition. Choisir un lead ne remplit que les champs
 * encore vides : une correction manuelle n'est jamais écrasée.
 */
export interface FormulaireDevisProps {
  mode: "creation" | "edition";
  valeursInitiales: ValeursFormulaireDevis;
  leads: readonly Lead[];
  medias: readonly MediaAsset[];
  capacites: CapacitesDevis;
  /** Statut courant, `null` à la création : un devis naît reçu. */
  statutActuel: StatutDevis | null;
  onEnregistrer: (valeurs: ValeursFormulaireDevis) => Promise<void>;
  onAnnuler: () => void;
}

const IDS_CHAMPS: Record<ChampSaisieDevis, string> = {
  leadId: "devis-lead",
  clientNom: "devis-client-nom",
  clientEmail: "devis-client-email",
  clientTelephone: "devis-client-telephone",
  montantEstime: "devis-montant-estime",
  montantFinal: "devis-montant-final",
  expiration: "devis-expiration",
  pdf: "devis-pdf",
  notes: "devis-notes",
  historique: "devis-historique",
};

const ID_REFERENCE = "devis-reference";

export function FormulaireDevis({
  mode,
  valeursInitiales,
  leads,
  medias,
  capacites,
  statutActuel,
  onEnregistrer,
  onAnnuler,
}: FormulaireDevisProps) {
  const [valeurs, setValeurs] = useState(valeursInitiales);
  const [erreurs, setErreurs] = useState<ErreursFormulaireDevis>({});
  const [soumis, setSoumis] = useState(false);
  const [erreurGlobale, setErreurGlobale] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [referenceTouchee, setReferenceTouchee] = useState(mode === "edition");
  const [modifie, setModifie] = useState(false);
  const [sortieDemandee, setSortieDemandee] = useState(false);

  function signaler(...champs: Array<ChampSaisieDevis | "reference">): void {
    setModifie(true);
    setErreurGlobale(null);
    setErreurs((courantes) => champs.reduce(effacerErreur, courantes));
  }

  function changerTexte(
    champ: keyof ValeursFormulaireDevis,
    valeur: string
  ): void {
    const referenceAuto =
      champ === "clientNom" && mode === "creation" && !referenceTouchee;

    setValeurs((courantes) => {
      const suivantes = { ...courantes, [champ]: valeur };
      if (referenceAuto) {
        suivantes.reference = referenceProposee(valeur);
      }
      return suivantes;
    });

    const aSignaler: Array<ChampSaisieDevis | "reference"> = referenceAuto
      ? ["clientNom", "reference"]
      : [champ as ChampSaisieDevis];
    signaler(...aSignaler);
  }

  function modifierReference(valeur: string): void {
    setReferenceTouchee(true);
    setValeurs((courantes) => ({ ...courantes, reference: valeur }));
    signaler("reference");
  }

  /**
   * Choisit le lead associé et complète les coordonnées encore vides.
   *
   * Le lead est une commodité de saisie : le devis garde ses propres
   * coordonnées, pour qu'une modification ultérieure de la fiche client ne
   * réécrive pas un document déjà envoyé.
   */
  function changerLead(leadId: string): void {
    const lead = leads.find((candidat) => candidat.id === leadId) ?? null;

    setValeurs((courantes) => ({
      ...courantes,
      leadId,
      clientNom:
        courantes.clientNom.trim().length === 0 && lead !== null
          ? lead.nom
          : courantes.clientNom,
      clientEmail:
        courantes.clientEmail.trim().length === 0 && lead !== null
          ? (lead.email ?? "")
          : courantes.clientEmail,
      clientTelephone:
        courantes.clientTelephone.trim().length === 0 && lead !== null
          ? (lead.telephone ?? "")
          : courantes.clientTelephone,
    }));
    signaler("leadId", "clientNom", "clientEmail", "clientTelephone");
  }

  async function soumettre(evenement: FormEvent<HTMLFormElement>): Promise<void> {
    evenement.preventDefault();
    if (enCours) {
      return;
    }

    const prochaines = erreursFormulaireDevis(valeurs, mode);
    setSoumis(true);
    setErreurs(prochaines);

    const premier =
      mode === "creation" && prochaines.reference !== undefined
        ? ID_REFERENCE
        : premierChampFautif(prochaines);
    if (premier !== null) {
      document.getElementById(premier)?.focus();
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
  const cible = versSaisieDevis(valeurs);
  const leadAssocie = leads.find((lead) => lead.id === valeurs.leadId) ?? null;

  return (
    <>
      <form
        noValidate
        onSubmit={(evenement) => void soumettre(evenement)}
        className="flex flex-col gap-4"
      >
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_23rem]">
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

            <Panneau titre="Proposition">
              <div className="flex flex-col gap-4 p-4">
                <Champ
                  id={ID_REFERENCE}
                  label="Référence"
                  value={valeurs.reference}
                  onChange={(evenement) => modifierReference(evenement.target.value)}
                  erreur={erreursVisibles.reference}
                  maxLength={LONGUEUR_REFERENCE_DEVIS_MAX}
                  obligatoire
                  disabled={mode === "edition"}
                  indice={
                    mode === "edition"
                      ? "La référence est figée après création."
                      : "Majuscules, chiffres et tirets simples. Proposée depuis le nom du client, elle reste unique."
                  }
                />

                <Selecteur
                  id={IDS_CHAMPS.leadId}
                  label="Lead associé"
                  valeur={valeurs.leadId}
                  options={[
                    { valeur: "", libelle: "Aucun lead associé" },
                    ...leads.map((lead) => ({
                      valeur: lead.id,
                      libelle: `${lead.reference} — ${lead.nom}`,
                    })),
                  ]}
                  onChangement={changerLead}
                  erreur={erreursVisibles.leadId}
                  indice={
                    capacites.lireLeads
                      ? "Facultatif. Choisir un lead complète les coordonnées encore vides."
                      : "La lecture des leads exige une permission supplémentaire."
                  }
                  disabled={!capacites.lireLeads}
                />

                <Champ
                  id={IDS_CHAMPS.clientNom}
                  label="Nom du client"
                  value={valeurs.clientNom}
                  onChange={(evenement) =>
                    changerTexte("clientNom", evenement.target.value)
                  }
                  erreur={erreursVisibles.clientNom}
                  maxLength={LONGUEUR_CLIENT_NOM_DEVIS_MAX}
                  obligatoire
                  placeholder="M. Diaw Bâtiment"
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Champ
                    id={IDS_CHAMPS.clientEmail}
                    label="Email"
                    type="email"
                    value={valeurs.clientEmail}
                    onChange={(evenement) =>
                      changerTexte("clientEmail", evenement.target.value)
                    }
                    erreur={erreursVisibles.clientEmail}
                    maxLength={LONGUEUR_CLIENT_EMAIL_DEVIS_MAX}
                    placeholder="contact@exemple.sn"
                  />

                  <Champ
                    id={IDS_CHAMPS.clientTelephone}
                    label="Téléphone"
                    type="tel"
                    value={valeurs.clientTelephone}
                    onChange={(evenement) =>
                      changerTexte("clientTelephone", evenement.target.value)
                    }
                    erreur={erreursVisibles.clientTelephone}
                    maxLength={LONGUEUR_CLIENT_TELEPHONE_DEVIS_MAX}
                    placeholder="+221 77 123 45 67"
                  />
                </div>
              </div>
            </Panneau>

            <Panneau titre="Montants et échéance">
              <div className="grid gap-4 p-4 sm:grid-cols-2">
                <Champ
                  id={IDS_CHAMPS.montantEstime}
                  label="Montant estimé (FCFA)"
                  inputMode="numeric"
                  value={valeurs.montantEstime}
                  onChange={(evenement) =>
                    changerTexte("montantEstime", evenement.target.value)
                  }
                  erreur={erreursVisibles.montantEstime}
                  obligatoire
                  placeholder="15000000"
                  indice={`Entier sans séparateur, jusqu'à ${MONTANT_DEVIS_MAX} FCFA.`}
                />

                <Champ
                  id={IDS_CHAMPS.montantFinal}
                  label="Montant final (FCFA)"
                  inputMode="numeric"
                  value={valeurs.montantFinal}
                  onChange={(evenement) =>
                    changerTexte("montantFinal", evenement.target.value)
                  }
                  erreur={erreursVisibles.montantFinal}
                  placeholder="16500000"
                  indice="Facultatif. À l'acceptation, le montant estimé sert de référence s'il reste vide."
                />

                <Champ
                  id={IDS_CHAMPS.expiration}
                  label="Expiration"
                  type="date"
                  value={valeurs.expiration}
                  onChange={(evenement) =>
                    changerTexte("expiration", evenement.target.value)
                  }
                  erreur={erreursVisibles.expiration}
                  indice="Facultative. Au-delà de cette date, le devis peut être marqué expiré."
                />

                <div className="flex items-end">
                  <p className="text-encre-2 text-xs leading-snug text-pretty">
                    {`Montant retenu pour l'acceptation : ${montantRetenu(cible.montantFinal, cible.montantEstime)}`}
                  </p>
                </div>
              </div>
            </Panneau>

            <Panneau titre="Notes">
              <div className="p-4">
                <Zone
                  id={IDS_CHAMPS.notes}
                  label="Notes internes"
                  rows={5}
                  value={valeurs.notes}
                  onChange={(evenement) => changerTexte("notes", evenement.target.value)}
                  erreur={erreursVisibles.notes}
                  maxLength={LONGUEUR_NOTES_DEVIS_MAX}
                  indice={`${valeurs.notes.length}/${LONGUEUR_NOTES_DEVIS_MAX} caractères. Texte brut, facultatif.`}
                />
              </div>
            </Panneau>
          </div>

          <aside className="flex min-w-0 flex-col gap-4">
            <Panneau titre="État du devis" niveauTitre={3}>
              <div className="flex flex-col gap-3 p-4">
                <BadgeStatutDevis statut={statutActuel ?? "RECU"} />
                <p className="text-encre-2 text-xs leading-snug text-pretty">
                  {statutActuel === null || statutActuel === "RECU"
                    ? "Le devis est reçu. La qualification se fait depuis la liste, sur une fiche enregistrée."
                    : `Statut actuel : ${LIBELLES_STATUTS_DEVIS[statutActuel]}. Les transitions se font depuis la liste.`}
                </p>
                <dl className="border-ligne grid grid-cols-2 gap-x-3 gap-y-2 border-t pt-3 text-sm">
                  <dt className="text-encre-2">Estimé</dt>
                  <dd className="text-encre text-right tabular-nums">
                    {Number.isFinite(cible.montantEstime)
                      ? formatFcfa(cible.montantEstime)
                      : "—"}
                  </dd>
                  <dt className="text-encre-2">Final</dt>
                  <dd className="text-encre text-right tabular-nums">
                    {cible.montantFinal === null
                      ? "—"
                      : formatFcfa(cible.montantFinal)}
                  </dd>
                </dl>
              </div>
            </Panneau>

            <Panneau titre="PDF du devis" niveauTitre={3}>
              <div id={IDS_CHAMPS.pdf} tabIndex={-1} className="p-4 focus:outline-none">
                <ChoixDocument
                  medias={medias}
                  valeur={valeurs.pdfMediaId}
                  onChange={(mediaId) => {
                    setValeurs((courantes) => ({ ...courantes, pdfMediaId: mediaId }));
                    signaler("pdf");
                  }}
                  peutChoisir={capacites.lireMedias}
                />
                {erreursVisibles.pdf !== undefined ? (
                  <p className="text-danger mt-2 text-xs leading-snug font-medium">
                    {erreursVisibles.pdf}
                  </p>
                ) : null}
              </div>
            </Panneau>

            <Panneau titre="Lead associé" niveauTitre={3}>
              <div className="flex flex-col gap-1.5 p-4 text-sm">
                {leadAssocie === null ? (
                  <p className="text-encre-3 text-xs leading-snug text-pretty">
                    Aucun lead associé. Le devis garde ses propres coordonnées,
                    même si la fiche client évolue ensuite.
                  </p>
                ) : (
                  <>
                    <p className="text-encre font-medium">{leadAssocie.nom}</p>
                    <p className="text-encre-2">{leadAssocie.ville ?? "Ville non renseignée"}</p>
                    <p className="text-encre-3">{leadAssocie.email ?? "Email non renseigné"}</p>
                  </>
                )}
              </div>
            </Panneau>

            {valeurs.historique !== "" ? (
              <Panneau titre="Historique" niveauTitre={3}>
                <div className="p-4">
                  <p className="text-encre-2 text-xs leading-relaxed whitespace-pre-line">
                    {valeurs.historique}
                  </p>
                  <p className="text-encre-3 mt-2 text-xs leading-snug text-pretty">
                    L'historique est une trace : chaque transition y ajoute une
                    ligne, il ne se modifie pas à la main.
                  </p>
                </div>
              </Panneau>
            ) : null}
          </aside>
        </div>

        <div className="border-ligne bg-surface sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t py-3">
          <p className="text-encre-3 text-xs text-pretty">
            {mode === "creation"
              ? "Le devis est créé en statut reçu : sa qualification se fait depuis la liste."
              : "Enregistrer met à jour la proposition. Un devis accepté, refusé ou expiré ne se modifie plus."}
          </p>

          <div className="flex items-center gap-2">
            <Bouton variante="secondaire" onClick={demanderSortie} disabled={enCours}>
              Annuler
            </Bouton>
            <Bouton type="submit" chargement={enCours} disabled={enCours}>
              {mode === "creation" ? "Créer le devis" : "Enregistrer les modifications"}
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
  erreurs: ErreursFormulaireDevis,
  champ: ChampSaisieDevis | "reference"
): ErreursFormulaireDevis {
  if (erreurs[champ] === undefined) {
    return erreurs;
  }
  const suivantes = { ...erreurs };
  delete suivantes[champ];
  return suivantes;
}

/** Premier champ fautif dans l'ordre de lecture du formulaire. */
function premierChampFautif(erreurs: ErreursFormulaireDevis): ChampSaisieDevis | null {
  for (const champ of CHAMPS_SAISIE_DEVIS) {
    if (erreurs[champ] !== undefined) {
      return champ;
    }
  }
  return null;
}

function montantRetenu(final: number | null, estime: number): string {
  if (final !== null && Number.isFinite(final)) {
    return formatFcfa(final);
  }
  if (Number.isFinite(estime)) {
    return formatFcfa(estime);
  }
  return "—";
}
