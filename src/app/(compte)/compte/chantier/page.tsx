import { redirect } from "next/navigation";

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

function formatMontant(montant: number): string {
  return new Intl.NumberFormat("fr-FR").format(montant) + " FCFA";
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(date);
}

/**
 * Espace de suivi du client : ses chantiers, leur avancement et la prochaine
 * échéance de paiement. L'identité vient du cookie de session vérifié
 * cryptographiquement — jamais d'un paramètre d'URL.
 */
export default async function PageChantiers() {
  const userId = await identiteClient();
  if (!userId) {
    redirect("/compte/connexion?callbackUrl=/compte/chantier");
  }

  const suivi = createSuiviClientService({ repository: new PrismaSuiviClientRepository() });
  const chantiers = await suivi.listerChantiers(userId);

  return (
    <div className="max-w-content mx-auto px-4 py-16 md:px-6 md:py-24">
      <header className="mb-12">
        <p className="text-signal font-mono text-xs uppercase">Espace client</p>
        <h1 className="font-display text-ink mt-3 text-3xl font-bold md:text-4xl">Mes chantiers</h1>
        <p className="text-ink-soft mt-3 max-w-xl">
          Suivez l’avancement de vos projets et préparez chaque échéance de paiement.
        </p>
      </header>

      {chantiers.length === 0 ? (
        <div className="border-line-strong bg-surface rounded-card border p-8 text-center">
          <p className="text-ink">Aucun chantier en cours pour le moment.</p>
          <p className="text-ink-soft mt-2 text-sm">
            Une fois votre demande de devis acceptée, votre chantier apparaîtra ici.
          </p>
        </div>
      ) : (
        <ul className="grid gap-6 md:grid-cols-2">
          {chantiers.map((chantier) => (
            <li key={chantier.id}>
              <a
                href={"/compte/chantier/" + chantier.id}
                className="border-line-strong bg-surface hover:border-signal rounded-card focus-visible:ring-signal block border p-6 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-ink-mute font-mono text-xs">{chantier.reference}</p>
                    <h2 className="font-display text-ink mt-1 text-xl font-semibold">
                      {chantier.titre}
                    </h2>
                    <p className="text-ink-soft mt-1 text-sm">{chantier.localisation}</p>
                  </div>
                  <span className="border-line-strong text-ink rounded-vif shrink-0 border px-3 py-1 text-xs font-medium">
                    {PHASES[chantier.phaseActuelle] ?? chantier.phaseActuelle}
                  </span>
                </div>

                <div className="mt-6">
                  <div className="text-ink-soft mb-2 flex items-center justify-between text-xs">
                    <span>Avancement</span>
                    <span className="text-signal font-mono font-semibold">
                      {chantier.pourcentageAvancement} %
                    </span>
                  </div>
                  <div className="bg-elevated h-2 w-full overflow-hidden">
                    <div
                      className="bg-accent h-full transition-[width]"
                      style={{ width: chantier.pourcentageAvancement + "%" }}
                    />
                  </div>
                </div>

                {chantier.prochaineEcheance ? (
                  <div className="border-line-strong bg-elevated rounded-control mt-6 border p-4">
                    <p className="text-ink text-sm font-medium">
                      Prochaine étape : {chantier.prochaineEcheance.titre}
                    </p>
                    <p className="text-ink-soft mt-1 text-sm">
                      {chantier.prochaineEcheance.joursRestants <= 14 ? (
                        <>
                          À préparer :{" "}
                          <strong className="text-signal">
                            {formatMontant(chantier.prochaineEcheance.montantFcfa)}
                          </strong>{" "}
                          avant le {formatDate(chantier.prochaineEcheance.dateDebut)} (dans{" "}
                          {chantier.prochaineEcheance.joursRestants} jours).
                        </>
                      ) : (
                        <>
                          Prévoir {formatMontant(chantier.prochaineEcheance.montantFcfa)} pour le{" "}
                          {formatDate(chantier.prochaineEcheance.dateDebut)}.
                        </>
                      )}
                    </p>
                  </div>
                ) : null}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
