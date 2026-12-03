/**
 * Copie partagée : ce que le back-office promet (ou ne promet pas) au sujet de
 * la vitrine.
 *
 * Ces trois phrases sont écrites une seule fois. Un avertissement recopié dans
 * six écrans diverge dès qu'un fait change — et c'est ce qui est arrivé : la
 * vitrine lit désormais une projection publique, alors que cinq écrans
 * affirmaient encore le contraire. Le texte exact d'un état de produit est une
 * donnée, pas un ornement.
 */

/**
 * Bandeau des écrans de données dont la publication touche la vitrine.
 *
 * L'API commune arrive en phase 6 : jusque-là, la vitrine sert sa propre
 * projection de démonstration et publier ici ne change pas la page publique.
 */
export const NOTE_ETAT_VITRINE =
  "La vitrine sert sa propre projection de démonstration : publier ici enregistre un statut, pas encore la page publique. Le branchement se fait avec l'API commune.";

/**
 * Encadré des aperçus éditoriaux (plan, contenu, projet).
 *
 * Un aperçu qui pretend montrer le site est une promesse que la démo ne tient
 * pas : il montre la carte éditoriale, et le dit.
 */
export const NOTE_APERCU_VITRINE =
  "Cet aperçu montre la carte éditoriale enregistrée ici, pas le rendu de la vitrine — la vitrine lit sa propre projection de démonstration.";

/**
 * File des leads.
 *
 * Un lead ne repart pas vers le site : il entre dans la file de travail. Le
 * dire évite qu'un opérateur cherche où « pousser » une demande.
 */
export const NOTE_FILE_LEADS =
  "Un lead entre dans cette file et n'en ressort pas vers la vitrine : le suivi se fait ici, le branchement commun arrive avec l'API.";
