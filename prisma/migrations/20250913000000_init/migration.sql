-- CreateEnum
CREATE TYPE "Role" AS ENUM ('CLIENT', 'CHEF_DE_PROJET', 'ADMIN', 'SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "TypeBien" AS ENUM ('VENTE', 'LOCATION');

-- CreateEnum
CREATE TYPE "StatutVisite" AS ENUM ('PROGRAMMEE', 'CONFIRMEE', 'ANNULEE');

-- CreateEnum
CREATE TYPE "TypeCommande" AS ENUM ('PLAN', 'MEUBLE', 'ACOMPTE_CHANTIER');

-- CreateEnum
CREATE TYPE "StatutCommande" AS ENUM ('EN_ATTENTE', 'PAYE', 'LIVRE', 'ANNULE', 'REMBOURSE');

-- CreateEnum
CREATE TYPE "MoyenPaiement" AS ENUM ('MTN_MOMO', 'ORANGE_MONEY', 'CARTE_BANCAIRE');

-- CreateEnum
CREATE TYPE "StatutPaiement" AS ENUM ('EN_ATTENTE', 'SUCCES', 'ECHEC', 'REMBOURSE');

-- CreateEnum
CREATE TYPE "TypeDevis" AS ENUM ('INGENIERIE', 'EBENISTERIE', 'IMMobilier');

-- CreateEnum
CREATE TYPE "StatutDevis" AS ENUM ('EN_ATTENTE', 'EN_COURS', 'PROPOSE', 'ACCEPTE', 'REFUSE', 'EXPIRE');

-- CreateEnum
CREATE TYPE "PhaseChantier" AS ENUM ('ETUDE', 'FONDATIONS', 'ELEVATION', 'CHARPENTE', 'COUVERTURE', 'INSTALLATIONS', 'FINITIONS', 'LIVRAISON');

-- CreateEnum
CREATE TYPE "StatutTache" AS ENUM ('A_FAIRE', 'EN_COURS', 'EN_ATTENTE', 'TERMINEE', 'ANNULEE');

-- CreateEnum
CREATE TYPE "PrioriteTache" AS ENUM ('BASSE', 'NORMALE', 'HAUTE', 'CRITIQUE');

-- CreateEnum
CREATE TYPE "StatutRapport" AS ENUM ('BROUILLON', 'PUBLIE', 'VERROUILLE');

-- CreateEnum
CREATE TYPE "StatutAppro" AS ENUM ('EN_ATTENTE', 'VALIDEE', 'REFUSEE', 'COMMANDEE', 'RECUE');

-- CreateEnum
CREATE TYPE "SourceLead" AS ENUM ('SITE_WEB', 'WHATSAPP', 'TELEPHONE', 'RESEAUX_SOCIAUX', 'REFERENCE', 'BOUTIQUE');

-- CreateEnum
CREATE TYPE "StatutLead" AS ENUM ('NOUVEAU', 'CONTACTE', 'QUALIFIE', 'PROPOSITION', 'NEGOCIATION', 'CONVERTI', 'PERDU');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "telephone" TEXT,
    "nom" TEXT NOT NULL,
    "prenom" TEXT,
    "mot_de_passe_hash" TEXT,
    "role" "Role" NOT NULL DEFAULT 'CLIENT',
    "pays" TEXT,
    "avatar_url" TEXT,
    "email_verifie_le" TIMESTAMP(3),
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "derniere_connexion" TIMESTAMP(3),
    "two_factor_enabled" BOOLEAN NOT NULL DEFAULT false,
    "two_factor_secret" TEXT,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mis_a_jour_le" TIMESTAMP(3) NOT NULL,
    "supprime_le" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plans" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "type_batiment" TEXT NOT NULL,
    "superficie_m2" DECIMAL(8,2),
    "nb_niveaux" INTEGER,
    "nb_chambres" INTEGER,
    "nb_salles_de_bain" INTEGER,
    "prix_fcfa" DECIMAL(12,0) NOT NULL,
    "description" TEXT,
    "caracteristiques" JSONB,
    "fichier_apercu_url" TEXT,
    "fichier_complet_url" TEXT,
    "images" JSONB,
    "publie" BOOLEAN NOT NULL DEFAULT true,
    "nb_ventes" INTEGER NOT NULL DEFAULT 0,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mis_a_jour_le" TIMESTAMP(3) NOT NULL,
    "supprime_le" TIMESTAMP(3),

    CONSTRAINT "plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plans_categories" (
    "id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "categorie_id" UUID NOT NULL,

    CONSTRAINT "plans_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" UUID NOT NULL,
    "nom" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" TEXT NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "produits_ebenisterie" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "essence_bois" TEXT NOT NULL,
    "prix_base_fcfa" DECIMAL(12,0) NOT NULL,
    "options" JSONB,
    "description" TEXT,
    "dimensions" JSONB,
    "images" JSONB,
    "publie" BOOLEAN NOT NULL DEFAULT true,
    "nb_ventes" INTEGER NOT NULL DEFAULT 0,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mis_a_jour_le" TIMESTAMP(3) NOT NULL,
    "supprime_le" TIMESTAMP(3),

    CONSTRAINT "produits_ebenisterie_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "biens_immobiliers" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "type" "TypeBien" NOT NULL,
    "localisation" TEXT NOT NULL,
    "quartier" TEXT,
    "prix_fcfa" DECIMAL(12,0) NOT NULL,
    "surface_m2" DECIMAL(8,2),
    "nb_pieces" INTEGER,
    "nb_chambres" INTEGER,
    "documents_juridiques" JSONB,
    "description" TEXT,
    "images" JSONB,
    "publie" BOOLEAN NOT NULL DEFAULT true,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mis_a_jour_le" TIMESTAMP(3) NOT NULL,
    "supprime_le" TIMESTAMP(3),

    CONSTRAINT "biens_immobiliers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "visites" (
    "id" UUID NOT NULL,
    "bien_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "date_visite" TIMESTAMP(3) NOT NULL,
    "statut" "StatutVisite" NOT NULL DEFAULT 'PROGRAMMEE',
    "notes" TEXT,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "visites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commandes" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "type" "TypeCommande" NOT NULL,
    "reference_article" TEXT,
    "montant_total_fcfa" DECIMAL(12,0) NOT NULL,
    "montant_paye_fcfa" DECIMAL(12,0) NOT NULL DEFAULT 0,
    "statut" "StatutCommande" NOT NULL DEFAULT 'EN_ATTENTE',
    "details" JSONB,
    "facture_numero" TEXT,
    "facture_url" TEXT,
    "notes" TEXT,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mis_a_jour_le" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "commandes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "paiements" (
    "id" UUID NOT NULL,
    "commande_id" UUID NOT NULL,
    "reference_cinetpay" TEXT,
    "montant_fcfa" DECIMAL(12,0) NOT NULL,
    "moyen" "MoyenPaiement" NOT NULL,
    "statut" "StatutPaiement" NOT NULL DEFAULT 'EN_ATTENTE',
    "metadata" JSONB,
    "recu_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "paiements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "achats_plans" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "montant_fcfa" DECIMAL(12,0) NOT NULL,
    "statut" "StatutCommande" NOT NULL DEFAULT 'EN_ATTENTE',
    "fichier_telecharge" BOOLEAN NOT NULL DEFAULT false,
    "nb_telechargements" INTEGER NOT NULL DEFAULT 0,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "achats_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "devis" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "user_id" UUID,
    "type" "TypeDevis" NOT NULL,
    "statut" "StatutDevis" NOT NULL DEFAULT 'EN_ATTENTE',
    "nom" TEXT NOT NULL,
    "email" TEXT,
    "telephone" TEXT,
    "description" TEXT,
    "superficie_m2" DECIMAL(8,2),
    "nb_niveaux" INTEGER,
    "details" JSONB,
    "montant_estime" DECIMAL(12,0),
    "montant_final" DECIMAL(12,0),
    "pdf_url" TEXT,
    "expires_le" TIMESTAMP(3),
    "traite_le" TIMESTAMP(3),
    "notes" TEXT,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mis_a_jour_le" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "devis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "demandes_sur_mesure" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "produit_id" UUID,
    "nom" TEXT NOT NULL,
    "email" TEXT,
    "telephone" TEXT,
    "description" TEXT,
    "photo_url" TEXT,
    "statut" TEXT NOT NULL DEFAULT 'en_attente',
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "demandes_sur_mesure_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chantiers" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "titre" TEXT NOT NULL,
    "localisation" TEXT NOT NULL,
    "type_projet" TEXT NOT NULL,
    "phase_actuelle" "PhaseChantier" NOT NULL,
    "surface_m2" DECIMAL(8,2),
    "nb_niveaux" INTEGER,
    "budget_total" DECIMAL(12,0),
    "date_debut" TIMESTAMP(3),
    "date_fin_prevue" TIMESTAMP(3),
    "date_fin_reelle" TIMESTAMP(3),
    "pourcentage_avancement" INTEGER NOT NULL DEFAULT 0,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mis_a_jour_le" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "chantiers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal_chantier" (
    "id" UUID NOT NULL,
    "chantier_id" UUID NOT NULL,
    "titre" TEXT NOT NULL,
    "contenu" TEXT NOT NULL,
    "media_urls" JSONB,
    "publie_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publie_par" UUID,

    CONSTRAINT "journal_chantier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "depenses_chantier" (
    "id" UUID NOT NULL,
    "chantier_id" UUID NOT NULL,
    "libelle" TEXT NOT NULL,
    "montant_fcfa" DECIMAL(12,0) NOT NULL,
    "categorie" TEXT NOT NULL,
    "justificatif_url" TEXT,
    "date_depense" TIMESTAMP(3) NOT NULL,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "depenses_chantier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "taches" (
    "id" UUID NOT NULL,
    "chantier_id" UUID NOT NULL,
    "titre" TEXT NOT NULL,
    "description" TEXT,
    "statut" "StatutTache" NOT NULL DEFAULT 'A_FAIRE',
    "priorite" "PrioriteTache" NOT NULL DEFAULT 'NORMALE',
    "date_debut" TIMESTAMP(3),
    "date_fin" TIMESTAMP(3),
    "assigne_a" UUID,
    "parent_id" UUID,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mis_a_jour_le" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "taches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "equipes_chantier" (
    "id" UUID NOT NULL,
    "chantier_id" UUID NOT NULL,
    "nom" TEXT NOT NULL,
    "chef_equipe" UUID,
    "effectif" INTEGER NOT NULL DEFAULT 0,
    "specialite" TEXT,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "equipes_chantier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "effectif_jour" (
    "id" UUID NOT NULL,
    "chantier_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "effectif" INTEGER NOT NULL,
    "notes" TEXT,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "effectif_jour_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rapports_journaliers" (
    "id" UUID NOT NULL,
    "chantier_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "meteo" TEXT,
    "effectif" INTEGER NOT NULL,
    "avancement" TEXT,
    "travaux" TEXT NOT NULL,
    "observations" TEXT,
    "media_urls" JSONB,
    "statut" "StatutRapport" NOT NULL DEFAULT 'BROUILLON',
    "verrouille_le" TIMESTAMP(3),
    "publie_le" TIMESTAMP(3),
    "publie_par" UUID,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mis_a_jour_le" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rapports_journaliers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "demandes_appro" (
    "id" UUID NOT NULL,
    "chantier_id" UUID NOT NULL,
    "materiel" TEXT NOT NULL,
    "quantite" TEXT NOT NULL,
    "unite" TEXT NOT NULL,
    "fournisseur" TEXT,
    "cout_estime" DECIMAL(12,0),
    "urgence" "PrioriteTache" NOT NULL DEFAULT 'NORMALE',
    "statut" "StatutAppro" NOT NULL DEFAULT 'EN_ATTENTE',
    "valide_par" UUID,
    "recu_le" TIMESTAMP(3),
    "notes" TEXT,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "demandes_appro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "incidents_hse" (
    "id" UUID NOT NULL,
    "chantier_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "type" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "gravite" TEXT NOT NULL,
    "blesses" INTEGER NOT NULL DEFAULT 0,
    "mesures" TEXT,
    "media_urls" JSONB,
    "declare_par" UUID,
    "traite_le" TIMESTAMP(3),
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "incidents_hse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checklist_hse" (
    "id" UUID NOT NULL,
    "chantier_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "items" JSONB NOT NULL,
    "conforme" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "verifie_par" UUID,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "checklist_hse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "documents_chantier" (
    "id" UUID NOT NULL,
    "chantier_id" UUID NOT NULL,
    "nom" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "fichier_url" TEXT NOT NULL,
    "taille" INTEGER,
    "upload_par" UUID,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "documents_chantier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leads" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "nom" TEXT NOT NULL,
    "email" TEXT,
    "telephone" TEXT,
    "source" "SourceLead" NOT NULL,
    "statut" "StatutLead" NOT NULL DEFAULT 'NOUVEAU',
    "score" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,
    "assigne_a" UUID,
    "converti_le" TIMESTAMP(3),
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mis_a_jour_le" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activites_lead" (
    "id" UUID NOT NULL,
    "lead_id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "contenu" TEXT NOT NULL,
    "auteur" TEXT,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activites_lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "lu" BOOLEAN NOT NULL DEFAULT false,
    "lien" TEXT,
    "metadata" JSONB,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "articles" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "excerpt" TEXT,
    "contenu" TEXT NOT NULL,
    "image_urls" JSONB,
    "categorie" TEXT,
    "publie" BOOLEAN NOT NULL DEFAULT false,
    "publie_le" TIMESTAMP(3),
    "auteur" TEXT,
    "vue" INTEGER NOT NULL DEFAULT 0,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mis_a_jour_le" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "temoignages" (
    "id" UUID NOT NULL,
    "nom" TEXT NOT NULL,
    "role" TEXT,
    "contenu" TEXT NOT NULL,
    "note" INTEGER,
    "photo_url" TEXT,
    "publie" BOOLEAN NOT NULL DEFAULT false,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "temoignages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "faq" (
    "id" UUID NOT NULL,
    "question" TEXT NOT NULL,
    "reponse" TEXT NOT NULL,
    "categorie" TEXT,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "publie" BOOLEAN NOT NULL DEFAULT true,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mis_a_jour_le" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "faq_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parametres" (
    "id" UUID NOT NULL,
    "cle" TEXT NOT NULL,
    "valeur" JSONB NOT NULL,
    "description" TEXT,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mis_a_jour_le" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parametres_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "action" TEXT NOT NULL,
    "entite" TEXT NOT NULL,
    "entite_id" UUID,
    "ancien" JSONB,
    "nouveau" JSONB,
    "ip" TEXT,
    "user_agent" TEXT,
    "request_id" TEXT,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attributions_chantier" (
    "id" UUID NOT NULL,
    "chantier_id" UUID NOT NULL,
    "chef_projet_id" UUID NOT NULL,
    "attribue_par_id" UUID,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "cle_active" UUID,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoquee_le" TIMESTAMP(3),

    CONSTRAINT "attributions_chantier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jetons_reclamation_devis" (
    "id" UUID NOT NULL,
    "devis_id" UUID NOT NULL,
    "empreinte" TEXT NOT NULL,
    "expire_le" TIMESTAMP(3) NOT NULL,
    "utilise_le" TIMESTAMP(3),
    "utilise_par_id" UUID,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "jetons_reclamation_devis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cles_idempotence" (
    "id" UUID NOT NULL,
    "empreinte" TEXT NOT NULL,
    "portee" TEXT NOT NULL,
    "reponse" JSONB,
    "expire_le" TIMESTAMP(3) NOT NULL,
    "cree_le" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cles_idempotence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_key" ON "sessions"("token");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "plans_reference_key" ON "plans"("reference");

-- CreateIndex
CREATE INDEX "plans_type_batiment_idx" ON "plans"("type_batiment");

-- CreateIndex
CREATE INDEX "plans_publie_idx" ON "plans"("publie");

-- CreateIndex
CREATE UNIQUE INDEX "plans_categories_plan_id_categorie_id_key" ON "plans_categories"("plan_id", "categorie_id");

-- CreateIndex
CREATE UNIQUE INDEX "categories_nom_key" ON "categories"("nom");

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "produits_ebenisterie_reference_key" ON "produits_ebenisterie"("reference");

-- CreateIndex
CREATE INDEX "produits_ebenisterie_essence_bois_idx" ON "produits_ebenisterie"("essence_bois");

-- CreateIndex
CREATE INDEX "produits_ebenisterie_publie_idx" ON "produits_ebenisterie"("publie");

-- CreateIndex
CREATE UNIQUE INDEX "biens_immobiliers_reference_key" ON "biens_immobiliers"("reference");

-- CreateIndex
CREATE INDEX "biens_immobiliers_type_idx" ON "biens_immobiliers"("type");

-- CreateIndex
CREATE INDEX "biens_immobiliers_localisation_idx" ON "biens_immobiliers"("localisation");

-- CreateIndex
CREATE INDEX "biens_immobiliers_publie_idx" ON "biens_immobiliers"("publie");

-- CreateIndex
CREATE UNIQUE INDEX "commandes_reference_key" ON "commandes"("reference");

-- CreateIndex
CREATE INDEX "commandes_user_id_idx" ON "commandes"("user_id");

-- CreateIndex
CREATE INDEX "commandes_statut_idx" ON "commandes"("statut");

-- CreateIndex
CREATE INDEX "commandes_type_idx" ON "commandes"("type");

-- CreateIndex
CREATE UNIQUE INDEX "paiements_reference_cinetpay_key" ON "paiements"("reference_cinetpay");

-- CreateIndex
CREATE INDEX "paiements_commande_id_idx" ON "paiements"("commande_id");

-- CreateIndex
CREATE INDEX "paiements_reference_cinetpay_idx" ON "paiements"("reference_cinetpay");

-- CreateIndex
CREATE UNIQUE INDEX "achats_plans_user_id_plan_id_key" ON "achats_plans"("user_id", "plan_id");

-- CreateIndex
CREATE UNIQUE INDEX "devis_reference_key" ON "devis"("reference");

-- CreateIndex
CREATE INDEX "devis_statut_idx" ON "devis"("statut");

-- CreateIndex
CREATE INDEX "devis_type_idx" ON "devis"("type");

-- CreateIndex
CREATE UNIQUE INDEX "chantiers_reference_key" ON "chantiers"("reference");

-- CreateIndex
CREATE INDEX "chantiers_user_id_idx" ON "chantiers"("user_id");

-- CreateIndex
CREATE INDEX "chantiers_phase_actuelle_idx" ON "chantiers"("phase_actuelle");

-- CreateIndex
CREATE INDEX "journal_chantier_chantier_id_idx" ON "journal_chantier"("chantier_id");

-- CreateIndex
CREATE INDEX "depenses_chantier_chantier_id_idx" ON "depenses_chantier"("chantier_id");

-- CreateIndex
CREATE INDEX "taches_chantier_id_idx" ON "taches"("chantier_id");

-- CreateIndex
CREATE INDEX "taches_statut_idx" ON "taches"("statut");

-- CreateIndex
CREATE INDEX "equipes_chantier_chantier_id_idx" ON "equipes_chantier"("chantier_id");

-- CreateIndex
CREATE UNIQUE INDEX "effectif_jour_chantier_id_date_key" ON "effectif_jour"("chantier_id", "date");

-- CreateIndex
CREATE INDEX "rapports_journaliers_statut_idx" ON "rapports_journaliers"("statut");

-- CreateIndex
CREATE UNIQUE INDEX "rapports_journaliers_chantier_id_date_key" ON "rapports_journaliers"("chantier_id", "date");

-- CreateIndex
CREATE INDEX "demandes_appro_chantier_id_idx" ON "demandes_appro"("chantier_id");

-- CreateIndex
CREATE INDEX "demandes_appro_statut_idx" ON "demandes_appro"("statut");

-- CreateIndex
CREATE INDEX "incidents_hse_chantier_id_idx" ON "incidents_hse"("chantier_id");

-- CreateIndex
CREATE UNIQUE INDEX "checklist_hse_chantier_id_date_key" ON "checklist_hse"("chantier_id", "date");

-- CreateIndex
CREATE INDEX "documents_chantier_chantier_id_idx" ON "documents_chantier"("chantier_id");

-- CreateIndex
CREATE INDEX "leads_statut_idx" ON "leads"("statut");

-- CreateIndex
CREATE INDEX "leads_source_idx" ON "leads"("source");

-- CreateIndex
CREATE INDEX "activites_lead_lead_id_idx" ON "activites_lead"("lead_id");

-- CreateIndex
CREATE INDEX "notifications_user_id_lu_idx" ON "notifications"("user_id", "lu");

-- CreateIndex
CREATE UNIQUE INDEX "articles_slug_key" ON "articles"("slug");

-- CreateIndex
CREATE INDEX "articles_publie_idx" ON "articles"("publie");

-- CreateIndex
CREATE INDEX "temoignages_publie_idx" ON "temoignages"("publie");

-- CreateIndex
CREATE UNIQUE INDEX "parametres_cle_key" ON "parametres"("cle");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_idx" ON "audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "audit_logs_entite_entite_id_idx" ON "audit_logs"("entite", "entite_id");

-- CreateIndex
CREATE UNIQUE INDEX "attributions_chantier_cle_active_key" ON "attributions_chantier"("cle_active");

-- CreateIndex
CREATE INDEX "attributions_chantier_chef_projet_id_active_idx" ON "attributions_chantier"("chef_projet_id", "active");

-- CreateIndex
CREATE UNIQUE INDEX "attributions_chantier_chantier_id_chef_projet_id_key" ON "attributions_chantier"("chantier_id", "chef_projet_id");

-- CreateIndex
CREATE UNIQUE INDEX "jetons_reclamation_devis_devis_id_key" ON "jetons_reclamation_devis"("devis_id");

-- CreateIndex
CREATE UNIQUE INDEX "jetons_reclamation_devis_empreinte_key" ON "jetons_reclamation_devis"("empreinte");

-- CreateIndex
CREATE INDEX "jetons_reclamation_devis_expire_le_idx" ON "jetons_reclamation_devis"("expire_le");

-- CreateIndex
CREATE UNIQUE INDEX "cles_idempotence_empreinte_key" ON "cles_idempotence"("empreinte");

-- CreateIndex
CREATE INDEX "cles_idempotence_expire_le_idx" ON "cles_idempotence"("expire_le");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plans_categories" ADD CONSTRAINT "plans_categories_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plans_categories" ADD CONSTRAINT "plans_categories_categorie_id_fkey" FOREIGN KEY ("categorie_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visites" ADD CONSTRAINT "visites_bien_id_fkey" FOREIGN KEY ("bien_id") REFERENCES "biens_immobiliers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visites" ADD CONSTRAINT "visites_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commandes" ADD CONSTRAINT "commandes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commandes" ADD CONSTRAINT "commandes_reference_article_fkey" FOREIGN KEY ("reference_article") REFERENCES "produits_ebenisterie"("reference") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paiements" ADD CONSTRAINT "paiements_commande_id_fkey" FOREIGN KEY ("commande_id") REFERENCES "commandes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "achats_plans" ADD CONSTRAINT "achats_plans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "achats_plans" ADD CONSTRAINT "achats_plans_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "devis" ADD CONSTRAINT "devis_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demandes_sur_mesure" ADD CONSTRAINT "demandes_sur_mesure_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demandes_sur_mesure" ADD CONSTRAINT "demandes_sur_mesure_produit_id_fkey" FOREIGN KEY ("produit_id") REFERENCES "produits_ebenisterie"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chantiers" ADD CONSTRAINT "chantiers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_chantier" ADD CONSTRAINT "journal_chantier_chantier_id_fkey" FOREIGN KEY ("chantier_id") REFERENCES "chantiers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "depenses_chantier" ADD CONSTRAINT "depenses_chantier_chantier_id_fkey" FOREIGN KEY ("chantier_id") REFERENCES "chantiers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "taches" ADD CONSTRAINT "taches_chantier_id_fkey" FOREIGN KEY ("chantier_id") REFERENCES "chantiers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipes_chantier" ADD CONSTRAINT "equipes_chantier_chantier_id_fkey" FOREIGN KEY ("chantier_id") REFERENCES "chantiers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rapports_journaliers" ADD CONSTRAINT "rapports_journaliers_chantier_id_fkey" FOREIGN KEY ("chantier_id") REFERENCES "chantiers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demandes_appro" ADD CONSTRAINT "demandes_appro_chantier_id_fkey" FOREIGN KEY ("chantier_id") REFERENCES "chantiers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incidents_hse" ADD CONSTRAINT "incidents_hse_chantier_id_fkey" FOREIGN KEY ("chantier_id") REFERENCES "chantiers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents_chantier" ADD CONSTRAINT "documents_chantier_chantier_id_fkey" FOREIGN KEY ("chantier_id") REFERENCES "chantiers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activites_lead" ADD CONSTRAINT "activites_lead_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attributions_chantier" ADD CONSTRAINT "attributions_chantier_chantier_id_fkey" FOREIGN KEY ("chantier_id") REFERENCES "chantiers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attributions_chantier" ADD CONSTRAINT "attributions_chantier_chef_projet_id_fkey" FOREIGN KEY ("chef_projet_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attributions_chantier" ADD CONSTRAINT "attributions_chantier_attribue_par_id_fkey" FOREIGN KEY ("attribue_par_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jetons_reclamation_devis" ADD CONSTRAINT "jetons_reclamation_devis_devis_id_fkey" FOREIGN KEY ("devis_id") REFERENCES "devis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jetons_reclamation_devis" ADD CONSTRAINT "jetons_reclamation_devis_utilise_par_id_fkey" FOREIGN KEY ("utilise_par_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

