import { useMemo, useState } from "react";

import { useSearchParams } from "react-router-dom";
import { Upload } from "lucide-react";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatErreur, EtatInterdit, EtatVide } from "@/components/etat";
import { Bouton, Cartouche, ConfirmationAction } from "@/components/ui";
import {
  compterParNature,
  dossiersPresents,
  filtrerMedias,
  formatOctets,
  poidsTotal,
} from "@/domaine/media";

import { capacitesMedias } from "./capacites";
import { BarreFiltres } from "./barre-filtres";
import { DialogueEditionMedia } from "./dialogue-edition-media";
import { GrilleMedias, SqueletteGrille } from "./grille-medias";
import { TiroirImport } from "./tiroir-import";
import { useMediasEcran } from "./use-medias-ecran";
import { ecrireFiltres, lireFiltres } from "./filtres-url";

import { FILTRES_VIDES } from "@/schemas/media";

import type { CapacitesMedias } from "./capacites";
import type { MesureCartouche } from "@/components/ui";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { FiltresMedias, MediaAsset, SaisieEditionMedia, SaisieImportMedia } from "@/schemas/media";

/**
 * Écran « Médiathèque » — la source canonique des fichiers administrables (§7).
 *
 * Les états non-happy passent avant le happy path : le chargement occupe la
 * place exacte de la grille, l'erreur propose une relance, et le refus de
 * permission ne se confond jamais avec une panne — on ne réessaie pas un droit
 * qu'on n'a pas. Le vide global et le vide filtré sont deux écrans distincts,
 * parce qu'ils n'appellent pas la même décision : importer, ou réinitialiser.
 *
 * Les filtres vivent dans l'adresse : la grille se filtre sans rechargement, et
 * une vue filtrée se partage telle quelle. Une seule région « live » porte les
 * messages — deux régions concurrentes se couperaient la parole.
 *
 * Le cartouche dit ce que la démonstration ne fait pas : les fichiers importés
 * ici ne sont pas conservés. Un back-office qui prétend avoir enregistré est
 * pire qu'un back-office qui ne l'a pas.
 */
export function EcranMedias() {
  const depot = useDepot();
  const session = useSessionCourante();
  const [parametres, setParametres] = useSearchParams();
  const capacites = capacitesMedias(session.utilisateur.role);

  const filtres = useMemo(() => lireFiltres(parametres.toString()), [parametres]);
  const { etat, medias, annonce, recharger, actions } = useMediasEcran(
    depot,
    session.utilisateur.role
  );

  const [tiroirOuvert, setTiroirOuvert] = useState(false);
  const [enEdition, setEnEdition] = useState<MediaAsset | null>(null);
  const [aArchiver, setAArchiver] = useState<MediaAsset | null>(null);

  const visibles = useMemo(() => filtrerMedias(medias, filtres), [medias, filtres]);
  const dossiers = useMemo(() => dossiersPresents(medias), [medias]);

  /** Chaque filtre réécrit l'adresse sans empiler une entrée par lettre tapée. */
  function changerFiltres(nouveaux: FiltresMedias): void {
    setParametres(ecrireFiltres(nouveaux), { replace: true });
  }

  return (
    <>
      <header className="border-ligne mb-4 flex flex-wrap items-end justify-between gap-3 border-b pb-4">
        <div>
          <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
            Médiathèque
          </h1>
          <p className="text-encre-2 mt-1 max-w-2xl text-sm leading-snug text-pretty">
            Les fichiers que le site peut publier : images et documents. Chaque image porte un
            texte alternatif, exigé à l'import comme à l'édition.
          </p>
        </div>

        {capacites.importer && etat.statut === "succes" ? (
          <Bouton
            variante="primaire"
            icone={<Upload aria-hidden="true" className="size-4" strokeWidth={1.75} />}
            onClick={() => setTiroirOuvert(true)}
          >
            Importer des fichiers
          </Bouton>
        ) : null}
      </header>

      <Annonce texte={annonce ?? (etat.statut === "chargement" ? "Chargement de la médiathèque" : "")} />

      <Contenu
        etat={etat}
        medias={medias}
        visibles={visibles}
        dossiers={dossiers}
        filtres={filtres}
        capacites={capacites}
        onChangementFiltres={changerFiltres}
        onModifier={setEnEdition}
        onArchiver={setAArchiver}
        onImporter={() => setTiroirOuvert(true)}
        onRecharger={recharger}
      />

      {tiroirOuvert ? (
        <TiroirImport
          onImporter={(saisies: SaisieImportMedia[]) => void actions.importer(saisies)}
          onFermer={() => setTiroirOuvert(false)}
        />
      ) : null}

      {enEdition ? (
        <DialogueEditionMedia
          media={enEdition}
          dossiers={dossiers}
          onEnregistrer={(media, saisie: SaisieEditionMedia) => {
            void actions.enregistrer(media, saisie);
            setEnEdition(null);
          }}
          onFermer={() => setEnEdition(null)}
        />
      ) : null}

      {aArchiver ? (
        <ConfirmationAction
          titre="Archiver ce média ?"
          consequence={
            `« ${aArchiver.titre ?? aArchiver.nomFichier} » ne sera plus publiable et sortira ` +
            "de la grille par défaut. Il restera consultable, avec ses métadonnées et ses usages."
          }
          libelleConfirmer="Archiver le média"
          ton="danger"
          onConfirmer={() => {
            const cible = aArchiver;
            setAArchiver(null);
            void actions.archiver(cible);
          }}
          onFermer={() => setAArchiver(null)}
        />
      ) : null}
    </>
  );
}

/**
 * Région d'annonce unique, toujours montée.
 *
 * Elle existe avant que le message n'arrive : une région live ajoutée au
 * moment du message n'est pas annoncée par les lecteurs d'écran. Elle réserve
 * sa hauteur pour ne pas déplacer la grille quand le texte apparaît.
 */
function Annonce({ texte }: { texte: string }) {
  return (
    <p
      role="status"
      aria-live="polite"
      className="text-encre-2 mb-4 min-h-5 text-sm text-pretty empty:mb-0"
    >
      {texte}
    </p>
  );
}

interface ProprietesContenu {
  etat: EtatRessource<MediaAsset[]>;
  medias: MediaAsset[];
  visibles: MediaAsset[];
  dossiers: string[];
  filtres: FiltresMedias;
  capacites: CapacitesMedias;
  onChangementFiltres: (filtres: FiltresMedias) => void;
  onModifier: (media: MediaAsset) => void;
  onArchiver: (media: MediaAsset) => void;
  onImporter: () => void;
  onRecharger: () => void;
}

function Contenu({
  etat,
  medias,
  visibles,
  dossiers,
  filtres,
  capacites,
  onChangementFiltres,
  onModifier,
  onArchiver,
  onImporter,
  onRecharger,
}: ProprietesContenu) {
  switch (etat.statut) {
    case "chargement":
      return <SqueletteGrille />;
    case "erreur":
      return <EtatErreur erreur={etat.erreur} relance={onRecharger} />;
    case "interdit":
      return <EtatInterdit />;
    case "succes":
      return (
        <div className="flex flex-col gap-4">
          <Cartouche
            reference="Médiathèque"
            statut={libelleStatut(medias.length)}
            misAJour={dernierEcrit(medias)}
            mesures={mesuresDe(medias)}
            note="Démonstration : les fichiers importés ici ne sont pas conservés. Le stockage réel arrive avec le service."
          />

          <BarreFiltres
            filtres={filtres}
            dossiers={dossiers}
            resultats={visibles.length}
            total={medias.length}
            onChangement={onChangementFiltres}
          />

          {medias.length === 0 ? (
            <EtatVide
              titre="Aucun média dans la bibliothèque"
              message="La médiathèque est la source des images et des documents que le site peut publier. Importez un premier fichier pour commencer."
              action={
                capacites.importer ? (
                  <Bouton variante="primaire" onClick={onImporter}>
                    Importer des fichiers
                  </Bouton>
                ) : undefined
              }
            />
          ) : visibles.length === 0 ? (
            <EtatVide
              titre="Aucun média ne correspond à ces filtres"
              message="La bibliothèque contient d'autres fichiers. Réinitialisez les filtres pour les retrouver."
              action={
                <Bouton variante="secondaire" onClick={() => onChangementFiltres(FILTRES_VIDES)}>
                  Réinitialiser les filtres
                </Bouton>
              }
            />
          ) : (
            <GrilleMedias
              medias={visibles}
              capacites={capacites}
              onModifier={onModifier}
              onArchiver={onArchiver}
            />
          )}
        </div>
      );
  }
}

function libelleStatut(total: number): string {
  return total === 0 ? "Bibliothèque vide" : `${total} actif${total > 1 ? "s" : ""}`;
}

/** Mesures du cartouche : ce que la bibliothèque contient vraiment. */
function mesuresDe(medias: MediaAsset[]): MesureCartouche[] {
  const comptes = compterParNature(medias);
  return [
    { libelle: "Images", valeur: String(comptes.images) },
    { libelle: "Documents", valeur: String(comptes.documents) },
    { libelle: "Poids", valeur: formatOctets(poidsTotal(medias)) },
  ];
}

/** Dernière écriture connue de la bibliothèque, ou `null` si elle est vide. */
function dernierEcrit(medias: MediaAsset[]): string | null {
  let plusRecente: string | null = null;
  for (const media of medias) {
    if (plusRecente === null || media.misAJourLe > plusRecente) {
      plusRecente = media.misAJourLe;
    }
  }
  return plusRecente;
}