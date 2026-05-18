# Pâtisserie Artisanale & AI Cake Designer 🍰✨

Une application web moderne et luxueuse pour une pâtisserie artisanale, intégrant une expérience de personnalisation de gâteaux assistée par intelligence artificielle.

## 🌟 Fonctionnalités Clés

### 👨‍🍳 Espace Client
- **Boutique en Ligne** : Parcourez nos créations artisanales avec filtres par catégorie.
- **AI Cake Designer** : Personnalisez votre gâteau grâce à l'IA (Génération d'images et suggestions).
- **Système de Devis** : Pour les créations complexes, demandez un devis personnalisé au chef.
- **Gestion de Panier** : Panier persistant par utilisateur avec support de codes promo.
- **Suivi de Commandes** : Suivez l'état de vos commandes en temps réel (en préparation, prêt, livré).
- **Favoris & Avis** : Enregistrez vos produits préférés et laissez des avis sur vos dégustations.

### 👩‍🍳 Dashboard Chef (Admin)
- **Gestion des Commandes** : Interface Kanban pour suivre la préparation des commandes.
- **Validation de Devis** : Examinez les demandes clients, fixez un prix et validez les devis.
- **Gestion des Stocks** : Suivi en temps réel des stocks avec alertes de niveau bas.
- **Gestion des Achats** : Suivi des ingrédients, fournisseurs et dépenses.
- **Marketing** : Gestion des codes promotionnels et mise en avant de produits.
- **Statistiques** : Vue d'ensemble des ventes, des commandes en attente et des performances.

## 🛠️ Technologies Utilisées

- **Frontend** : React 18, TypeScript, Vite
- **Style** : CSS3 moderne (Variables, Flexbox, Grid, Animations)
- **Backend & Database** : Supabase (PostgreSQL, Auth, Storage, RLS)
- **IA** : Google Gemini (Génération de contenu et suggestions)
- **Paiement** : Intégration Stripe (simulation)
- **Notifications** : Système de Toast personnalisé

## 🚀 Installation et Configuration

1. **Cloner le projet**
   ```bash
   git clone [url-du-repo]
   cd app
   ```

2. **Installer les dépendances**
   ```bash
   npm install
   ```

3. **Variables d'environnement**
   Créez un fichier `.env` à la racine et configurez les clés suivantes :
   ```env
   VITE_SUPABASE_URL=votre_url_supabase
   VITE_SUPABASE_ANON_KEY=votre_cle_anon_supabase
   VITE_GEMINI_API_KEY=votre_cle_api_gemini
   ```

4. **Base de données**
   Exécutez le script situé dans `database/schema.sql` dans l'éditeur SQL de votre dashboard Supabase pour configurer les tables, les fonctions et les politiques de sécurité (RLS).

5. **Lancer l'application**
   ```bash
   npm run dev
   ```

## 📂 Structure du Projet

- `src/components` : Composants réutilisables classés par domaine (admin, chef, product, ui).
- `src/contexts` : Contextes React pour l'authentification et le panier.
- `src/lib` : Configuration des services externes (Supabase, AI, Stripe).
- `src/pages` : Pages principales de l'application.
- `src/types` : Définitions des types TypeScript.
- `database/` : Scripts SQL pour la base de données.

## 📝 Note sur les Rôles
Pour devenir **Chef**, lors de l'inscription, utilisez le code secret configuré dans la table `app_settings` (par défaut: `patisserie chef admin`).

---
© 2024 Pâtisserie Artisanale - Créé avec passion.
