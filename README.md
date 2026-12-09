# ProxiService — Plateforme de valorisation des artisans

Plateforme de mise en relation entre clients et artisans (plombiers, électriciens, couturiers) avec système de notation vérifié. Projet de fin de cycle de licence — voir `Cahier_des_charges.md` / `Cahier_des_charges.docx`.

- **Dépôt** : https://github.com/Walterebelle44/proxiservice
- **Marché pilote** : Cameroun — les données de démonstration couvrent Douala, Yaoundé et Bafoussam

## Pile technique

- **Backend** : Django 6 + Django REST Framework + JWT (SimpleJWT) + Pillow, SQLite en développement
- **Frontend** : React 19 + Vite + Tailwind CSS 4 + Leaflet (cartes OpenStreetMap) — application web responsive, mobile d'abord, installable

## Prérequis

- Python 3.13+
- Node.js 20+

## Lancement en développement

```bash
# 1. Backend (terminal 1)
cd backend
python -m venv .venv               # première fois uniquement
.venv/Scripts/activate             # ou : source .venv/bin/activate sous Linux/macOS
pip install -r requirements.txt
python manage.py migrate
python manage.py seed              # données de démonstration (facultatif)
python manage.py runserver 8000

# 2. Frontend (terminal 2)
cd frontend
npm install
npm run dev                        # http://localhost:5173 (proxy /api et /media vers :8000)
```

Pour regénérer les données de démonstration : `python manage.py flush --no-input` puis `python manage.py seed`.

## Comptes de démonstration (après `seed`)

| Rôle | Téléphone | Mot de passe |
|---|---|---|
| Administrateur | 90000000 | `Admin@2026` |
| Client | 97000001 | `Demo@2026` |
| Artisan (Dieudonné, plombier à Douala) | 96000001 | `Demo@2026` |
| Artisan en attente de validation | 96000099 | `Demo@2026` |

## Commandes utiles

```bash
python manage.py test                 # tests backend (24 cas : cycle de vie, notation, badges, règles de gestion)
python manage.py process_requests     # expiration des demandes 48 h, confirmation auto 7 j, recalcul des scores
npm run build                         # build de production du frontend
npx oxlint                            # lint du frontend
```

## Variables d'environnement

| Variable | Défaut | Rôle |
|---|---|---|
| `DJANGO_SECRET_KEY` | clé de dev | Clé secrète Django (à définir en production) |
| `DJANGO_DEBUG` | `1` | `0` en production |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1` | Hôtes autorisés, séparés par des virgules |
| `VITE_BACKEND_URL` | `http://127.0.0.1:8000` | Cible du proxy `/api` et `/media` du serveur Vite |

En développement, la réinitialisation du mot de passe affiche le lien directement dans l'interface (`dev_link`, uniquement en `DEBUG`).

## Fonctionnalités

- Authentification par téléphone + mot de passe (JWT), réinitialisation du mot de passe par e-mail, rôles client / artisan / administrateur
- Recherche et filtres : métier, ville, note minimale, disponibilité, tri par pertinence
- Profil artisan : portfolio, tarifs indicatifs, justificatifs, carte de la zone d'intervention (OpenStreetMap), disponibilité — visible après validation
- Demandes de prestation : cycle de vie complet, devis, messagerie, expiration 48 h, confirmation auto 7 j
- Notation vérifiée : 4 critères, un seul avis par prestation, modifiable 48 h, score bayésien, badges automatiques
- Signalements et modération, notifications in-app, favoris, pages légales (CGU, confidentialité)
- Back-office administrateur : validation, suspension, catalogue (métiers/zones), statistiques

## Hors périmètre de la V1 (évolutions prévues)

Vérification par SMS (OTP), application mobile native React Native, paiement Mobile Money, notifications push — voir cahier des charges, section « Évolutions ».

## Structure du projet

```
PG_LIC/
├── backend/          API REST Django (accounts, marketplace, config)
│   └── marketplace/management/commands/seed.py   # données de démo Cameroun
├── frontend/         Application React (pages publiques, client, artisan, admin)
├── Cahier_des_charges.md / .docx                 # spécification du projet
└── README.md
```
