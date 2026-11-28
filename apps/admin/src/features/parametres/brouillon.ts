import type { ZodError } from "zod";

import type { ParametresPlateforme, SaisieParametres } from "@/schemas/parametres";

/**
 * Brouillon du formulaire : tout est texte, y compris les nombres.
 *
 * Un `<input type="number">` rend une chaîne ; convertir à la saisie ferait
 * disparaître un champ vidé. La conversion n'a lieu qu'à la soumission, où
 * Zod dit précisément ce qui ne va pas.
 */
export interface BrouillonParametres {
  nomCommercial: string;
  emailContact: string;
  telephoneContact: string;
  adresse: string;
  ville: string;
  pays: string;
  delaiReponseHeures: string;
  seuilAlertePaiementHeures: string;
  maintenance: boolean;
  messageMaintenance: string;
  nouveauLead: boolean;
  paiementEnAttente: boolean;
  budgetChantier: boolean;
  emailCopie: string;
}

export function brouillonDepuis(parametres: ParametresPlateforme): BrouillonParametres {
  return {
    nomCommercial: parametres.identite.nomCommercial,
    emailContact: parametres.identite.emailContact,
    telephoneContact: parametres.identite.telephoneContact,
    adresse: parametres.identite.adresse,
    ville: parametres.identite.ville,
    pays: parametres.identite.pays,
    delaiReponseHeures: String(parametres.exploitation.delaiReponseHeures),
    seuilAlertePaiementHeures: String(parametres.exploitation.seuilAlertePaiementHeures),
    maintenance: parametres.exploitation.maintenance,
    messageMaintenance: parametres.exploitation.messageMaintenance ?? "",
    nouveauLead: parametres.notifications.nouveauLead,
    paiementEnAttente: parametres.notifications.paiementEnAttente,
    budgetChantier: parametres.notifications.budgetChantier,
    emailCopie: parametres.notifications.emailCopie ?? "",
  };
}

export function saisieDepuis(brouillon: BrouillonParametres): SaisieParametres {
  return {
    identite: {
      nomCommercial: brouillon.nomCommercial,
      emailContact: brouillon.emailContact,
      telephoneContact: brouillon.telephoneContact,
      adresse: brouillon.adresse,
      ville: brouillon.ville,
      pays: brouillon.pays,
    },
    exploitation: {
      delaiReponseHeures: Number(brouillon.delaiReponseHeures.trim()),
      seuilAlertePaiementHeures: Number(brouillon.seuilAlertePaiementHeures.trim()),
      maintenance: brouillon.maintenance,
      // Un message saisi puis masqué ne doit pas bloquer l'enregistrement :
      // sans maintenance, il n'a plus d'effet et le dépôt le remet à null.
      messageMaintenance: brouillon.maintenance ? brouillon.messageMaintenance : "",
    },
    notifications: {
      nouveauLead: brouillon.nouveauLead,
      paiementEnAttente: brouillon.paiementEnAttente,
      budgetChantier: brouillon.budgetChantier,
      emailCopie: brouillon.emailCopie,
    },
  };
}

export function brouillonModifie(
  brouillon: BrouillonParametres,
  parametres: ParametresPlateforme
): boolean {
  return JSON.stringify(brouillon) !== JSON.stringify(brouillonDepuis(parametres));
}

export function erreursParametres(erreur: ZodError): Record<string, string> {
  const resultat: Record<string, string> = {};
  for (const probleme of erreur.issues) {
    const cle = probleme.path.join(".");
    if (cle.length > 0 && resultat[cle] === undefined) {
      resultat[cle] = probleme.message;
    }
  }
  return resultat;
}
