import { useState } from "react";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import { Bouton, Champ, Selecteur, Zone } from "@/components/ui";
import {
  LIBELLES_PRIORITES_TACHE,
  PRIORITES_TACHE,
  erreursSaisieTache,
} from "@/domaine/chantiers";

import type {
  ErreursSaisieTache,
  PrioriteTache,
} from "@/domaine/chantiers";
import type { SaisieTache, Tache } from "@/schemas/chantier";

/**
 * Création ou édition d’une tâche.
 *
 * Le statut n’est pas dans le formulaire : il se gagne par les actions de la
 * ligne. Une tâche close n’ouvre jamais ce dialogue. Les champs vides sont
 * convertis en `null` avant validation, pour qu’absence et chaîne vide ne
 * deviennent pas deux langages dans le dépôt.
 */
export interface DialogueTacheProps {
  mode: "creation" | "edition";
  tache?: Tache;
  onEnregistrer: (saisie: SaisieTache) => void;
  onFermer: () => void;
}

interface ValeursTache {
  titre: string;
  description: string;
  priorite: PrioriteTache;
  dateDebut: string;
  dateFin: string;
  assigneA: string;
}

function valeursInitiales(tache?: Tache): ValeursTache {
  return {
    titre: tache?.titre ?? "",
    description: tache?.description ?? "",
    priorite: tache?.priorite ?? "NORMALE",
    dateDebut: tache?.dateDebut ?? "",
    dateFin: tache?.dateFin ?? "",
    assigneA: tache?.assigneA ?? "",
  };
}

export function DialogueTache({
  mode,
  tache,
  onEnregistrer,
  onFermer,
}: DialogueTacheProps) {
  const [valeurs, setValeurs] = useState<ValeursTache>(() => valeursInitiales(tache));
  const [erreurs, setErreurs] = useState<ErreursSaisieTache>({});

  function changer<Cle extends keyof ValeursTache>(
    cle: Cle,
    valeur: ValeursTache[Cle]
  ): void {
    setValeurs((precedentes) => ({ ...precedentes, [cle]: valeur }));
  }

  function soumettre(evenement: React.FormEvent): void {
    evenement.preventDefault();
    const saisie: SaisieTache = {
      titre: valeurs.titre.trim(),
      description: videEnNull(valeurs.description),
      priorite: valeurs.priorite,
      dateDebut: videEnNull(valeurs.dateDebut),
      dateFin: videEnNull(valeurs.dateFin),
      assigneA: videEnNull(valeurs.assigneA),
    };

    const verdict = erreursSaisieTache(saisie);
    if (Object.keys(verdict).length > 0) {
      setErreurs(verdict);
      return;
    }

    setErreurs({});
    onEnregistrer(saisie);
  }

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
        <Dialog.Content className="border-ligne bg-surface shadow-panneau fixed top-1/2 left-1/2 z-50 flex max-h-[min(44rem,calc(100vh-2rem))] w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-lg border">
          <header className="border-ligne flex items-start justify-between gap-3 border-b px-5 py-4">
            <div className="min-w-0">
              <Dialog.Title className="text-encre text-sm font-semibold tracking-tight">
                {mode === "creation" ? "Nouvelle tâche" : "Modifier la tâche"}
              </Dialog.Title>
              <Dialog.Description className="text-encre-2 mt-1 text-xs leading-snug text-pretty">
                Le statut se change depuis la ligne. Une tâche terminée ou
                annulée ne se modifie plus.
              </Dialog.Description>
            </div>
            <Bouton
              variante="discret"
              taille="petit"
              onClick={onFermer}
              aria-label="Fermer le dialogue"
              className="shrink-0"
            >
              <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </Bouton>
          </header>

          <form onSubmit={soumettre} noValidate className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
              <Champ
                id="tache-titre"
                label="Titre"
                obligatoire
                value={valeurs.titre}
                placeholder="Coulage des semelles"
                erreur={erreurs.titre}
                onChange={(evenement) => changer("titre", evenement.target.value)}
              />

              <Zone
                id="tache-description"
                label="Description"
                rows={3}
                value={valeurs.description}
                placeholder="Ce qui doit être fait, et ce qui bloque."
                erreur={erreurs.description}
                onChange={(evenement) =>
                  changer("description", evenement.target.value)
                }
              />

              <Selecteur
                id="tache-priorite"
                label="Priorité"
                valeur={valeurs.priorite}
                options={PRIORITES_TACHE.map((priorite) => ({
                  valeur: priorite,
                  libelle: LIBELLES_PRIORITES_TACHE[priorite],
                }))}
                erreur={erreurs.priorite}
                onChangement={(valeur) =>
                  changer("priorite", valeur as PrioriteTache)
                }
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Champ
                  id="tache-debut"
                  label="Début"
                  type="date"
                  value={valeurs.dateDebut}
                  erreur={erreurs.dateDebut}
                  onChange={(evenement) => changer("dateDebut", evenement.target.value)}
                />
                <Champ
                  id="tache-fin"
                  label="Fin"
                  type="date"
                  value={valeurs.dateFin}
                  erreur={erreurs.dateFin}
                  onChange={(evenement) => changer("dateFin", evenement.target.value)}
                />
              </div>

              <Champ
                id="tache-assigne"
                label="Assigné à"
                value={valeurs.assigneA}
                placeholder="Équipe gros œuvre"
                erreur={erreurs.assigneA}
                onChange={(evenement) => changer("assigneA", evenement.target.value)}
              />
            </div>

            <footer className="border-ligne flex items-center justify-end gap-2 border-t px-5 py-3">
              <Bouton variante="secondaire" onClick={onFermer}>
                Annuler
              </Bouton>
              <Bouton variante="primaire" type="submit">
                {mode === "creation" ? "Créer la tâche" : "Enregistrer la tâche"}
              </Bouton>
            </footer>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function videEnNull(valeur: string): string | null {
  const propre = valeur.trim();
  return propre.length > 0 ? propre : null;
}
