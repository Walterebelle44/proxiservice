# ProxiService — Plateforme de valorisation des artisans

Plateforme de mise en relation entre clients et artisans (plombiers, électriciens, couturiers…) avec système de notation vérifié : un avis n'est possible qu'après une prestation réellement terminée. Projet de fin de cycle de licence — spécification complète dans `Cahier_des_charges.md` / `Cahier_des_charges.docx`.

- **Dépôt** : https://github.com/Walterebelle44/proxiservice
- **Marché pilote** : Cameroun — données de démonstration couvrant Douala, Yaoundé et Bafoussam. L'inscription reste ouverte au monde entier : l'artisan choisit son **pays, sa ville et son quartier** (les zones inconnues sont créées automatiquement)

## Pile technique

- **Backend** : Django 6 + Django REST Framework + JWT (SimpleJWT) + Pillow — SQLite en développement, PostgreSQL visé en production
- **Frontend** : React 19 + Vite + Tailwind CSS 4 + Leaflet (cartes OpenStreetMap) — application web responsive « mobile d'abord », installable (PWA légère)

## Prérequis

- Python 3.13+
- Node.js 20+

## Lancement en développement

```bash
# 1. Backend (terminal 1) — API sur http://localhost:8000
cd backend
python -m venv .venv               # première fois uniquement
.venv/Scripts/activate             # Windows — ou : source .venv/bin/activate sous Linux/macOS
pip install -r requirements.txt
python manage.py migrate
python manage.py seed              # données de démonstration (facultatif mais recommandé)
python manage.py runserver 8000

# 2. Frontend (terminal 2) — application sur http://localhost:5173
cd frontend
npm install
npm run dev                        # proxy /api et /media vers :8000 (voir vite.config.js)
```

Pour repartir d'une base propre : `python manage.py flush --no-input` puis `python manage.py seed`.

## Comptes de démonstration (après `seed`)

| Rôle | Téléphone | Mot de passe | Accès |
|---|---|---|---|
| Administrateur | 90000000 | `Admin@2026` | `/admin` — validations, utilisateurs, catalogue, signalements, stats |
| Client | 97000001 | `Demo@2026` | `/demandes`, `/favoris`, demandes et avis |
| Artisan validé (Dieudonné, plombier à Douala) | 96000001 | `Demo@2026` | `/artisan` — tableau de bord, demandes reçues, profil |
| Artisan en attente | 96000099 | `Demo@2026` | page « validation en cours » — validable depuis le back-office |

Le seed crée aussi ~12 artisans validés avec photos, portfolios, tarifs, ~200 prestations et ~200 avis répartis sur les trois villes.

## Fonctionnement

### Cycle de vie d'une demande

```
PENDING ──(artisan accepte + devis)──▶ ACCEPTED ──(artisan démarre)──▶ IN_PROGRESS
   │                                      │                              │
   ├──(artisan refuse)──▶ REFUSED         └──(annulation)──▶ CANCELLED   └──(artisan termine)──▶ FINISHED
   ├──(sans réponse 48 h)──▶ EXPIRED                                                            │
   └──(client annule)──▶ CANCELLED                     (client confirme ou 7 j auto) ◀──────────┘
                                                                 │
                                                             DONE ──(avis client)──▶ REVIEWED
```

- Le **téléphone de l'artisan n'est débloqué qu'après acceptation** (avec le prix et le délai annoncés).
- `python manage.py process_requests` applique les délais : expiration à 48 h, confirmation automatique à 7 jours (à lancer en cron en production).
- Un seul **avis par prestation** (fenêtre de 30 jours après confirmation), sur 4 critères (qualité, ponctualité, prix, comportement), modifiable 48 h ; l'artisan peut répondre une fois.
- Le classement utilise une **moyenne bayésienne** : un artisan avec 1 avis à 5★ ne passe pas devant un artisan avec 50 avis à 4,7★.

### Règles de gestion clés

- Inscription artisan : métier(s) + zone (pays → ville → quartier, saisie libre possible partout dans le monde) + justificatif → statut `PENDING` jusqu'à validation par l'admin (invisible publiquement entre-temps).
- Consentement CGU obligatoire à l'inscription (vérifié côté serveur).
- Avis : photos facultatives (5 max, compressées côté client), déposables dans les 30 jours suivant la confirmation.
- Badges automatiques (recalculés via `process_requests`) : top rated, expert, ponctuel, nouveau, etc.

## Commandes utiles

```bash
# backend/
python manage.py test                 # tests backend (25 cas : cycle de vie, notation, badges, règles de gestion)
python manage.py process_requests     # expiration 48 h, confirmation auto 7 j, recalcul des scores
python manage.py createsuperuser      # créer un admin manuellement
python manage.py shell                # inspection de la base

# frontend/ — à lancer depuis le dossier frontend/
npm run build                         # build de production (dist/)
npx oxlint                            # lint (⚠️ à lancer dans frontend/, pas à la racine)
```

## Variables d'environnement

| Variable | Défaut | Rôle |
|---|---|---|
| `DJANGO_SECRET_KEY` | clé de dev | Clé secrète Django — **à définir en production** |
| `DJANGO_DEBUG` | `1` | `0` en production |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1` | Hôtes autorisés, séparés par des virgules |
| `DJANGO_DATABASE_URL` | _(SQLite local)_ | `postgres://user:pass@hote:5432/base` pour PostgreSQL |
| `DJANGO_SITE_URL` | `http://localhost:5173` | URL publique utilisée dans les liens des e-mails |
| `DJANGO_EMAIL_BACKEND` | console (dev) / smtp (prod) | Backend d'envoi des e-mails |
| `DJANGO_EMAIL_HOST` / `PORT` / `HOST_USER` / `HOST_PASSWORD` / `USE_TLS` | localhost:25, TLS activé | Paramètres SMTP en production |
| `DJANGO_DEFAULT_FROM_EMAIL` | `ProxiService <noreply@…>` | Expéditeur des e-mails |
| `DJANGO_SECURE_SSL_REDIRECT` | `1` (hors DEBUG) | Forcer HTTPS en production |
| `VITE_BACKEND_URL` | `http://127.0.0.1:8000` | Cible du proxy `/api` et `/media` du serveur Vite |

En développement (`DEBUG`), la réinitialisation du mot de passe affiche le lien directement dans l'interface (`dev_link`) et l'e-mail part sur la console ; en production il est envoyé par e-mail via SMTP.

## Aperçu de l'API (`/api/`)

| Groupe | Endpoints principaux |
|---|---|
| Auth | `register`, `login`, `refresh`, `password`, `forgot-password`, `reset-password` |
| Compte | `me` (GET/PATCH/DELETE) |
| Catalogue | `categories`, `zones` (lecture publique, écriture admin) |
| Artisans | `artisans/` (recherche), `artisans/<id>` (détail + avis), `artisans/me` (profil, portfolio, tarifs, justificatifs) |
| Demandes | `requests/` + actions `accept / refuse / start / finish / confirm / cancel`, `messages`, `review`, `requests/<id>/quote.pdf` (devis PDF) |
| Social | `favorites/<id>` (toggle), `reviews/<id>/reply`, `reports` |
| Notifications | `notifications` (liste + tout marquer lu) |
| Admin | `admin/stats`, `admin/artisans/<id>/<validate|reject>`, `admin/users/<id>/<suspend|reactivate>`, `admin/reports` |

Format : JSON, authentification `Authorization: Bearer <access>` (refresh via `auth/refresh/`). Uploads en `multipart/form-data`.

## Fonctionnalités (V1)

- Authentification par téléphone + mot de passe (JWT), réinitialisation par e-mail, rôles client / artisan / administrateur
- Recherche et filtres : métier, pays, ville, note minimale, disponibilité, tri par pertinence ou **par distance** (géolocalisation « Près de moi »)
- Profil artisan : portfolio, tarifs indicatifs, justificatifs, carte de la zone d'intervention (OpenStreetMap, position via GPS ou recherche d'adresse), disponibilité — visible après validation admin
- Demandes de prestation : cycle de vie complet, devis (montant + délai, **téléchargeable en PDF**), messagerie, contact débloqué à l'acceptation, expirations automatiques
- **Comparateur d'artisans** : jusqu'à 3 profils côte à côte (notes, tarifs, expérience, distance, badges) — meilleures valeurs surlignées
- Notation vérifiée : 4 critères, un seul avis par prestation, modifiable 48 h, score bayésien, badges automatiques, réponse de l'artisan
- Notifications in-app **et par e-mail** (nouvelle demande, acceptation/refus, fin de prestation, avis, validation du profil — si le compte a une adresse e-mail)
- Signalements et modération, favoris, pages légales (CGU, confidentialité)
- SEO : balises Open Graph et JSON-LD `LocalBusiness` sur les profils, bouton partager, titres par page
- Mode sombre (bascule dans l'en-tête, mémorisée), toasts de confirmation, boîtes de dialogue stylisées
- **Interface bilingue FR / EN** : bascule dans l'en-tête, détection de la langue du navigateur, préférence mémorisée (i18next + `react-i18next`, locales `src/locales/`)
  - **API traduite** : `Accept-Language` envoyé par le front, gettext côté Django (`backend/locale/en/`), erreurs et libellés de statut localisés
  - **Notifications** stockées par clé + paramètres et rendues dans la langue du compte (`user.language`, synchronisé à la bascule) — e-mails idem
  - **Pays affichés dans la langue active** (`Intl.DisplayNames`) tout en restant stockés sous leur nom français canonique ; devis PDF traduit
- Jauge de complétion du profil artisan pour guider vers la validation
- Back-office : validation des artisans, suspension des comptes, catalogue (métiers/zones), statistiques

## Hors périmètre de la V1 (évolutions prévues)

Vérification par SMS (OTP), application mobile native React Native, paiement Mobile Money, notifications push — voir cahier des charges, section « Évolutions ».

## Structure du projet

```
PG_LIC/
├── backend/
│   ├── config/                 # settings, urls racine
│   ├── accounts/               # utilisateur personnalisé (téléphone)
│   └── marketplace/            # domaine : artisans, demandes, avis, signalements
│       ├── management/commands/seed.py              # données de démo (Cameroun)
│       ├── management/commands/process_requests.py  # délais et recalculs
│       └── services.py         # transitions de statut + scoring
├── frontend/
│   └── src/
│       ├── components/         # ui.jsx (kit), Layout, ArtisanCard, MiniMap, ReviewItem
│       ├── pages/              # publiques + client + artisan + admin/
│       └── lib/                # api (JWT/refresh), auth, constants, contenu légal
├── Cahier_des_charges.md / .docx
└── README.md
```

## Dépannage

| Problème | Solution |
|---|---|
| `401`/`403` sur l'API | Session expirée → reconnectez-vous (le refresh JWT se fait automatiquement ; sinon supprimez `proxiservice.tokens` du localStorage) |
| Les artisans de démo ont disparu | `python manage.py flush --no-input && python manage.py seed` |
| `npx oxlint` : « No files found » | Lancez-le depuis `frontend/`, pas depuis la racine |
| Photos/upload refusés | 5 Mo max par fichier, formats image uniquement |
| Lien de réinitialisation absent | Normal hors `DEBUG` — l'e-mail part par SMTP ; en dev il s'affiche en `dev_link` |
