"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Calculator, Ruler, Wrench, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/frontend/lib/cn";
import { useReducedMotion } from "@/frontend/hooks/use-reduced-motion";
import { durations, easings } from "@/frontend/lib/tokens";
import {
  creerCleIdempotence,
  deposerPiece,
  soumettreDevis,
  type PieceDeposee,
  type ResultatSoumissionDevis,
} from "@/frontend/lib/api-devis";
import { LIMITES } from "@/shared/constants/limites";
import {
  PROJETS_DEVIS_PUBLICS,
  type DemandeDevisPublique,
  type ProjetDevisPublic,
} from "@/shared/contracts/devis";

// Règles alignées sur le tunnel : téléphone d'abord, email facultatif.
const schemaDevis = z.object({
  typeProjet: z.enum(PROJETS_DEVIS_PUBLICS, "Sélectionnez un type de projet."),
  nom: z
    .string()
    .min(2, "Indiquez votre nom (2 caractères minimum).")
    .max(80, "Le nom est trop long.")
    .regex(/^[\p{L}\p{M} '’-]+$/u, "Le nom contient des caractères invalides."),
  description: z
    .string()
    .min(10, "Décrivez votre projet en quelques mots (10 caractères minimum).")
    .max(2000, "Description trop longue, contactez-nous directement."),
  telephone: z
    .string()
    .refine(
      (valeur) => /^6\d{8}$/.test(valeur.replace(/[\s().-]/g, "")),
      "Entrez un numéro à 9 chiffres, ex. 6 90 00 00 00."
    ),
  email: z.string().email("Entrez un email valide.").optional().or(z.literal("")),
  whatsapp: z.boolean(),
});

type DonneesDevis = z.infer<typeof schemaDevis>;

type SoumissionDevis = (
  demande: DemandeDevisPublique,
  cleIdempotence: string
) => Promise<ResultatSoumissionDevis>;

export interface DevisWizardProps {
  onSubmit?: SoumissionDevis;
  className?: string;
}

function estProjetDevis(valeur: unknown): valeur is ProjetDevisPublic {
  return (
    typeof valeur === "string" && (PROJETS_DEVIS_PUBLICS as readonly string[]).includes(valeur)
  );
}

function construireDemande(
  donnees: DonneesDevis,
  pieces: readonly PieceDeposee[]
): DemandeDevisPublique {
  const email = donnees.email?.trim() ?? "";
  return {
    type: "INGENIERIE",
    nom: donnees.nom.trim(),
    telephone: donnees.telephone.replace(/\D/g, ""),
    email: email ? email.toLowerCase() : undefined,
    description: donnees.description.trim(),
    details: {
      typeProjet: donnees.typeProjet,
      whatsapp: donnees.whatsapp,
      pieces: pieces.map((piece) => piece.id),
      // Les frais sont imposés par le serveur (littéral vérifié) : ils ne
      // sont jamais une saisie du visiteur.
      fraisDemande: LIMITES.devis.fraisDemande,
    },
  };
}

async function envoyerDevis(
  demande: DemandeDevisPublique,
  cleIdempotence: string
): Promise<ResultatSoumissionDevis> {
  return soumettreDevis(demande, { cleIdempotence });
}

interface DonneesSauvegardees {
  typeProjet?: unknown;
  nom?: unknown;
  description?: unknown;
  telephone?: unknown;
  email?: unknown;
  whatsapp?: unknown;
  etape?: unknown;
}

const CLE_STOCKAGE = "devis-wizard";
const NOMS_ETAPES = ["Type de projet", "Besoin", "Pièces jointes", "Coordonnées"] as const;
const TOTAL_ETAPES = NOMS_ETAPES.length;

const TYPES_PROJET: ReadonlyArray<{
  id: ProjetDevisPublic;
  label: string;
  description: string;
  icone: LucideIcon;
}> = [
  {
    id: "construction-neuve",
    label: "Construction neuve",
    description: "Villa, immeuble, bâtiment commercial",
    icone: Building2,
  },
  {
    id: "renovation",
    label: "Rénovation",
    description: "Réhabilitation, extension, mise aux normes",
    icone: Wrench,
  },
  {
    id: "extension",
    label: "Extension",
    description: "Agrandissement, surélévation",
    icone: Ruler,
  },
  {
    id: "etude-structure",
    label: "Étude de structure",
    description: "Calculs, ferraillage, diagnostic",
    icone: Calculator,
  },
];

// Tunnel de devis en 3 écrans : la référence définitive est attribuée par le
// serveur, le client ne fabrique ni référence ni succès.
export function DevisWizard({ onSubmit = envoyerDevis, className }: DevisWizardProps) {
  const [etape, setEtape] = useState(0);
  const [direction, setDirection] = useState<"avant" | "arriere">("avant");
  const [envoi, setEnvoi] = useState(false);
  const [reference, setReference] = useState<string | null>(null);
  const [erreurEnvoi, setErreurEnvoi] = useState<string | null>(null);
  // Une clé par session de saisie : un rejeu réseau retrouve la même réponse,
  // sans créer un second devis.
  const [cleIdempotence] = useState(() => creerCleIdempotence());
  // Pièces déjà déposées : chaque entrée porte un identifiant SERVEUR.
  const [pieces, setPieces] = useState<PieceDeposee[]>([]);
  const [depotEnCours, setDepotEnCours] = useState(false);
  const [erreurDepot, setErreurDepot] = useState<string | null>(null);
  const inputFichier = useRef<HTMLInputElement>(null);
  // Le mouvement est une préférence système, pas un état de formulaire : il
  // se lit une fois, et la transition devient un simple changement d'étape.
  const mouvementReduit = useReducedMotion();

  const { register, handleSubmit, watch, getValues, setValue, trigger, formState } =
    useForm<DonneesDevis>({
      resolver: zodResolver(schemaDevis),
      mode: "onBlur",
      defaultValues: { description: "", telephone: "", email: "", whatsapp: true },
    });
  const { errors } = formState;
  const typeProjet = watch("typeProjet");
  const nomEtape = NOMS_ETAPES[etape] ?? "";

  // Reprise d'une saisie interrompue, sans jamais faire échouer le rendu.
  useEffect(() => {
    try {
      const brut = window.localStorage.getItem(CLE_STOCKAGE);
      if (!brut) return;
      const donnees = JSON.parse(brut) as DonneesSauvegardees;
      if (estProjetDevis(donnees.typeProjet)) setValue("typeProjet", donnees.typeProjet);
      if (typeof donnees.nom === "string") setValue("nom", donnees.nom);
      if (typeof donnees.description === "string") setValue("description", donnees.description);
      if (typeof donnees.telephone === "string") setValue("telephone", donnees.telephone);
      if (typeof donnees.email === "string") setValue("email", donnees.email);
      if (typeof donnees.whatsapp === "boolean") setValue("whatsapp", donnees.whatsapp);
      if (typeof donnees.etape === "number")
        setEtape(Math.max(0, Math.min(TOTAL_ETAPES - 1, Math.floor(donnees.etape))));
    } catch {
      // Stockage indisponible ou corrompu : le visiteur recommence à l'étape 1.
    }
  }, [setValue]);

  const memorise = useCallback((donnees: Partial<DonneesDevis>, etapeCourante: number) => {
    try {
      window.localStorage.setItem(
        CLE_STOCKAGE,
        JSON.stringify({
          typeProjet: donnees.typeProjet,
          nom: donnees.nom,
          description: donnees.description,
          telephone: donnees.telephone,
          email: donnees.email,
          whatsapp: donnees.whatsapp,
          etape: etapeCourante,
        })
      );
    } catch {
      // Navigation privée ou quota atteint : la saisie continue sans reprise.
    }
  }, []);

  function allerAEtape(suivante: number) {
    // La direction donne le sens du slide : avancer glisse vers la gauche,
    // reculer vers la droite — le visiteur sent d'où il vient.
    setDirection(suivante >= etape ? "avant" : "arriere");
    setEtape(suivante);
    memorise(getValues(), suivante);
  }

  /** Dépôt séquentiel : chaque pièce porte un identifiant serveur, sans lot partiel. */
  const deposer = useCallback(
    async (fichiers: FileList | null) => {
      if (!fichiers || fichiers.length === 0) return;
      setDepotEnCours(true);
      setErreurDepot(null);
      try {
        for (const fichier of [...fichiers]) {
          if (pieces.length >= LIMITES.devis.piecesMax) {
            setErreurDepot("Maximum " + LIMITES.devis.piecesMax + " pièces.");
            break;
          }
          const resultat = await deposerPiece(fichier);
          if (!resultat.ok) {
            setErreurDepot(resultat.message);
            break;
          }
          setPieces((precedentes) => [...precedentes, resultat.piece]);
        }
      } finally {
        setDepotEnCours(false);
      }
    },
    [pieces.length]
  );

  function retirerPiece(id: string) {
    // Retrait local : la pièce orpheline côté serveur est purgée sous 24 h.
    setPieces((precedentes) => precedentes.filter((piece) => piece.id !== id));
  }

  // Chaque écran ne valide que ses propres champs, sinon l'étape 1 resterait bloquée.
  async function suivant() {
    const champ = etape === 0 ? "typeProjet" : etape === 1 ? "description" : null;
    const valide = champ ? await trigger(champ) : true;
    if (valide) allerAEtape(etape + 1);
  }

  function retour() {
    allerAEtape(etape - 1);
  }

  const transmet = useCallback(
    async (donnees: DonneesDevis) => {
      setEnvoi(true);
      setErreurEnvoi(null);
      try {
        const resultat = await onSubmit(construireDemande(donnees, pieces), cleIdempotence);
        if (!resultat.ok) {
          setErreurEnvoi(resultat.message);
          return;
        }
        setReference(resultat.reference);
        try {
          window.localStorage.removeItem(CLE_STOCKAGE);
        } catch {
          // Nettoyage facultatif, l'envoi a déjà réussi.
        }
      } catch {
        setErreurEnvoi(
          "Le service n'a pas pu traiter la demande. Vérifiez votre connexion puis réessayez."
        );
      } finally {
        setEnvoi(false);
      }
    },
    [cleIdempotence, onSubmit, pieces]
  );

  if (reference) {
    return (
      <div className={cn("mx-auto max-w-lg text-center", className)}>
        <div className="rounded-card border-ok bg-surface border p-8">
          <div
            aria-hidden="true"
            className="bg-ok/20 rounded-vif mx-auto mb-6 flex h-16 w-16 items-center justify-center"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-ok h-8 w-8">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h2 className="font-display text-ink text-2xl font-bold">Demande de devis enregistrée</h2>
          <p className="text-ink-soft mt-4">
            Votre référence :{" "}
            <span className="text-signal font-mono font-semibold">{reference}</span>
          </p>
          <p className="text-ink-soft mt-4">
            Nous vous contacterons <strong>sous 24 h ouvrées</strong> au numéro indiqué.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("mx-auto max-w-2xl", className)}>
      <p role="status" className="sr-only">
        Étape {etape + 1} sur {TOTAL_ETAPES} : {nomEtape}
      </p>

      <div className="mb-8">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-mono-xs text-ink-mute font-mono uppercase">
            Étape {etape + 1} sur {TOTAL_ETAPES}
          </span>
          <span className="text-signal font-mono text-xs uppercase">{nomEtape}</span>
        </div>
        <div
          role="progressbar"
          aria-label="Progression du devis"
          aria-valuenow={Math.round(((etape + 1) / TOTAL_ETAPES) * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          className="bg-elevated h-2 w-full overflow-hidden"
        >
          <div
            aria-hidden="true"
            style={{ width: `${((etape + 1) / TOTAL_ETAPES) * 100}%` }}
            className="bg-accent duration-standard ease-out-expo h-full transition-[width]"
          />
        </div>
      </div>

      <form
        onSubmit={handleSubmit(transmet)}
        className="space-y-6"
        data-testid="transition-devis"
        data-transition-devis
        data-etape={etape}
        data-direction={direction}
        data-mouvement={mouvementReduit ? "reduit" : "fluide"}
      >
        {/* Le formulaire reste monté pendant le mouvement : seule la lame
            visible change d'étape, la saisie ne se démonte jamais. */}
        <AnimatePresence initial={false} mode="sync" custom={direction}>
          <motion.div
            key={etape}
            custom={direction}
            initial={mouvementReduit ? false : { opacity: 0, x: direction === "avant" ? 32 : -32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={
              mouvementReduit
                ? { opacity: 1, x: 0 }
                : { opacity: 0, x: direction === "avant" ? -32 : 32 }
            }
            transition={{
              duration: mouvementReduit ? 0 : durations.standard,
              ease: easings.outExpo,
            }}
          >
            {etape === 0 ? (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-ink text-xl font-semibold">
                    Quel est votre projet ?
                  </h2>
                  <p className="text-ink-soft mt-2 text-sm">
                    Sélectionnez le type qui correspond le mieux à votre besoin.
                  </p>
                </div>
                <div
                  role="radiogroup"
                  aria-label="Type de projet"
                  className="grid gap-4 sm:grid-cols-2"
                >
                  {TYPES_PROJET.map((type) => {
                    const selectionne = typeProjet === type.id;
                    const Icone = type.icone;
                    return (
                      <button
                        key={type.id}
                        type="button"
                        role="radio"
                        aria-checked={selectionne}
                        data-selected={selectionne}
                        onClick={() => setValue("typeProjet", type.id, { shouldValidate: true })}
                        className={cn(
                          "rounded-card focus-visible:ring-signal duration-micro ease-out-expo relative border-2 p-6 text-left transition-[background-color,border-color] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
                          selectionne
                            ? "border-signal bg-accent/10"
                            : "border-line bg-surface hover:border-signal"
                        )}
                      >
                        <Icone aria-hidden="true" className="text-signal h-8 w-8" />
                        <span className="font-display text-ink mt-3 block text-lg font-semibold">
                          {type.label}
                        </span>
                        <span className="text-ink-soft mt-1 block text-sm">{type.description}</span>
                      </button>
                    );
                  })}
                </div>
                {errors.typeProjet ? (
                  <p role="alert" className="text-danger text-sm">
                    {errors.typeProjet.message}
                  </p>
                ) : null}
              </div>
            ) : null}

            {etape === 1 ? (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-ink text-xl font-semibold">
                    Décrivez votre besoin
                  </h2>
                  <p className="text-ink-soft mt-2 text-sm">
                    Plus vous êtes précis, plus notre réponse sera adaptée.
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="devis-description"
                    className="text-ink mb-2 block text-sm font-medium"
                  >
                    Décrivez votre besoin
                  </label>
                  <textarea
                    id="devis-description"
                    rows={4}
                    aria-required="true"
                    aria-invalid={Boolean(errors.description)}
                    aria-describedby="devis-description-aide"
                    placeholder="Ex : villa duplex de 200 m² à Odza, terrain déjà acquis."
                    {...register("description")}
                    className={cn(
                      "rounded-control bg-surface text-ink placeholder:text-ink-mute focus-visible:ring-signal w-full border px-4 py-3 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
                      errors.description ? "border-danger" : "border-line-strong"
                    )}
                  />
                  <p id="devis-description-aide" className="text-ink-soft mt-2 text-xs">
                    Bâtiment, surface, localisation, contraintes particulières.
                  </p>
                  {errors.description ? (
                    <p role="alert" className="text-danger mt-2 text-sm">
                      {errors.description.message}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}

            {etape === 2 ? (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-ink text-xl font-semibold">
                    Vos pièces (facultatif)
                  </h2>
                  <p className="text-ink-soft mt-2 text-sm">
                    Plan, croquis, photos du terrain — jusqu’à {LIMITES.devis.piecesMax} fichiers de
                    10 Mo maximum.
                  </p>
                </div>
                <div>
                  <input
                    ref={inputFichier}
                    id="devis-pieces"
                    type="file"
                    multiple
                    aria-label="Vos pièces"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(evenement) => {
                      deposer(evenement.target.files);
                      evenement.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => inputFichier.current?.click()}
                    disabled={depotEnCours || pieces.length >= LIMITES.devis.piecesMax}
                    aria-busy={depotEnCours}
                    className="rounded-control border-line-strong text-ink hover:bg-elevated focus-visible:ring-signal inline-flex h-12 w-full items-center justify-center border border-dashed px-8 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50"
                  >
                    {depotEnCours ? "Dépôt en cours…" : "Ajouter des fichiers"}
                  </button>
                  {erreurDepot ? (
                    <p role="alert" className="text-danger mt-2 text-sm">
                      {erreurDepot}
                    </p>
                  ) : null}
                  {pieces.length > 0 ? (
                    <ul className="mt-4 space-y-2">
                      {pieces.map((piece) => (
                        <li
                          key={piece.id}
                          className="border-line-strong bg-surface rounded-control flex items-center justify-between gap-4 border px-4 py-3"
                        >
                          <span className="text-ink min-w-0 truncate text-sm">{piece.nom}</span>
                          <span className="text-ink-mute font-mono text-xs">
                            {Math.max(1, Math.round(piece.taille / 1024))} Ko
                          </span>
                          <button
                            type="button"
                            aria-label={"Retirer " + piece.nom}
                            onClick={() => retirerPiece(piece.id)}
                            className="text-ink-mute hover:text-danger focus-visible:ring-signal rounded-vif shrink-0 p-1 transition-colors focus-visible:ring-2 focus-visible:outline-none"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={2}
                              aria-hidden="true"
                              className="h-4 w-4"
                            >
                              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
                            </svg>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                {/* Frais de dossier : annoncés en toute transparence, non
                    bloquants — le devis reste gratuit à la demande. */}
                <div className="border-line-strong bg-elevated rounded-control border p-4">
                  <p className="text-ink text-sm font-medium">Frais de dossier</p>
                  <p className="text-ink-soft mt-1 text-sm">
                    {new Intl.NumberFormat("fr-FR").format(LIMITES.devis.fraisDemande)} FCFA,
                    payables après acceptation du devis. La demande elle-même est gratuite et sans
                    engagement.
                  </p>
                </div>
              </div>
            ) : null}

            {etape === 3 ? (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-ink text-xl font-semibold">Vos coordonnées</h2>
                  <p className="text-ink-soft mt-2 text-sm">
                    Nous vous répondrons sous 24 h ouvrées.
                  </p>
                </div>
                <div>
                  <label htmlFor="devis-nom" className="text-ink mb-2 block text-sm font-medium">
                    Nom
                  </label>
                  <input
                    id="devis-nom"
                    type="text"
                    autoComplete="name"
                    placeholder="Awa Ngo Bassong"
                    aria-required="true"
                    aria-invalid={Boolean(errors.nom)}
                    {...register("nom")}
                    className={cn(
                      "rounded-control bg-surface text-ink placeholder:text-ink-mute focus-visible:ring-signal w-full border px-4 py-3 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
                      errors.nom ? "border-danger" : "border-line-strong"
                    )}
                  />
                  {errors.nom ? (
                    <p role="alert" className="text-danger mt-2 text-sm">
                      {errors.nom.message}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label
                    htmlFor="devis-telephone"
                    className="text-ink mb-2 block text-sm font-medium"
                  >
                    Téléphone
                  </label>
                  <input
                    id="devis-telephone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="6 90 00 00 00"
                    aria-required="true"
                    aria-invalid={Boolean(errors.telephone)}
                    aria-describedby="devis-telephone-aide"
                    {...register("telephone")}
                    className={cn(
                      "rounded-control bg-surface text-ink placeholder:text-ink-mute focus-visible:ring-signal w-full border px-4 py-3 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
                      errors.telephone ? "border-danger" : "border-line-strong"
                    )}
                  />
                  <p id="devis-telephone-aide" className="text-ink-soft mt-2 text-xs">
                    Numéro camerounais à 9 chiffres commençant par 6.
                  </p>
                  {errors.telephone ? (
                    <p role="alert" className="text-danger mt-2 text-sm">
                      {errors.telephone.message}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label htmlFor="devis-email" className="text-ink mb-2 block text-sm font-medium">
                    Email (optionnel)
                  </label>
                  <input
                    id="devis-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="votre@email.com"
                    aria-invalid={Boolean(errors.email)}
                    {...register("email")}
                    className={cn(
                      "rounded-control bg-surface text-ink placeholder:text-ink-mute focus-visible:ring-signal w-full border px-4 py-3 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
                      errors.email ? "border-danger" : "border-line-strong"
                    )}
                  />
                  {errors.email ? (
                    <p role="alert" className="text-danger mt-2 text-sm">
                      {errors.email.message}
                    </p>
                  ) : null}
                </div>
                <div className="flex items-start gap-3">
                  <input
                    id="devis-whatsapp"
                    type="checkbox"
                    {...register("whatsapp")}
                    className="border-line-strong accent-accent rounded-vif mt-1 h-5 w-5 shrink-0 border"
                  />
                  <div>
                    <label htmlFor="devis-whatsapp" className="text-ink text-sm font-medium">
                      Me contacter par WhatsApp
                    </label>
                    <p className="text-ink-soft mt-1 text-xs">
                      Canal privilégié pour le Cameroun et la diaspora.
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {erreurEnvoi ? (
              <p role="alert" className="text-danger mt-4 text-sm">
                {erreurEnvoi}
              </p>
            ) : null}

            <div className="flex items-center justify-between pt-6">
              {etape > 0 ? (
                <button
                  type="button"
                  onClick={retour}
                  className="rounded-control border-line-strong text-ink hover:bg-elevated focus-visible:ring-signal inline-flex h-12 items-center border px-8 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  Retour
                </button>
              ) : (
                <span aria-hidden="true" />
              )}
              {etape < TOTAL_ETAPES - 1 ? (
                <button
                  type="button"
                  onClick={suivant}
                  className="rounded-control bg-accent text-accent-encre hover:bg-accent-survol focus-visible:ring-signal inline-flex h-12 items-center px-8 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  Suivant
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={envoi}
                  aria-busy={envoi}
                  className="rounded-control bg-accent text-accent-encre hover:bg-accent-survol focus-visible:ring-signal inline-flex h-12 items-center px-8 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50"
                >
                  {envoi ? "Envoi en cours…" : "Envoyer ma demande"}
                </button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </form>

      <div className="rounded-control bg-elevated mt-8 p-4">
        <p className="text-ink-soft text-sm">
          Vos données restent confidentielles. Réponse garantie sous 24 h ouvrées.
        </p>
      </div>
    </div>
  );
}
