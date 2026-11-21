import { useState } from "react";

import { ArrowDown, ArrowUp, Link2, Search, X } from "lucide-react";

import { Badge, Bouton, Champ } from "@/components/ui";
import { LIBELLES_TYPE_CONTENU } from "@/domaine/contenu";
import { CONTENUS_ASSOCIES_MAX } from "@/domaine/portfolio";
import { normaliserComparaison } from "@/domaine/texte";

import type { ReferencesEditoriales } from "@/features/references-editoriales";
import type { Contenu } from "@/schemas/contenu";

/**
 * Contenus associés à un projet.
 *
 * Une association raconte un rapport éditorial — le chantier, le meuble, la
 * matière — et se lit dans l'ordre choisi. Huit références au maximum : au-delà,
 * la fiche publique ne raconte plus un projet, elle indexe un catalogue.
 *
 * L'ordre se corrige au clavier, comme la galerie. Les contenus archivés ne
 * sont jamais proposés : le service les refuse, et un bouton qui mène à un refus
 * est un piège. S'ils étaient déjà associés avant l'archivage, ils restent
 * visibles avec un avertissement pour que l'opérateur puisse les retirer.
 */
export interface ContenusAssociesProps {
  contenus: readonly Contenu[];
  references: ReferencesEditoriales;
  valeurs: readonly string[];
  onChange: (valeurs: string[]) => void;
  /** Vrai si le rôle peut lire les contenus. */
  peutChoisir: boolean;
  /** Erreur de composition renvoyée par le domaine, s'il y en a une. */
  erreur?: string;
}

export function ContenusAssocies({
  contenus,
  references,
  valeurs,
  onChange,
  peutChoisir,
  erreur,
}: ContenusAssociesProps) {
  const [recherche, setRecherche] = useState("");
  const contenusParId = new Map(contenus.map((contenu) => [contenu.id, contenu]));
  const complet = valeurs.length >= CONTENUS_ASSOCIES_MAX;
  const terme = normaliserComparaison(recherche.trim());

  const disponibles = contenus
    .filter((contenu) => contenu.statut !== "ARCHIVE" && !valeurs.includes(contenu.id))
    .filter((contenu) => {
      if (terme.length === 0) {
        return true;
      }

      const section = references.sectionsParId.get(contenu.sectionId)?.nom ?? "";
      const categorie =
        contenu.categorieId === null
          ? ""
          : (references.categoriesParId.get(contenu.categorieId)?.nom ?? "");
      return normaliserComparaison(
        `${contenu.titre} ${LIBELLES_TYPE_CONTENU[contenu.type]} ${section} ${categorie}`
      ).includes(terme);
    });

  function retirer(index: number): void {
    onChange(valeurs.filter((_, rang) => rang !== index));
  }

  function deplacer(index: number, direction: -1 | 1): void {
    const cible = index + direction;
    if (cible < 0 || cible >= valeurs.length) {
      return;
    }

    const suivantes = [...valeurs];
    const [contenu] = suivantes.splice(index, 1);
    if (contenu !== undefined) {
      suivantes.splice(cible, 0, contenu);
    }
    onChange(suivantes);
  }

  function associer(contenu: Contenu): void {
    if (!complet && !valeurs.includes(contenu.id)) {
      onChange([...valeurs, contenu.id]);
    }
  }

  if (!peutChoisir) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-encre-2 text-xs leading-snug text-pretty">
          La permission de lecture des contenus est requise pour les associer. Demandez-la à un
          administrateur.
        </p>
        {valeurs.length > 0 ? (
          <p className="text-encre-3 text-xs tabular-nums">
            {`${valeurs.length} contenu${valeurs.length > 1 ? "s" : ""} associé${valeurs.length > 1 ? "s" : ""} restent enregistrés.`}
          </p>
        ) : null}
        {erreur ? <p className="text-danger text-xs leading-snug font-medium">{erreur}</p> : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {valeurs.length === 0 ? (
        <div className="border-ligne bg-surface-2/60 flex flex-col items-start gap-2 rounded-md border border-dashed px-3 py-3">
          <div className="flex items-center gap-2">
            <Link2 aria-hidden="true" className="text-encre-3 size-4" strokeWidth={1.75} />
            <p className="text-encre text-sm font-medium">Aucun contenu associé</p>
          </div>
          <p className="text-encre-2 text-xs leading-snug text-pretty">
            Associez un article, une fiche matière ou une actualité qui éclaire ce projet.
          </p>
        </div>
      ) : (
        <ol className="flex flex-col gap-2">
          {valeurs.map((contenuId, index) => {
            const contenu = contenusParId.get(contenuId) ?? null;
            const archive = contenu?.statut === "ARCHIVE";
            const section =
              contenu === null ? null : references.sectionsParId.get(contenu.sectionId);
            const categorie =
              contenu === null || contenu.categorieId === null
                ? null
                : (references.categoriesParId.get(contenu.categorieId) ?? null);

            return (
              <li
                key={contenuId}
                className="border-ligne bg-surface flex items-start gap-2 rounded-md border px-2.5 py-2"
              >
                <span className="text-encre-3 mt-0.5 shrink-0 font-mono text-[0.6875rem] tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <div className="min-w-0 flex-1">
                  <p
                    className="text-encre truncate text-sm font-medium"
                    title={contenu?.titre ?? "Contenu indisponible"}
                  >
                    {contenu?.titre ?? "Contenu indisponible"}
                  </p>
                  <p className="text-encre-3 truncate text-xs">
                    {contenu === null
                      ? "Il a été supprimé ou n'est plus lisible."
                      : `${LIBELLES_TYPE_CONTENU[contenu.type]} · ${section?.nom ?? "Section inconnue"}${categorie === null ? "" : ` · ${categorie.nom}`}`}
                  </p>
                  {archive ? (
                    <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                      <Badge ton="neutre">Archivé</Badge>
                      <span className="text-danger font-medium">
                        Retirez-le avant d'enregistrer : le service refuse un contenu archivé.
                      </span>
                    </p>
                  ) : null}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <Bouton
                    variante="discret"
                    taille="petit"
                    disabled={index === 0}
                    onClick={() => deplacer(index, -1)}
                    aria-label={`Monter le contenu ${index + 1}`}
                  >
                    <ArrowUp aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                  </Bouton>
                  <Bouton
                    variante="discret"
                    taille="petit"
                    disabled={index === valeurs.length - 1}
                    onClick={() => deplacer(index, 1)}
                    aria-label={`Descendre le contenu ${index + 1}`}
                  >
                    <ArrowDown aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                  </Bouton>
                  <Bouton
                    variante="discret"
                    taille="petit"
                    onClick={() => retirer(index)}
                    aria-label={`Retirer le contenu ${index + 1}`}
                  >
                    <X aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                  </Bouton>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div className="flex flex-col gap-2">
        <Champ
          id="projet-recherche-contenus"
          label="Rechercher un contenu"
          type="search"
          value={recherche}
          placeholder="Titre, type, section, catégorie…"
          onChange={(evenement) => setRecherche(evenement.target.value)}
        />

        <p className="text-encre-2 flex items-center gap-1.5 text-xs tabular-nums">
          <Search aria-hidden="true" className="text-encre-3 size-3.5" strokeWidth={1.75} />
          {`${valeurs.length} sur ${CONTENUS_ASSOCIES_MAX} contenus associés`}
        </p>

        {disponibles.length === 0 ? (
          <p className="text-encre-3 py-2 text-xs text-pretty">
            {recherche.trim().length > 0
              ? "Aucun contenu ne correspond à cette recherche."
              : "Aucun autre contenu disponible : les contenus archivés ne sont pas proposés."}
          </p>
        ) : (
          <ul className="border-ligne divide-ligne max-h-72 divide-y overflow-y-auto rounded-md border">
            {disponibles.map((contenu) => {
              const section = references.sectionsParId.get(contenu.sectionId);
              const categorie =
                contenu.categorieId === null
                  ? null
                  : (references.categoriesParId.get(contenu.categorieId) ?? null);

              return (
                <li
                  key={contenu.id}
                  className="flex items-center justify-between gap-3 px-2.5 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-encre truncate text-sm font-medium" title={contenu.titre}>
                      {contenu.titre}
                    </p>
                    <p className="text-encre-3 truncate text-xs">
                      {`${LIBELLES_TYPE_CONTENU[contenu.type]} · ${section?.nom ?? "Section inconnue"}${categorie === null ? "" : ` · ${categorie.nom}`}`}
                    </p>
                  </div>

                  <Bouton
                    variante="secondaire"
                    taille="petit"
                    disabled={complet}
                    title={complet ? `Maximum ${CONTENUS_ASSOCIES_MAX} contenus associés.` : undefined}
                    onClick={() => associer(contenu)}
                    aria-label={`Associer « ${contenu.titre} »`}
                  >
                    Associer
                  </Bouton>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {erreur ? <p className="text-danger text-xs leading-snug font-medium">{erreur}</p> : null}
    </div>
  );
}
