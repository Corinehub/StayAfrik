
# 🌍 StayAfrik – Plateforme de recherche et de réservation de logements

**StayAfrik : faciliter l'accès au logement en Afrique. 🇨🇲**

## 📌 Présentation du projet

StayAfrik est une plateforme web de recherche et de réservation de logements chez l'habitant, développée dans le but de moderniser et de structurer le marché local de l'hébergement à Douala, au Cameroun.

Elle met en relation les voyageurs, les touristes, les professionnels et la diaspora camerounaise avec des propriétaires proposant des logements.

La plateforme vise à simplifier la recherche d'hébergement, à améliorer la confiance entre les utilisateurs et à faciliter les réservations à distance.

## 🎯 Objectifs du projet

- Digitaliser le marché local de l'hébergement.
- Faciliter l'accès aux offres de logements.
- Simplifier les recherches et les réservations.
- Renforcer la confiance et la sécurité des utilisateurs.
- Mettre en relation les voyageurs et les propriétaires.
- Proposer des solutions de paiement adaptées au contexte local.

## ✨ Fonctionnalités principales

### 👤 Espace voyageurs
- Recherche de logements selon la localisation, le prix et le type de bien.
- Consultation des annonces et des détails des logements.
- Consultation des disponibilités.
- Réservation de logements.
- Paiement en ligne.
- Consultation des avis et évaluations.
- Communication avec les propriétaires.

### 🏠 Espace propriétaires
- Création et gestion des annonces.
- Ajout de photos des logements.
- Gestion des disponibilités.
- Suivi des réservations.
- Communication avec les voyageurs.

### ⚙️ Administration
- Gestion des utilisateurs.
- Gestion des annonces.
- Suivi des réservations.
- Consultation des indicateurs de performance.
- Suivi de l'activité de la plateforme.

## 🛠️ Technologies utilisées

### Front-end
- Next.js 14
- React 18
- TypeScript
- Tailwind CSS
- shadcn/ui

### Back-end
- Python
- Django 5
- Django REST Framework
- Django Channels
- Celery
- Redis

### Base de données
- PostgreSQL
- Supabase

### Authentification et sécurité
- JWT
- SimpleJWT

### Paiement et services externes
- Stripe
- MTN Mobile Money
- Orange Money
- Cloudinary

### Tests et déploiement
- pytest-django
- GitHub Actions
- Vercel
- Railway / Render

> Remarque : cette liste correspond à l'architecture technique décrite dans le mémoire. Les technologies effectivement intégrées dans le code source sont à confirmer.

## 🏗️ Architecture du projet

StayAfrik repose sur une architecture client-serveur séparant l'interface utilisateur de la logique métier.

- Front-end : Next.js et React.
- Back-end : Django REST Framework.
- Base de données : PostgreSQL.
- Authentification : JWT.
- Stockage des médias : Cloudinary.
- Paiements : Stripe et solutions Mobile Money.

## 📸 Captures d'écran de l'application

Cette section présente les principales interfaces de la plateforme.

### Page d'accueil
![Page d'accueil](screenshots/homepage.png)

### Résultats de recherche
![Résultats de recherche](screenshots/search-results.png)

### Détails d'un logement
![Détails du logement](screenshots/accommodation-details.png)

### Réservation
![Interface de réservation](screenshots/booking.png)

### Tableau de bord
![Tableau de bord](screenshots/admin-dashboard.png)

## 🔐 Sécurité

Le projet prend en compte plusieurs aspects liés à la sécurité :

- Authentification basée sur JWT.
- Gestion des rôles et des autorisations.
- Protection des informations sensibles.
- Sécurisation des paiements.
- Communication sécurisée via HTTPS.

## 🚀 Perspectives d'évolution

- Extension de la plateforme à d'autres villes du Cameroun, notamment Yaoundé et Kribi.
- Amélioration du support multilingue (français et anglais).
- Développement d'une application mobile.
- Enrichissement des fonctionnalités de gestion des propriétaires.
- Amélioration des performances et de la capacité de montée en charge.

## 👩‍💻 Auteur

**Ruth Corine BAKAM**

Étudiante en ingénierie informatique – Génie logiciel.

Compétences : développement web, conception d'applications, gestion de bases de données et développement logiciel.

GitHub : [Corinehub](https://github.com/Corinehub)

---

*StayAfrik – Connecter les voyageurs à des solutions d'hébergement locales et accessibles en Afrique.*
