import { redirect } from "next/navigation";

/** L'espace s'ouvre sur le suivi des chantiers. */
export default function PageCompte() {
  redirect("/compte/chantier");
}
