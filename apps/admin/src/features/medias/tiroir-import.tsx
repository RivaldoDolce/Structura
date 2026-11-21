import { useState } from "react";

import * as Dialog from "@radix-ui/react-dialog";
import { Upload, X } from "lucide-react";

import { Bouton, Champ } from "@/components/ui";
import {
  DOSSIER_INVALIDE,
  MIMES_DOCUMENTS,
  MIMES_IMAGES,
  dossierValide,
  etiquetteFormat,
  formatOctets,
  natureDe,
  raisonRefusAlt,
} from "@/domaine/media";

import { bloque, preparerLignes, saisieDe } from "./preparation-import";
import { lireDimensionsImage } from "./dimensions-image";

import type { FichierDepose, LigneImport, LireDimensions } from "./preparation-import";
import type { SaisieImportMedia } from "@/schemas/media";

/**
 * Tiroir d'import : la seule porte d'entrée d'un fichier dans la bibliothèque.
 *
 * Le dépôt se fait de deux façons, et les deux sont vraies : le glisser-déposer,
 * que les opérateurs connaissent, et un champ natif, seul chemin clavier. Un
 * tiroir qui n'oferrait qu'un glisser-déposer exclurait une partie de l'équipe.
 *
 * Rien n'est importé en silence : chaque ligne montre ce qui a été lu sur le
 * fichier, ce qui doit être écrit, et **pourquoi** elle est bloquée. Le lot part
 * d'un bloc (M1) ; tant qu'une ligne est fautive, l'import est neutralisé et la
 * raison en est écrite — retirer la ligne fautive sauve le reste, ce qui est
 * précisément le geste que l'opérateur veut faire.
 */
export interface TiroirImportProps {
  /** Appelé avec le lot entier, prêt à être envoyé au service. */
  onImporter: (saisies: SaisieImportMedia[]) => void;
  onFermer: () => void;
  /**
   * Mesure des dimensions d'une image.
   *
   * Par défaut, le décodage réel du navigateur ; injectable pour les tests, qui
   * ne décodent aucune image. Un échec de mesure n'empêche jamais d'importer.
   */
  lireDimensions?: LireDimensions;
}

const ACCEPTE = [...MIMES_IMAGES, ...MIMES_DOCUMENTS].join(",");

export function TiroirImport({
  onImporter,
  onFermer,
  lireDimensions = lireDimensionsImage,
}: TiroirImportProps) {
  const [lignes, setLignes] = useState<readonly LigneImport[]>([]);
  const [dossier, setDossier] = useState("");
  const [enCours, setEnCours] = useState(false);

  /** Un dépôt remplace le lot en cours : deux envois d'affilée n'en font qu'un. */
  async function ajouter(fichiers: FileList | null): Promise<void> {
    if (!fichiers || fichiers.length === 0) {
      return;
    }
    setEnCours(true);
    try {
      setLignes(await preparerLignes(Array.from(fichiers, versFichierDepose), lireDimensions));
    } finally {
      setEnCours(false);
    }
  }

  function modifier(cle: string, champs: Partial<LigneImport>): void {
    setLignes((precedentes) =>
      precedentes.map((ligne) => (ligne.cle === cle ? { ...ligne, ...champs } : ligne))
    );
  }

  // Le dossier se saisit une fois pour tout le lot : une série de photos vient
  // d'un même endroit, et répéter le champ dix fois serait dix occasions
  // d'en/se tromper.
  const dossierRogne = dossier.trim();
  const dossierInvalide = dossierRogne.length > 0 && !dossierValide(dossierRogne);
  const pretes = lignes.filter((ligne) => bloque({ ...ligne, dossier: dossierRogne }) === null);

  return (
    <Dialog.Root
      open
      onOpenChange={(ouvert) => {
        if (!ouvert) {
          onFermer();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="bg-overlay fixed inset-0 z-40" />
        <Dialog.Content className="border-ligne bg-surface shadow-panneau fixed inset-y-0 right-0 z-50 flex w-[min(30rem,100vw)] flex-col border-l">
          <header className="border-ligne flex items-start justify-between gap-3 border-b px-4 py-3">
            <div className="min-w-0">
              <Dialog.Title className="text-encre text-sm font-semibold tracking-tight">
                Importer des fichiers
              </Dialog.Title>
              <Dialog.Description className="text-encre-2 mt-1 text-xs leading-snug text-pretty">
                Images {listeFormats(MIMES_IMAGES)}, documents {listeFormats(MIMES_DOCUMENTS)}.
                Le texte alternatif est obligatoire pour une image : sans lui, le média ne sera pas
                publiable.
              </Dialog.Description>
            </div>
            <Bouton
              variante="discret"
              taille="petit"
              onClick={onFermer}
              aria-label="Fermer le tiroir d'import"
              className="shrink-0"
            >
              <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </Bouton>
          </header>

          <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
            <div
              data-testid="zone-depot"
              onDragOver={(evenement) => {
                // Empêcher l'annulation par défaut est ce qui autorise le dépôt.
                evenement.preventDefault();
              }}
              onDrop={(evenement) => {
                evenement.preventDefault();
                void ajouter(evenement.dataTransfer.files);
              }}
              className="border-ligne bg-surface-2 flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-6 text-center"
            >
              <Upload aria-hidden="true" className="text-encre-3 size-5" strokeWidth={1.75} />

              <p className="text-encre-2 text-xs leading-snug text-pretty">
                {enCours
                  ? "Lecture des fichiers…"
                  : lignes.length === 0
                    ? "Déposez des fichiers ici, ou parcourez-les : plusieurs fichiers à la fois sont acceptés."
                    : resumeDuLot(lignes, pretes.length)}
              </p>

              <input
                id="tiroir-fichiers"
                type="file"
                multiple
                accept={ACCEPTE}
                className="sr-only"
                onChange={(evenement) => {
                  void ajouter(evenement.target.files);
                  // Un même fichier redéposé ne déclencherait pas `change` si la
                  // valeur restait : le champ est remis à zéro après chaque dépôt.
                  evenement.target.value = "";
                }}
              />
              {/* Le libellé visible **est** le nom accessible du champ (WCAG
                  2.5.3) : il décrit l'action, pas l'apparence du contrôle. */}
              <label
                htmlFor="tiroir-fichiers"
                className="border-bordure bg-surface text-encre hover:bg-surface-2 inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors duration-150"
              >
                Ajouter des fichiers
              </label>
            </div>

            {lignes.length > 0 ? (
              <div className="flex flex-col gap-3">
                <Champ
                  id="tiroir-dossier"
                  label="Dossier de destination"
                  value={dossier}
                  placeholder="atelier"
                  indice="Minuscules, chiffres et tirets. Vide = racine de la bibliothèque. Appliqué à tout le lot."
                  erreur={dossierInvalide ? DOSSIER_INVALIDE : undefined}
                  onChange={(evenement) => setDossier(evenement.target.value)}
                />

                <ul className="flex flex-col gap-3">
                  {lignes.map((ligne) => (
                    <Ligne
                      key={ligne.cle}
                      ligne={ligne}
                      onChange={(champs) => modifier(ligne.cle, champs)}
                      onRetirer={() =>
                        setLignes((precedentes) =>
                          precedentes.filter((candidate) => candidate.cle !== ligne.cle)
                        )
                      }
                    />
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <footer className="border-ligne flex items-center justify-between gap-3 border-t px-4 py-3">
            <Bouton variante="secondaire" onClick={onFermer}>
              Annuler
            </Bouton>
            <Bouton
              variante="primaire"
              disabled={pretes.length === 0 || dossierInvalide}
              onClick={() => {
                // `saisieDe` rend `null` pour un format non administrable : ces
                // lignes sont bloquées (`bloque`), le filtre est une sécurité.
                const saisies = pretes
                  .map((ligne) => saisieDe({ ...ligne, dossier: dossierRogne }))
                  .filter((saisie): saisie is SaisieImportMedia => saisie !== null);
                onImporter(saisies);
                onFermer();
              }}
            >
              {`Importer ${pluralise(pretes.length, "fichier", "fichiers")}`}
            </Bouton>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface ProprietesLigne {
  ligne: LigneImport;
  onChange: (champs: Partial<LigneImport>) => void;
  onRetirer: () => void;
}

function Ligne({ ligne, onChange, onRetirer }: ProprietesLigne) {
  const image = natureDe(ligne.mimeType) === "image";
  const identifiant = `ligne-${ligne.cle.replace(/[^\w-]/g, "-")}`;

  return (
    <li className="border-ligne flex flex-col gap-2.5 rounded-lg border px-3 py-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-encre truncate font-mono text-xs font-medium">{ligne.nomFichier}</p>
          <p className="text-encre-3 font-mono text-[0.6875rem] tabular-nums">
            {etiquetteFormat(ligne.mimeType)} · {mesuresLigne(ligne)}
          </p>
        </div>
        <Bouton
          variante="discret"
          taille="petit"
          onClick={onRetirer}
          aria-label="Retirer"
          className="shrink-0"
        >
          <X aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
        </Bouton>
      </div>

      {ligne.refus !== null ? (
        <p className="text-danger text-xs leading-snug font-medium text-pretty">{ligne.refus}</p>
      ) : image ? (
        <Champ
          id={`${identifiant}-alt`}
          label="Texte alternatif"
          obligatoire
          value={ligne.altText}
          indice="Ce que montre l'image, pour un lecteur d'écran."
          erreur={raisonRefusAlt(ligne.mimeType, ligne.altText) ?? undefined}
          onChange={(evenement) => onChange({ altText: evenement.target.value })}
        />
      ) : null}
    </li>
  );
}

/** Mesures d'une ligne : dimensions réelles quand le fichier en a, puis son poids. */
function mesuresLigne(ligne: LigneImport): string {
  const poids = formatOctets(ligne.tailleOctets);
  return ligne.largeur === null || ligne.hauteur === null
    ? poids
    : `${ligne.largeur} × ${ligne.hauteur} · ${poids}`;
}

function versFichierDepose(fichier: File): FichierDepose {
  return {
    nomFichier: fichier.name,
    mimeType: fichier.type,
    tailleOctets: fichier.size,
  };
}

/** État du lot, écrit : ce qui est prêt, ce qui ne l'est pas. */
function resumeDuLot(lignes: readonly LigneImport[], importables: number): string {
  const retenus = lignes.length - importables;
  return retenus === 0
    ? `${pluralise(importables, "fichier prêt", "fichiers prêts")} : relisez l'alternative, puis importez.`
    : `${importables} importable${importables > 1 ? "s" : ""} sur ${lignes.length} — ${retenus} en défaut, à corriger ou à retirer.`;
}

function listeFormats(mimes: readonly string[]): string {
  return mimes.map(etiquetteFormat).join(", ");
}

/** Accord en nombre : « 1 fichier », « 2 fichiers ». */
function pluralise(nombre: number, singulier: string, pluriel: string): string {
  return `${nombre} ${nombre > 1 ? pluriel : singulier}`;
}