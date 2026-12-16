import { getBackend } from "@/backend/container";
import { readBoundedBody } from "@/backend/http/body";
import { runPreflight, runRoute } from "@/backend/http/next";
import { LIMITES } from "@/shared/constants/limites";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Marge au-dessus de la taille utile : un fichier au-delà de la limite est
 * refusé par le service avec un message clair, pas par une troncature réseau.
 */
const LIMITE_FLUX = LIMITES.devis.taillePieceMax + 1024;

/** Preflight CORS : seules les origines configurees recoivent une reponse. */
export function OPTIONS(request: Request): Response {
  return runPreflight(request);
}

/**
 * Dépose une pièce jointe : le corps de la requête EST le fichier (pas de
 * multipart, donc aucun parseur de plus à sécuriser). Le nom d'affichage est
 * transmis en paramètre d'URL et n'est utilisé que pour l'affichage.
 *
 * Type réel décidé par les octets magiques, taille bornée en flux, chemin de
 * stockage aléatoire. La pièce reste orpheline jusqu'à la soumission du
 * devis qui la référence ; sans rattachement sous 24 h, elle est purgée.
 */
export async function POST(request: Request): Promise<Response> {
  return runRoute<undefined>(
    {
      name: "devis.fichiers.depot",
      methods: ["POST"],
      access: "public",
      // 10 dépôts par heure et par IP : la fonctionnalité n'exige pas plus,
      // et cette borne freine toute ferme de téléversement.
      rateLimit: { max: 10, windowMs: 60 * 60 * 1000 },
      maxBodyBytes: LIMITE_FLUX,
      handler: async ({ request: requete, requestId }) => {
        const url = new URL(requete.url);
        const nomFourni = url.searchParams.get("nom");
        const octets = await readBoundedBody(requete, LIMITE_FLUX);
        const piece = await getBackend().fichiers.enregistrer({
          nomFourni,
          octets,
          trace: { requestId },
        });
        return { status: 201, body: { piece } };
      },
    },
    request
  );
}
