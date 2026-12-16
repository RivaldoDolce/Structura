import { createHmac } from "node:crypto";
import { isIP } from "node:net";

export type AuditAction =
  | "auth.connexion"
  | "auth.deconnexion"
  | "devis.cree"
  | "devis.piece"
  | "devis.piege"
  | "devis.reclame"
  | "chantier.avancement"
  | "chantier.attribution"
  | "chantier.attribution.revoquee"
  | "tache.creee"
  | "tache.modifiee"
  | "tache.supprimee"
  | "notification.echeance"
  | "maintenance.activee"
  | "maintenance.desactivee"
  | "utilisateur.permission"
  | "acces.refuse"
  | "systeme.erreur";

export interface AuditEntry {
  action: AuditAction;
  actorId: string | null;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  ip?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}

export interface AuditRecord {
  action: AuditAction;
  actorId: string | null;
  entity: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  ipHash: string | null;
  userAgent: string | null;
  requestId: string | null;
  createdAt: Date;
}

export interface AuditStore {
  save(record: AuditRecord): Promise<void>;
}

export interface AuditJournalOptions {
  pepper: string;
  now?: () => Date;
  onError?: (error: unknown) => void;
}

const CLES_SENSIBLES = new Set(["cle", "key"]);
const FRAGMENTS_SENSIBLES = [
  "password",
  "motdepasse",
  "secret",
  "token",
  "jeton",
  "authorization",
  "cookie",
  "apikey",
  "privatekey",
  "credential",
];
const MAX_PROFONDEUR = 6;
const MAX_CLEFS = 50;
const MAX_ELEMENTS = 50;
const MAX_TEXTE = 512;

function normaliserCle(cle: string): string {
  return cle
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/gi, "")
    .toLowerCase();
}

function estSensible(cle: string): boolean {
  const normalisee = normaliserCle(cle);
  return (
    CLES_SENSIBLES.has(normalisee) ||
    FRAGMENTS_SENSIBLES.some((fragment) => normalisee.includes(fragment))
  );
}

function nettoyerTexte(valeur: string): string {
  return valeur
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, MAX_TEXTE);
}

/** Reduit une valeur a ce qui peut etre conserve sans risque dans un journal. */
function redactAuditValue(
  valeur: unknown,
  profondeur: number = 0,
  vus: WeakSet<object> = new WeakSet()
): unknown {
  if (valeur === null || valeur === undefined) {
    return null;
  }
  if (typeof valeur === "string") {
    return nettoyerTexte(valeur);
  }
  if (typeof valeur === "number") {
    return Number.isFinite(valeur) ? valeur : null;
  }
  if (typeof valeur === "boolean") {
    return valeur;
  }
  if (typeof valeur === "bigint") {
    return valeur.toString();
  }
  if (valeur instanceof Date) {
    return valeur.toISOString();
  }
  if (profondeur >= MAX_PROFONDEUR) {
    return "[tronque]";
  }
  if (typeof valeur === "object") {
    if (vus.has(valeur)) {
      return "[circulaire]";
    }
    vus.add(valeur);
    if (Array.isArray(valeur)) {
      return valeur
        .slice(0, MAX_ELEMENTS)
        .map((element) => redactAuditValue(element, profondeur + 1, vus));
    }
    const resultat: Record<string, unknown> = {};
    const entrees = Object.entries(valeur as Record<string, unknown>).slice(0, MAX_CLEFS);
    for (const [cle, contenu] of entrees) {
      if (cle === "__proto__" || cle === "constructor" || cle === "prototype") {
        continue;
      }
      resultat[cle] = estSensible(cle)
        ? "[masque]"
        : redactAuditValue(contenu, profondeur + 1, vus);
    }
    return resultat;
  }
  return null;
}

/**
 * Ramene les differentes ecritures d une meme adresse IPv6 a une seule forme.
 * Sans cela, un client pourrait contourner le quota en changeant la casse ou
 * la compression de son adresse. Les adresses a zone (fe80::1%eth0) sont
 * refusees : un tel suffixe depend de la machine et n a pas sa place dans un
 * en-tete de proxy.
 */
function adresseCanonique(ip: string): string | null {
  const valeur = ip.trim();
  if (!valeur || valeur.length > 45 || valeur.includes("%")) {
    return null;
  }

  const mappeeDirecte = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(valeur);
  const sansMappageDirect = mappeeDirecte ? mappeeDirecte[1] : valeur;
  const famille = isIP(sansMappageDirect);
  if (famille === 0) {
    return null;
  }
  if (famille === 4) {
    return sansMappageDirect;
  }

  try {
    const hote = new URL(`http://[${sansMappageDirect}]/`).hostname;
    if (!hote.startsWith("[") || !hote.endsWith("]")) {
      return null;
    }
    const canonique = hote.slice(1, -1).toLowerCase();
    const mappeeHexadecimale = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(canonique);
    if (mappeeHexadecimale) {
      const haut = Number.parseInt(mappeeHexadecimale[1], 16);
      const bas = Number.parseInt(mappeeHexadecimale[2], 16);
      return [haut >> 8, haut & 0xff, bas >> 8, bas & 0xff].join(".");
    }
    return canonique;
  } catch {
    return null;
  }
}

/**
 * Hache l adresse IP avec un secret de deploiement. Le journal reste utile
 * pour correler des evenements sans conserver d adresse personnelle en clair.
 */
export function hashIp(ip: string, pepper: string): string | null {
  if (typeof ip !== "string") {
    return null;
  }
  const normalisee = adresseCanonique(ip);
  if (!normalisee) {
    return null;
  }
  return createHmac("sha256", pepper).update(normalisee).digest("hex");
}

function nettoyerAgent(valeur: string | null | undefined): string | null {
  if (typeof valeur !== "string" || valeur.length === 0) {
    return null;
  }
  return (
    valeur
      .replace(/[\u0000-\u001f\u007f]/g, " ")
      .trim()
      .slice(0, 256) || null
  );
}

function nettoyerIdentifiant(valeur: string | null | undefined, max: number): string | null {
  if (typeof valeur !== "string" || valeur.length === 0) {
    return null;
  }
  const nettoyee = valeur.replace(/[^A-Za-z0-9._:-]/g, "").slice(0, max);
  return nettoyee || null;
}

/**
 * Journal d audit : ne leve jamais, pour ne pas faire echouer une operation
 * metier deja appliquee, mais signale toute panne a l appelant.
 */
export class AuditJournal {
  private readonly now: () => Date;

  constructor(
    private readonly store: AuditStore,
    private readonly options: AuditJournalOptions
  ) {
    this.now = options.now ?? (() => new Date());
  }

  async record(entry: AuditEntry): Promise<void> {
    try {
      const metadata: Record<string, unknown> = {};
      if (entry.before !== undefined) {
        metadata.before = redactAuditValue(entry.before);
      }
      if (entry.after !== undefined) {
        metadata.after = redactAuditValue(entry.after);
      }

      await this.store.save({
        action: entry.action,
        actorId: entry.actorId,
        entity: nettoyerTexte(entry.entity).slice(0, 64),
        entityId: nettoyerIdentifiant(entry.entityId, 64),
        metadata: Object.keys(metadata).length > 0 ? metadata : null,
        ipHash: entry.ip ? hashIp(entry.ip, this.options.pepper) : null,
        userAgent: nettoyerAgent(entry.userAgent),
        requestId: nettoyerIdentifiant(entry.requestId, 128),
        createdAt: this.now(),
      });
    } catch (error) {
      this.options.onError?.(error);
    }
  }
}
