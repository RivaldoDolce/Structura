import { cn } from "@/frontend/lib/cn";

export interface KickerProps {
  number?: string;
  label: string;
  /** Ton encre pour les scènes ivoire, ink par défaut sur fond sombre. */
  tone?: "sombre" | "clair";
  className?: string;
}

export function Kicker({ number, label, tone = "sombre", className }: KickerProps) {
  const clair = tone === "clair";
  // Le cartouche se lit en signal : face claire de la console sur bleu nuit,
  // latérite tenue sur papier et béton. Les deux valeurs sont mesurées AA ; la
  // latérite sèche (#b9561f) ne porte jamais un libellé de 12 px.
  const accent = clair ? "text-signal-encre" : "text-signal";
  const reglette = clair ? "bg-signal-encre" : "bg-accent";
  const texte = clair ? "text-encre-soft" : "text-ink-soft";

  return (
    <p
      className={cn(
        "text-mono-xs tracking-annotation flex items-center gap-3 font-mono uppercase",
        accent,
        className
      )}
    >
      <span aria-hidden="true" className={cn("h-px w-8", reglette)} />
      {number ? <span>{number}</span> : null}
      <span className={texte}>{label}</span>
    </p>
  );
}
