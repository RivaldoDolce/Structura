import { useState } from "react";
import type { FormEvent } from "react";

import { Bouton, Champ } from "@/components/ui";
import {
  LONGUEUR_NOM_UTILISATEUR_MAX,
  LONGUEUR_PAYS_UTILISATEUR_MAX,
  LONGUEUR_PRENOM_UTILISATEUR_MAX,
  LONGUEUR_TELEPHONE_UTILISATEUR_MAX,
} from "@/domaine/utilisateurs";
import { schemaSaisieIdentite } from "@/schemas/utilisateurs";

import type {
  SaisieIdentiteUtilisateur,
  UtilisateurGestion,
} from "@/schemas/utilisateurs";

const CHAMPS = ["prenom", "nom", "telephone", "pays"] as const;

type ChampIdentite = (typeof CHAMPS)[number];
type ErreursIdentite = Partial<Record<ChampIdentite, string>>;

interface Valeurs {
  prenom: string;
  nom: string;
  telephone: string;
  pays: string;
}

export interface FormulaireIdentiteProps {
  utilisateur: UtilisateurGestion;
  onEnregistrer: (
    saisie: SaisieIdentiteUtilisateur
  ) => Promise<UtilisateurGestion | null>;
}

/**
 * Édition de l'identité d'un compte.
 *
 * L'adresse électronique n'est jamais réécrite ici : elle est l'identifiant
 * de connexion et changerait le compte sous les pieds de son titulaire. Les
 * champs facultatifs vides deviennent `null`, jamais la chaîne vide.
 */
export function FormulaireIdentite({
  utilisateur,
  onEnregistrer,
}: FormulaireIdentiteProps) {
  const [valeurs, setValeurs] = useState<Valeurs>({
    prenom: utilisateur.prenom ?? "",
    nom: utilisateur.nom,
    telephone: utilisateur.telephone ?? "",
    pays: utilisateur.pays ?? "",
  });
  const [erreurs, setErreurs] = useState<ErreursIdentite>({});
  const [enCours, setEnCours] = useState(false);

  function modifier(champ: ChampIdentite, valeur: string): void {
    setValeurs((precedentes) => ({ ...precedentes, [champ]: valeur }));
    setErreurs((precedentes) => ({ ...precedentes, [champ]: undefined }));
  }

  async function envoyer(evenement: FormEvent<HTMLFormElement>): Promise<void> {
    evenement.preventDefault();

    const saisie: SaisieIdentiteUtilisateur = {
      prenom: videOuNull(valeurs.prenom),
      nom: valeurs.nom,
      telephone: videOuNull(valeurs.telephone),
      pays: videOuNull(valeurs.pays),
    };

    const valide = schemaSaisieIdentite.safeParse(saisie);
    if (!valide.success) {
      setErreurs(erreursDeValidation(valide.error.issues));
      return;
    }

    setEnCours(true);
    const enregistre = await onEnregistrer(valide.data);
    setEnCours(false);

    if (enregistre !== null) {
      setErreurs({});
      setValeurs({
        prenom: enregistre.prenom ?? "",
        nom: enregistre.nom,
        telephone: enregistre.telephone ?? "",
        pays: enregistre.pays ?? "",
      });
    }
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={envoyer} noValidate>
      <Champ
        id="utilisateur-prenom"
        label="Prénom"
        autoComplete="given-name"
        maxLength={LONGUEUR_PRENOM_UTILISATEUR_MAX}
        value={valeurs.prenom}
        erreur={erreurs.prenom}
        onChange={(evenement) => modifier("prenom", evenement.target.value)}
      />
      <Champ
        id="utilisateur-nom"
        label="Nom"
        autoComplete="family-name"
        maxLength={LONGUEUR_NOM_UTILISATEUR_MAX}
        obligatoire
        value={valeurs.nom}
        erreur={erreurs.nom}
        onChange={(evenement) => modifier("nom", evenement.target.value)}
      />
      <Champ
        id="utilisateur-telephone"
        label="Téléphone"
        type="tel"
        autoComplete="tel"
        maxLength={LONGUEUR_TELEPHONE_UTILISATEUR_MAX}
        value={valeurs.telephone}
        erreur={erreurs.telephone}
        indice="8 à 15 chiffres, indicatif international accepté."
        onChange={(evenement) => modifier("telephone", evenement.target.value)}
      />
      <Champ
        id="utilisateur-pays"
        label="Pays"
        autoComplete="country-name"
        maxLength={LONGUEUR_PAYS_UTILISATEUR_MAX}
        value={valeurs.pays}
        erreur={erreurs.pays}
        onChange={(evenement) => modifier("pays", evenement.target.value)}
      />

      <div className="flex justify-end">
        <Bouton type="submit" chargement={enCours}>
          Enregistrer l’identité
        </Bouton>
      </div>
    </form>
  );
}

function videOuNull(valeur: string): string | null {
  const propre = valeur.trim();
  return propre.length === 0 ? null : propre;
}

function erreursDeValidation(
  problemes: readonly { path: PropertyKey[]; message: string }[]
): ErreursIdentite {
  const erreurs: ErreursIdentite = {};

  for (const probleme of problemes) {
    const champ = probleme.path[0];
    if (
      typeof champ === "string" &&
      CHAMPS.includes(champ as ChampIdentite) &&
      erreurs[champ as ChampIdentite] === undefined
    ) {
      erreurs[champ as ChampIdentite] = probleme.message;
    }
  }

  return erreurs;
}
