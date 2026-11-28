import { useState } from "react";
import type { FormEvent } from "react";

import { Bouton, Case, Champ, Panneau, Zone } from "@/components/ui";
import {
  DUREE_REPONSE_MAX,
  DUREE_REPONSE_MIN,
  LONGUEUR_ADRESSE_MAX,
  LONGUEUR_MESSAGE_MAINTENANCE_MAX,
  LONGUEUR_NOM_COMMERCIAL_MAX,
  LONGUEUR_VILLE_MAX,
  SEUIL_PAIEMENT_MAX,
  SEUIL_PAIEMENT_MIN,
} from "@/domaine/parametres";
import { messageRefusAction } from "@/lib/message-erreur";
import { normaliserErreur } from "@/repositories/erreur-repository";
import { schemaSaisieParametres } from "@/schemas/parametres";

import {
  brouillonDepuis,
  brouillonModifie,
  erreursParametres,
  saisieDepuis,
} from "./brouillon";
import type { BrouillonParametres } from "./brouillon";

import type { ParametresPlateforme, SaisieParametres } from "@/schemas/parametres";

/**
 * Formulaire unique des paramètres de la plateforme.
 *
 * Les champs sont groupés par conséquence, pas par type de donnée : identité,
 * exploitation, alertes. La barre d'action ne s'active qu'en cas de vraie
 * différence, et la validation locale ne remplace jamais celle du service.
 */
export interface ProprietesFormulaireParametres {
  parametres: ParametresPlateforme;
  onEnregistrer: (saisie: SaisieParametres) => Promise<void>;
  onModifier?: () => void;
}

const IDS_CHAMPS: Record<string, string> = {
  "identite.nomCommercial": "parametres-nom-commercial",
  "identite.emailContact": "parametres-email-contact",
  "identite.telephoneContact": "parametres-telephone-contact",
  "identite.adresse": "parametres-adresse",
  "identite.ville": "parametres-ville",
  "identite.pays": "parametres-pays",
  "exploitation.delaiReponseHeures": "parametres-delai-reponse",
  "exploitation.seuilAlertePaiementHeures": "parametres-seuil-paiement",
  "exploitation.messageMaintenance": "parametres-message-maintenance",
  "notifications.emailCopie": "parametres-email-copie",
};

export function FormulaireParametres({
  parametres,
  onEnregistrer,
  onModifier,
}: ProprietesFormulaireParametres) {
  const [brouillon, setBrouillon] = useState<BrouillonParametres>(() =>
    brouillonDepuis(parametres)
  );
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [erreurService, setErreurService] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const modifie = brouillonModifie(brouillon, parametres);

  function modifier(partiel: Partial<BrouillonParametres>): void {
    setBrouillon((precedent) => ({ ...precedent, ...partiel }));
    setErreurService(null);
    onModifier?.();
  }

  function effacerErreur(cle: string): void {
    setErreurs((precedentes) => {
      if (precedentes[cle] === undefined) return precedentes;
      const suivantes = { ...precedentes };
      delete suivantes[cle];
      return suivantes;
    });
  }

  async function soumettre(evenement: FormEvent<HTMLFormElement>): Promise<void> {
    evenement.preventDefault();
    if (envoi) return;

    const resultat = schemaSaisieParametres.safeParse(saisieDepuis(brouillon));
    if (!resultat.success) {
      const fautes = erreursParametres(resultat.error);
      setErreurs(fautes);
      const premier = Object.keys(fautes)[0];
      if (premier) document.getElementById(IDS_CHAMPS[premier] ?? "")?.focus();
      return;
    }

    setErreurs({});
    setErreurService(null);
    setEnvoi(true);
    try {
      await onEnregistrer(resultat.data);
    } catch (cause) {
      setErreurService(messageRefusAction(normaliserErreur(cause)));
    } finally {
      setEnvoi(false);
    }
  }

  function reinitialiser(): void {
    setBrouillon(brouillonDepuis(parametres));
    setErreurs({});
    setErreurService(null);
    onModifier?.();
  }

  return (
    <form onSubmit={(evenement) => void soumettre(evenement)} noValidate className="flex flex-col gap-4">
      {erreurService ? (
        <p
          role="alert"
          className="border-danger/30 bg-danger/10 text-danger rounded-md border px-4 py-3 text-sm leading-relaxed"
        >
          {erreurService}
        </p>
      ) : null}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Panneau titre="Identité de la plateforme">
            <div className="grid gap-4 px-4 py-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Champ
                  id="parametres-nom-commercial"
                  label="Nom commercial"
                  obligatoire
                  value={brouillon.nomCommercial}
                  onChange={(evenement) => {
                    modifier({ nomCommercial: evenement.target.value });
                    effacerErreur("identite.nomCommercial");
                  }}
                  erreur={erreurs["identite.nomCommercial"]}
                  indice="Le nom affiché dans les documents et les e-mails."
                  placeholder="Structura"
                  autoComplete="organization"
                  maxLength={LONGUEUR_NOM_COMMERCIAL_MAX}
                  disabled={envoi}
                />
              </div>
              <Champ
                id="parametres-email-contact"
                label="E-mail de contact"
                obligatoire
                type="email"
                value={brouillon.emailContact}
                onChange={(evenement) => {
                  modifier({ emailContact: evenement.target.value });
                  effacerErreur("identite.emailContact");
                }}
                erreur={erreurs["identite.emailContact"]}
                indice="Adresse publique de réponse, jamais une boîte personnelle."
                placeholder="contact@structura.cm"
                autoComplete="email"
                inputMode="email"
                disabled={envoi}
              />
              <Champ
                id="parametres-telephone-contact"
                label="Téléphone de contact"
                obligatoire
                type="tel"
                value={brouillon.telephoneContact}
                onChange={(evenement) => {
                  modifier({ telephoneContact: evenement.target.value });
                  effacerErreur("identite.telephoneContact");
                }}
                erreur={erreurs["identite.telephoneContact"]}
                indice="Format international, par exemple +237 6 99 00 00 00."
                placeholder="+237 6 99 00 00 00"
                autoComplete="tel"
                disabled={envoi}
              />
              <div className="sm:col-span-2">
                <Champ
                  id="parametres-adresse"
                  label="Adresse"
                  obligatoire
                  value={brouillon.adresse}
                  onChange={(evenement) => {
                    modifier({ adresse: evenement.target.value });
                    effacerErreur("identite.adresse");
                  }}
                  erreur={erreurs["identite.adresse"]}
                  indice="Adresse postale complète, sans complément interne."
                  placeholder="Rue Joss, Bonapriso"
                  autoComplete="street-address"
                  maxLength={LONGUEUR_ADRESSE_MAX}
                  disabled={envoi}
                />
              </div>
              <Champ
                id="parametres-ville"
                label="Ville"
                obligatoire
                value={brouillon.ville}
                onChange={(evenement) => {
                  modifier({ ville: evenement.target.value });
                  effacerErreur("identite.ville");
                }}
                erreur={erreurs["identite.ville"]}
                placeholder="Douala"
                autoComplete="address-level2"
                maxLength={LONGUEUR_VILLE_MAX}
                disabled={envoi}
              />
              <Champ
                id="parametres-pays"
                label="Pays"
                obligatoire
                value={brouillon.pays}
                onChange={(evenement) => {
                  modifier({ pays: evenement.target.value });
                  effacerErreur("identite.pays");
                }}
                erreur={erreurs["identite.pays"]}
                placeholder="Cameroun"
                autoComplete="country-name"
                disabled={envoi}
              />
            </div>
          </Panneau>

          <Panneau titre="Exploitation et continuité">
            <div className="flex flex-col gap-4 px-4 py-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Champ
                  id="parametres-delai-reponse"
                  label="Délai de réponse promis"
                  obligatoire
                  type="number"
                  inputMode="numeric"
                  min={DUREE_REPONSE_MIN}
                  max={DUREE_REPONSE_MAX}
                  step={1}
                  value={brouillon.delaiReponseHeures}
                  onChange={(evenement) => {
                    modifier({ delaiReponseHeures: evenement.target.value });
                    effacerErreur("exploitation.delaiReponseHeures");
                  }}
                  erreur={erreurs["exploitation.delaiReponseHeures"]}
                  indice="En heures, entre 1 et 72. Affiché sur la page contact."
                  disabled={envoi}
                />
                <Champ
                  id="parametres-seuil-paiement"
                  label="Seuil d'alerte paiement"
                  obligatoire
                  type="number"
                  inputMode="numeric"
                  min={SEUIL_PAIEMENT_MIN}
                  max={SEUIL_PAIEMENT_MAX}
                  step={1}
                  value={brouillon.seuilAlertePaiementHeures}
                  onChange={(evenement) => {
                    modifier({ seuilAlertePaiementHeures: evenement.target.value });
                    effacerErreur("exploitation.seuilAlertePaiementHeures");
                  }}
                  erreur={erreurs["exploitation.seuilAlertePaiementHeures"]}
                  indice="Au-delà, un paiement en attente remonte au tableau de bord."
                  disabled={envoi}
                />
              </div>

              <Case
                id="parametres-maintenance"
                label="Activer le mode maintenance"
                checked={brouillon.maintenance}
                onChange={(evenement) => {
                  modifier({ maintenance: evenement.target.checked });
                  effacerErreur("exploitation.messageMaintenance");
                }}
                indice="Le site public affiche le message ci-dessous à la place des pages."
                disabled={envoi}
              />

              {brouillon.maintenance ? (
                <Zone
                  id="parametres-message-maintenance"
                  label="Message de maintenance"
                  obligatoire
                  value={brouillon.messageMaintenance}
                  onChange={(evenement) => {
                    modifier({ messageMaintenance: evenement.target.value });
                    effacerErreur("exploitation.messageMaintenance");
                  }}
                  erreur={erreurs["exploitation.messageMaintenance"]}
                  indice="Entre 10 et 280 caractères. Dites ce qui se passe et quand revenir."
                  rows={4}
                  maxLength={LONGUEUR_MESSAGE_MAINTENANCE_MAX}
                  disabled={envoi}
                />
              ) : null}
            </div>
          </Panneau>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Panneau titre="Alertes opérationnelles">
            <div className="flex flex-col gap-4 px-4 py-4">
              <Case
                id="parametres-alerte-lead"
                label="Nouveau lead"
                checked={brouillon.nouveauLead}
                onChange={(evenement) => modifier({ nouveauLead: evenement.target.checked })}
                indice="Prévenir l'équipe dès qu'une demande entre."
                disabled={envoi}
              />
              <Case
                id="parametres-alerte-paiement"
                label="Paiement en attente"
                checked={brouillon.paiementEnAttente}
                onChange={(evenement) => modifier({ paiementEnAttente: evenement.target.checked })}
                indice="Relancer quand le seuil d'alerte est dépassé."
                disabled={envoi}
              />
              <Case
                id="parametres-alerte-budget"
                label="Budget de chantier"
                checked={brouillon.budgetChantier}
                onChange={(evenement) => modifier({ budgetChantier: evenement.target.checked })}
                indice="Signaler un dépassement ou une dépense inhabituelle."
                disabled={envoi}
              />
              <Champ
                id="parametres-email-copie"
                label="Copie des alertes"
                type="email"
                value={brouillon.emailCopie}
                onChange={(evenement) => {
                  modifier({ emailCopie: evenement.target.value });
                  effacerErreur("notifications.emailCopie");
                }}
                erreur={erreurs["notifications.emailCopie"]}
                indice="Facultatif. Une adresse de supervision, pas une boîte partagée."
                placeholder="supervision@structura.cm"
                autoComplete="email"
                inputMode="email"
                disabled={envoi}
              />
            </div>
          </Panneau>

          <div className="border-ligne bg-surface-2/60 text-encre-2 rounded-lg border px-4 py-3 text-xs leading-relaxed">
            <p className="text-encre font-medium">Portée de ces réglages</p>
            <p className="mt-1">
              Les paramètres sont publics par nature : aucune clé d'API, aucun
              secret de prestataire ne doit être saisi ici. Les identifiants
              CinetPay restent dans les variables d'environnement du serveur.
            </p>
          </div>
        </div>
      </div>

      <div className="border-ligne bg-surface/95 sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 backdrop-blur-sm">
        <p className="text-encre-2 text-sm">
          {modifie ? "Modifications non enregistrées." : "Aucune modification en attente."}
        </p>
        <div className="flex items-center gap-2">
          <Bouton
            type="button"
            variante="secondaire"
            onClick={reinitialiser}
            disabled={!modifie || envoi}
          >
            Annuler les modifications
          </Bouton>
          <Bouton type="submit" disabled={!modifie || envoi}>
            {envoi ? "Enregistrement…" : "Enregistrer les paramètres"}
          </Bouton>
        </div>
      </div>
    </form>
  );
}
