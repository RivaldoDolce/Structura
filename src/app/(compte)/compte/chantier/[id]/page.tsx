import { notFound, redirect } from "next/navigation";
import Link from "next/link";

import { identiteClient } from "@/backend/features/suivi-client/session-rsc";
import { createSuiviClientService } from "@/backend/features/suivi-client/service";
import { PrismaSuiviClientRepository } from "@/backend/features/suivi-client/prisma-repository";

export const dynamic = "force-dynamic";

const PHASES: Record<string, string> = {
  ETUDE: "Étude",
  FONDATIONS: "Fondations",
  ELEVATION: "Élévation",
  CHARPENTE: "Charpente",
  COUVERTURE: "Couverture",
  INSTALLATIONS: "Installations",
  FINITIONS: "Finitions",
  LIVRAISON: "Livraison",
};

const STATUTS: Record<string, string> = {
  A_FAIRE: "À faire",
  EN_COURS: "En cours",
  EN_ATTENTE: "En attente",
  TERMINEE: "Terminée",
  ANNULEE: "Annulée",
};

function formatMontant(montant: number): string {
  return new Intl.NumberFormat("fr-FR").format(montant) + " FCFA";
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(date);
}

/**
 * Détail d'un chantier côté client. Le service vérifie l'appartenance : un
 * chantier d'autrui renvoie 404, sans divulguer son existence.
 */
export default async function PageChantier(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const userId = await identiteClient();
  if (!userId) {
    redirect("/compte/connexion?callbackUrl=/compte/chantier/" + id);
  }

  const suivi = createSuiviClientService({ repository: new PrismaSuiviClientRepository() });
  let chantier;
  try {
    chantier = await suivi.chargerChantier(userId, id);
  } catch {
    notFound();
  }

  const echeance = chantier.prochaineEcheance;

  return (
    <div className="max-w-content mx-auto px-4 py-16 md:px-6 md:py-24">
      <p className="text-ink-mute font-mono text-xs">
        <Link href="/compte/chantier" className="hover:text-signal transition-colors">
          Mes chantiers
        </Link>{" "}
        / {chantier.reference}
      </p>
      <header className="mt-4 mb-12 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-ink text-3xl font-bold md:text-4xl">{chantier.titre}</h1>
          <p className="text-ink-soft mt-2">{chantier.localisation}</p>
        </div>
        <span className="border-line-strong text-ink rounded-vif border px-3 py-1 text-xs font-medium">
          {PHASES[chantier.phaseActuelle] ?? chantier.phaseActuelle}
        </span>
      </header>

      {/* Échéance à venir : l'information principale, mise en évidence. */}
      {echeance ? (
        <section
          aria-label="Prochaine échéance de paiement"
          className={
            echeance.joursRestants <= 14
              ? "border-signal bg-accent/10 rounded-card mb-12 border-2 p-6"
              : "border-line-strong bg-surface rounded-card mb-12 border p-6"
          }
        >
          <p className="text-signal font-mono text-xs uppercase">Prochaine échéance</p>
          <h2 className="font-display text-ink mt-2 text-xl font-semibold">{echeance.titre}</h2>
          <p className="text-ink-soft mt-3 text-sm">
            Début des travaux le{" "}
            <strong className="text-ink">{formatDate(echeance.dateDebut)}</strong>
            {echeance.joursRestants >= 0 ? <> — dans {echeance.joursRestants} jours.</> : "."}
          </p>
          <p className="text-ink mt-4 text-lg">
            Montant à prévoir :{" "}
            <strong className="text-signal font-mono">{formatMontant(echeance.montantFcfa)}</strong>
          </p>
          <p className="text-ink-soft mt-2 text-xs">
            Notre équipe vous contactera pour organiser le paiement avant le démarrage.
          </p>
        </section>
      ) : null}

      <section aria-label="Avancement du chantier" className="mb-12">
        <div className="text-ink-soft mb-2 flex items-center justify-between text-sm">
          <span>Avancement global</span>
          <span className="text-signal font-mono font-semibold">
            {chantier.pourcentageAvancement} %
          </span>
        </div>
        <div className="bg-elevated h-3 w-full overflow-hidden">
          <div
            className="bg-accent h-full transition-[width]"
            style={{ width: chantier.pourcentageAvancement + "%" }}
          />
        </div>
        {chantier.dateFinPrevue ? (
          <p className="text-ink-soft mt-3 text-sm">
            Livraison prévue le{" "}
            <strong className="text-ink">{formatDate(chantier.dateFinPrevue)}</strong>.
          </p>
        ) : null}
      </section>

      <section aria-label="Tâches du chantier">
        <h2 className="font-display text-ink mb-6 text-xl font-semibold">Programme des tâches</h2>
        {chantier.taches.length === 0 ? (
          <p className="text-ink-soft">Le programme détaillé sera publié prochainement.</p>
        ) : (
          <ol className="space-y-3">
            {chantier.taches.map((tache) => (
              <li
                key={tache.id}
                className="border-line-strong bg-surface rounded-control flex flex-wrap items-center justify-between gap-3 border px-4 py-3"
              >
                <span className="text-ink text-sm font-medium">{tache.titre}</span>
                <span className="flex items-center gap-4 text-xs">
                  {tache.montantFcfa !== null ? (
                    <span className="text-ink-soft font-mono">
                      {formatMontant(Number(tache.montantFcfa))}
                    </span>
                  ) : null}
                  {tache.dateDebut ? (
                    <span className="text-ink-mute font-mono">{formatDate(tache.dateDebut)}</span>
                  ) : null}
                  <span
                    className={
                      tache.statut === "TERMINEE"
                        ? "text-ok font-medium"
                        : tache.statut === "EN_COURS"
                          ? "text-signal font-medium"
                          : "text-ink-soft font-medium"
                    }
                  >
                    {STATUTS[tache.statut] ?? tache.statut}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
