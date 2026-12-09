# CAHIER DES CHARGES

## Conception d'une plateforme de valorisation des artisans et prestataires de services (plombiers, électriciens, couturiers) avec notation

| Élément | Valeur |
|---|---|
| Cadre | Projet de fin de cycle de licence |
| Marché cible | Afrique centrale — Cameroun (ville pilote : Douala) |
| Supports | Application web + application mobile |
| Version du document | 1.0 |
| Date | 07/12/2026 |
| Statut | Proposition à valider |

> Les éléments marqués **[À VALIDER]** sont des hypothèses de travail à confirmer par l'équipe et l'encadreur. Ils sont récapitulés en section 17.

---

## Sommaire

1. Présentation du projet
2. Étude de l'existant
3. Acteurs du système
4. Périmètre du projet
5. Besoins fonctionnels
6. Système de notation et de valorisation
7. Règles de gestion
8. Besoins non fonctionnels
9. Conception fonctionnelle
10. Modèle de données
11. Architecture et choix techniques
12. Interfaces et ergonomie
13. Sécurité et cadre juridique
14. Stratégie de tests et recette
15. Organisation, planning et livrables
16. Risques et évolutions
17. Points à valider
18. Glossaire

---

## 1. Présentation du projet

### 1.1 Contexte

En Afrique de l'Ouest, les métiers de l'artisanat et des services de proximité (plomberie, électricité, couture, etc.) relèvent très largement du secteur informel. Les artisans y sont nombreux et souvent compétents, mais peu visibles :

- ils trouvent leurs clients presque exclusivement par le bouche-à-oreille, l'enseigne de l'atelier ou les réseaux sociaux personnels ;
- ils ne disposent d'aucun moyen de prouver la qualité de leur travail à un client qui ne les connaît pas ;
- leur réputation ne dépasse pas leur quartier.

De leur côté, les clients (particuliers et petites entreprises) rencontrent des difficultés récurrentes :

- trouver rapidement un artisan disponible et proche, surtout en cas d'urgence (fuite d'eau, panne électrique) ;
- évaluer à l'avance son sérieux : compétence, ponctualité, respect des délais (problème typique en couture), honnêteté sur les prix ;
- aucun recours ni moyen d'alerter les autres clients après une mauvaise expérience.

La forte pénétration du smartphone et du Mobile Money dans la région rend possible une réponse numérique à ce problème.

### 1.2 Problématique

> Comment permettre aux clients de trouver facilement un artisan fiable, et aux artisans compétents d'être reconnus et valorisés pour la qualité de leur travail ?

### 1.3 Objectif général

Concevoir et réaliser une plateforme numérique (web et mobile) qui met en relation clients et artisans, et qui valorise les artisans au moyen d'un système de notation et d'avis fiable, fondé sur des prestations réellement effectuées.

### 1.4 Objectifs spécifiques

| N° | Objectif | Indicateur de réussite |
|---|---|---|
| O1 | Donner une vitrine numérique à chaque artisan | Un artisan crée un profil complet (métier, zone, photos de réalisations) sans assistance |
| O2 | Faciliter la recherche d'un artisan | Un client trouve un artisan par métier et localisation en moins de 3 écrans |
| O3 | Formaliser la mise en relation | Chaque demande de prestation suit un cycle de vie tracé, de la demande à la clôture |
| O4 | Fiabiliser la réputation | Seuls les clients ayant une prestation terminée peuvent noter ; un avis par prestation |
| O5 | Valoriser les meilleurs artisans | Classement, badges et mise en avant calculés à partir des notes |
| O6 | Garantir la confiance | Vérification d'identité des artisans, modération des avis, signalements |

### 1.5 Bénéfices attendus

- **Artisans** : visibilité, nouveaux clients, réputation portable et vérifiable, incitation à la qualité.
- **Clients** : gain de temps, choix éclairé, réduction du risque de mauvaise prestation.
- **Société** : structuration progressive d'un secteur informel, valorisation des métiers manuels.

---

## 2. Étude de l'existant

### 2.1 Pratiques actuelles

| Moyen actuel | Avantages | Limites |
|---|---|---|
| Bouche-à-oreille | Confiance, gratuit | Limité au cercle proche, lent, inutilisable en urgence ou pour un nouvel arrivant |
| Enseignes, ateliers de quartier | Proximité | Aucune information sur la qualité ou les prix |
| Groupes WhatsApp / Facebook | Large audience, gratuit | Informations non structurées, non vérifiées, pas d'historique, recherche impossible |
| Plateformes généralistes de petites annonces | Volume d'annonces | Non spécialisées, pas de notation liée à une prestation réelle, faux profils |
| Plateformes locales de services à domicile (selon pays) | Mise en relation structurée | Couverture souvent limitée aux capitales, catalogue restreint, notation peu mise en valeur |

> **[À VALIDER]** Une étude comparative de 2 à 3 plateformes réellement présentes dans le pays pilote devra être ajoutée au mémoire (fonctionnalités, forces, faiblesses), complétée si possible par une courte enquête de terrain (questionnaire auprès d'une vingtaine de clients et d'artisans).

### 2.2 Critique de l'existant

1. **Absence de preuve de qualité** : aucune évaluation fiable et publique.
2. **Avis non vérifiés** : quand ils existent, n'importe qui peut noter, ce qui ouvre la voie aux faux avis.
3. **Invisibilité des artisans** : pas de portfolio, pas d'identité numérique professionnelle.
4. **Aucune traçabilité** : pas d'historique des prestations, donc aucun recours.
5. **Inadaptation au contexte** : solutions gourmandes en données, non pensées pour des utilisateurs peu à l'aise avec l'écrit.

### 2.3 Solution proposée

Une plateforme spécialisée articulée autour de trois piliers :

1. **Vitrine** : profil professionnel de l'artisan avec portfolio.
2. **Mise en relation** : recherche géolocalisée et demande de prestation suivie.
3. **Réputation** : notation multicritère réservée aux prestations terminées, avec badges et classement.

---

## 3. Acteurs du système

| Acteur | Description | Rôle principal |
|---|---|---|
| **Visiteur** | Internaute non connecté | Consulter les artisans et leurs avis, s'inscrire |
| **Client** | Particulier ou entreprise inscrit | Rechercher, demander une prestation, noter |
| **Artisan / Prestataire** | Professionnel inscrit | Gérer son profil, répondre aux demandes, répondre aux avis |
| **Administrateur** | Gestionnaire de la plateforme | Valider les artisans, modérer, gérer les catégories, suivre les statistiques |
| **Systèmes externes** | Service SMS/e-mail, cartographie, notifications push | Services techniques |

Un même utilisateur ne possède qu'un seul compte ; le rôle (client ou artisan) est choisi à l'inscription.

---

## 4. Périmètre du projet

### 4.1 Inclus dans la version 1 (MVP, objet de la soutenance)

- Trois catégories de métiers au lancement : **plomberie, électricité, couture**. Le système de catégories est générique : l'administrateur peut en ajouter d'autres sans développement.
- Inscription, authentification, gestion de profil.
- Profil artisan avec portfolio et vérification par l'administrateur.
- Recherche et filtrage (métier, localisation, note).
- Demande de prestation et suivi de son cycle de vie.
- Notation, avis, réponse de l'artisan, badges, classement.
- Notifications (in-app, push, e-mail).
- Signalements et modération.
- Back-office d'administration avec tableau de bord.
- Application web responsive (clients, artisans, administrateur) et application mobile (clients, artisans).

### 4.2 Exclus de la version 1 (évolutions possibles)

- Paiement en ligne (Mobile Money, carte) et commission.
- Messagerie instantanée temps réel (remplacée en V1 par l'échange de messages attachés à une demande et l'appel téléphonique / WhatsApp).
- Abonnements premium et publicité.
- Multilingue (langues locales), assistance vocale.
- Gestion de litiges avec médiation et remboursement.

### 4.3 Contraintes

| Type | Contrainte |
|---|---|
| Délai | Calendrier académique (voir section 15) |
| Budget | Quasi nul : recours aux logiciels libres et aux offres gratuites d'hébergement |
| Équipe | Réduite (1 à 3 étudiants) **[À VALIDER]** |
| Contexte | Connexions lentes et coûteuses, smartphones Android d'entrée de gamme, niveau d'alphabétisation numérique variable |
| Langue | Français |

---

## 5. Besoins fonctionnels

Priorités (méthode MoSCoW) : **M** = indispensable, **S** = important, **C** = souhaitable.

### 5.1 Module Authentification et comptes

| ID | Exigence | Acteur | Prio |
|---|---|---|---|
| F-AUT-01 | S'inscrire comme client (nom, prénom, téléphone, e-mail facultatif, mot de passe) | Visiteur | M |
| F-AUT-02 | S'inscrire comme artisan (informations du client + métier, zone, pièce d'identité) | Visiteur | M |
| F-AUT-03 | Se connecter avec téléphone ou e-mail + mot de passe | Tous | M |
| F-AUT-04 | Vérifier le numéro de téléphone ou l'e-mail par code à usage unique (OTP) | Tous | S |
| F-AUT-05 | Réinitialiser un mot de passe oublié | Tous | M |
| F-AUT-06 | Modifier son profil et sa photo | Tous | M |
| F-AUT-07 | Se déconnecter ; supprimer son compte | Tous | M |

### 5.2 Module Profil artisan (vitrine)

| ID | Exigence | Acteur | Prio |
|---|---|---|---|
| F-PRO-01 | Renseigner : métier(s), spécialités, description, années d'expérience, zone d'intervention, adresse de l'atelier, horaires | Artisan | M |
| F-PRO-02 | Gérer un portfolio de photos de réalisations (ajout, légende, suppression) | Artisan | M |
| F-PRO-03 | Indiquer des tarifs indicatifs par type de service | Artisan | S |
| F-PRO-04 | Indiquer sa disponibilité (disponible / indisponible) | Artisan | S |
| F-PRO-05 | Téléverser des justificatifs (pièce d'identité, diplôme, attestation) | Artisan | M |
| F-PRO-06 | Afficher la page publique de l'artisan : informations, portfolio, note globale, détail par critère, avis, badges | Tous | M |
| F-PRO-07 | Partager un profil artisan par lien (WhatsApp, etc.) | Tous | C |

### 5.3 Module Recherche

| ID | Exigence | Acteur | Prio |
|---|---|---|---|
| F-REC-01 | Parcourir les artisans par catégorie de métier | Visiteur, Client | M |
| F-REC-02 | Rechercher par mot-clé (nom, spécialité) | Visiteur, Client | M |
| F-REC-03 | Filtrer par ville / quartier, note minimale, disponibilité, artisan vérifié | Visiteur, Client | M |
| F-REC-04 | Trier par pertinence, note, nombre d'avis, proximité | Visiteur, Client | M |
| F-REC-05 | Rechercher les artisans proches de sa position (géolocalisation) et les voir sur une carte | Visiteur, Client | S |
| F-REC-06 | Enregistrer des artisans en favoris | Client | C |

### 5.4 Module Demande de prestation

| ID | Exigence | Acteur | Prio |
|---|---|---|---|
| F-DEM-01 | Envoyer une demande à un artisan : description du besoin, photos, adresse, date souhaitée, caractère urgent | Client | M |
| F-DEM-02 | Accepter ou refuser une demande (motif de refus facultatif) | Artisan | M |
| F-DEM-03 | Proposer un devis (montant, délai) que le client accepte ou refuse | Artisan, Client | S |
| F-DEM-04 | Échanger des messages attachés à la demande | Client, Artisan | S |
| F-DEM-05 | Marquer la prestation « en cours » puis « terminée » | Artisan | M |
| F-DEM-06 | Confirmer la fin de la prestation | Client | M |
| F-DEM-07 | Annuler une demande tant qu'elle n'est pas terminée (avec motif) | Client, Artisan | M |
| F-DEM-08 | Consulter l'historique et le statut de ses demandes | Client, Artisan | M |
| F-DEM-09 | Contacter l'artisan par appel ou WhatsApp une fois la demande acceptée | Client | S |

### 5.5 Module Notation et avis (cœur du projet, détaillé en section 6)

| ID | Exigence | Acteur | Prio |
|---|---|---|---|
| F-NOT-01 | Noter une prestation terminée selon plusieurs critères (1 à 5 étoiles) | Client | M |
| F-NOT-02 | Rédiger un commentaire et joindre des photos du résultat | Client | M |
| F-NOT-03 | Répondre publiquement une fois à chaque avis | Artisan | S |
| F-NOT-04 | Calculer et afficher la note globale, la note par critère et la répartition des étoiles | Système | M |
| F-NOT-05 | Attribuer automatiquement des badges | Système | S |
| F-NOT-06 | Afficher le classement des meilleurs artisans par métier et par ville | Tous | S |
| F-NOT-07 | Signaler un avis abusif | Artisan, Client | M |
| F-NOT-08 | Modifier son avis dans un délai limité | Client | C |

### 5.6 Module Notifications

| ID | Exigence | Prio |
|---|---|---|
| F-NTF-01 | Notifier l'artisan d'une nouvelle demande, d'un nouvel avis, de la validation de son compte | M |
| F-NTF-02 | Notifier le client de l'acceptation, du refus, du devis, de la fin de prestation | M |
| F-NTF-03 | Relancer le client pour noter une prestation terminée | S |
| F-NTF-04 | Canaux : centre de notifications in-app (M), push mobile (S), e-mail (S), SMS (C) | — |

### 5.7 Module Administration (back-office web)

| ID | Exigence | Prio |
|---|---|---|
| F-ADM-01 | Valider ou rejeter les comptes artisans après examen des justificatifs | M |
| F-ADM-02 | Gérer les utilisateurs (consulter, suspendre, réactiver, supprimer) | M |
| F-ADM-03 | Gérer les catégories de métiers, les spécialités et les zones (villes, quartiers) | M |
| F-ADM-04 | Traiter les signalements ; masquer ou supprimer un avis | M |
| F-ADM-05 | Tableau de bord : nombre d'inscrits, d'artisans par métier, de demandes par statut, note moyenne, évolution dans le temps | S |
| F-ADM-06 | Journal des actions d'administration | C |

---

## 6. Système de notation et de valorisation

### 6.1 Principes

1. **Avis vérifié** : un avis est toujours rattaché à une prestation au statut « Terminée ». Il est impossible de noter un artisan sans être passé par la plateforme.
2. **Unicité** : un seul avis par prestation.
3. **Transparence** : les avis négatifs ne sont pas supprimables par l'artisan ; il dispose d'un droit de réponse.
4. **Modération a posteriori** : un avis est publié immédiatement et ne peut être retiré que par l'administrateur, à la suite d'un signalement fondé (injure, hors-sujet, fraude).

### 6.2 Critères de notation

Chaque critère est noté de 1 à 5 étoiles.

| Critère | Question posée au client |
|---|---|
| Qualité du travail | Le résultat est-il conforme à vos attentes ? |
| Ponctualité / respect des délais | L'artisan a-t-il respecté le rendez-vous et le délai annoncé ? |
| Rapport qualité-prix | Le prix était-il juste et conforme au devis ? |
| Comportement / professionnalisme | L'artisan a-t-il été courtois et sérieux ? |

**Note d'un avis** = moyenne arithmétique des quatre critères.

### 6.3 Calcul de la note globale d'un artisan

Une simple moyenne favorise injustement un artisan ayant un seul avis à 5 étoiles face à un artisan ayant 50 avis à 4,7. La plateforme distingue donc :

- **Note affichée** : moyenne arithmétique des notes de ses avis publiés, arrondie à une décimale, accompagnée du nombre d'avis.
- **Score de classement** (utilisé pour le tri et le classement) : moyenne bayésienne.

```
Score = (n × R + m × C) / (n + m)
```

- `n` : nombre d'avis de l'artisan
- `R` : note moyenne de l'artisan
- `C` : note moyenne de tous les artisans de la plateforme
- `m` : poids de confiance (valeur initiale proposée : 5) **[À VALIDER]**

Exemple avec C = 4,0 et m = 5 : un artisan avec 1 avis à 5,0 obtient un score de 4,17 ; un artisan avec 50 avis à 4,7 obtient 4,64 et est donc mieux classé.

### 6.4 Badges de valorisation

| Badge | Condition d'attribution |
|---|---|
| **Vérifié** | Identité et justificatifs validés par l'administrateur |
| **Nouveau** | Compte validé depuis moins de 30 jours |
| **Bien noté** | Note ≥ 4,5 avec au moins 10 avis |
| **Expert** | Au moins 50 prestations terminées et note ≥ 4,0 |
| **Ponctuel** | Moyenne du critère ponctualité ≥ 4,5 avec au moins 10 avis |
| **Réactif** | Délai médian de réponse aux demandes inférieur à 2 heures |

Les seuils sont paramétrables par l'administrateur. Les badges sont recalculés à chaque nouvel avis et retirés si la condition n'est plus remplie.

### 6.5 Lutte contre la fraude

- Un artisan ne peut pas être client de lui-même (même compte, même numéro de téléphone).
- Double confirmation de fin de prestation (artisan puis client) avant ouverture de la notation.
- Détection simple des comportements suspects, remontés à l'administrateur : nombreux avis 5 étoiles provenant de comptes récents, paires client-artisan répétitives.
- Tout signalement d'avis est tracé et traité par l'administrateur.

---

## 7. Règles de gestion

| ID | Règle |
|---|---|
| RG-01 | Le numéro de téléphone est unique et sert d'identifiant principal. |
| RG-02 | Un profil artisan n'apparaît dans les résultats de recherche qu'après validation par l'administrateur. |
| RG-03 | Un artisan exerce au moins un métier et peut en déclarer plusieurs. |
| RG-04 | Un artisan suspendu n'apparaît plus dans la recherche et ne reçoit plus de demandes ; ses avis sont conservés. |
| RG-05 | Seul un client connecté peut envoyer une demande de prestation. |
| RG-06 | Une demande restée sans réponse de l'artisan pendant 48 heures passe au statut « Expirée ». **[À VALIDER]** |
| RG-07 | Une demande ne peut être annulée que si elle n'est ni terminée ni déjà clôturée. |
| RG-08 | Si le client ne confirme pas la fin de la prestation dans les 7 jours suivant la déclaration de l'artisan, elle est confirmée automatiquement. **[À VALIDER]** |
| RG-09 | Un avis ne peut être déposé que sur une prestation « Terminée », par le client concerné, dans les 30 jours. |
| RG-10 | Un seul avis par prestation ; il est modifiable pendant 48 heures puis définitif. |
| RG-11 | L'artisan ne peut publier qu'une seule réponse par avis. |
| RG-12 | Un avis masqué par l'administrateur n'est plus pris en compte dans le calcul des notes. |
| RG-13 | La note et les badges sont recalculés à chaque ajout, modification ou masquage d'avis. |
| RG-14 | Les photos sont limitées à 5 par demande ou avis et à 20 pour le portfolio ; elles sont compressées à l'envoi. |
| RG-15 | La suppression d'un compte client anonymise ses avis (« Utilisateur supprimé ») sans les effacer. |

---

## 8. Besoins non fonctionnels

| ID | Catégorie | Exigence |
|---|---|---|
| NF-01 | Performance | Les pages principales s'affichent en moins de 3 secondes sur une connexion 3G ; les listes sont paginées. |
| NF-02 | Sobriété en données | Images compressées et redimensionnées côté client et serveur ; chargement différé des images. |
| NF-03 | Compatibilité | Web : dernières versions de Chrome, Firefox, Edge, Safari. Mobile : Android 8 et plus ; iOS si les moyens le permettent. |
| NF-04 | Ergonomie | Interface simple, pictogrammes pour les métiers, parcours principal réalisable en 3 à 4 écrans, textes courts. |
| NF-05 | Responsive | L'application web s'adapte du smartphone (360 px) à l'ordinateur. |
| NF-06 | Sécurité | Voir section 13. |
| NF-07 | Disponibilité | Service accessible 24 h/24 ; objectif de disponibilité de 99 % hors maintenance. |
| NF-08 | Maintenabilité | Code structuré en couches, versionné sous Git, API documentée, conventions de nommage communes. |
| NF-09 | Évolutivité | Ajout de métiers, de villes et de pays sans modification du code. |
| NF-10 | Tolérance réseau | L'application mobile affiche les dernières données consultées en cas de perte de connexion et signale clairement l'état hors ligne. |
| NF-11 | Fiabilité des données | Sauvegarde quotidienne de la base de données. |

---

## 9. Conception fonctionnelle

### 9.1 Cas d'utilisation par acteur

| Acteur | Cas d'utilisation |
|---|---|
| Visiteur | S'inscrire ; rechercher un artisan ; consulter un profil et ses avis ; consulter le classement |
| Client | S'authentifier ; gérer son profil ; envoyer une demande ; accepter ou refuser un devis ; suivre ses demandes ; annuler une demande ; confirmer la fin de prestation ; noter et commenter ; signaler ; gérer ses favoris |
| Artisan | S'authentifier ; gérer son profil et son portfolio ; soumettre ses justificatifs ; gérer sa disponibilité ; traiter les demandes ; proposer un devis ; déclarer la prestation terminée ; répondre à un avis ; signaler un avis ; consulter ses statistiques |
| Administrateur | S'authentifier ; valider les artisans ; gérer les utilisateurs ; gérer catégories et zones ; modérer avis et signalements ; consulter le tableau de bord |

### 9.2 Description détaillée : « Noter une prestation »

| Rubrique | Contenu |
|---|---|
| Acteur | Client |
| Précondition | Client authentifié ; prestation au statut « Terminée » ; aucun avis existant ; délai de 30 jours non dépassé |
| Scénario nominal | 1. Le client ouvre la prestation terminée (ou la notification de relance). 2. Le système affiche le formulaire de notation. 3. Le client attribue une note à chacun des 4 critères. 4. Il saisit un commentaire et ajoute éventuellement des photos. 5. Il valide. 6. Le système enregistre l'avis, recalcule la note et les badges de l'artisan, notifie l'artisan. 7. Le système affiche l'avis publié. |
| Scénarios alternatifs | 3a. Un critère n'est pas noté : le système demande de compléter. 5a. Perte de connexion : le brouillon est conservé et l'envoi proposé à nouveau. |
| Postcondition | L'avis est publié ; la prestation passe au statut « Notée » ; la note de l'artisan est à jour |

### 9.3 Description détaillée : « Envoyer une demande de prestation »

| Rubrique | Contenu |
|---|---|
| Acteur | Client |
| Précondition | Client authentifié ; artisan validé et non suspendu |
| Scénario nominal | 1. Le client consulte le profil de l'artisan et choisit « Demander une prestation ». 2. Il décrit son besoin, ajoute des photos, indique l'adresse et la date souhaitée. 3. Il valide. 4. Le système crée la demande au statut « En attente » et notifie l'artisan. 5. L'artisan accepte, éventuellement avec un devis. 6. Le client est notifié et obtient l'accès au contact direct de l'artisan. |
| Scénarios alternatifs | 5a. L'artisan refuse : le client est notifié et le système lui propose des artisans similaires. 5b. Aucune réponse sous 48 h : la demande expire. |
| Postcondition | La demande est enregistrée et suivie dans l'historique des deux parties |

### 9.4 Cycle de vie d'une demande de prestation

```
                    refus                      annulation
     ┌────────────────────────► REFUSÉE      (client ou artisan)
     │                                             │
EN ATTENTE ──acceptation──► ACCEPTÉE ──► EN COURS ─┼─► ANNULÉE
     │                                      │
     │ 48 h sans réponse                    │ artisan déclare la fin
     ▼                                      ▼
  EXPIRÉE                         TERMINÉE (à confirmer)
                                            │ confirmation client (ou auto. après 7 j)
                                            ▼
                                        TERMINÉE ──avis déposé──► NOTÉE
```

| Statut | Signification | Transitions possibles |
|---|---|---|
| En attente | Demande envoyée, sans réponse | Acceptée, Refusée, Expirée, Annulée |
| Acceptée | L'artisan a accepté (devis éventuel validé) | En cours, Annulée |
| En cours | Travail commencé | Terminée (à confirmer), Annulée |
| Terminée (à confirmer) | Fin déclarée par l'artisan | Terminée |
| Terminée | Fin confirmée par le client | Notée |
| Notée | Avis déposé | — (état final) |
| Refusée / Expirée / Annulée | Demande close sans prestation | — (états finaux) |

### 9.5 Diagrammes UML à produire pour le mémoire

- Diagramme de cas d'utilisation (global, puis par acteur).
- Diagramme de classes.
- Diagrammes de séquence : inscription d'un artisan et validation, demande de prestation, notation.
- Diagramme d'états-transitions de la demande (section 9.4).
- Diagramme de déploiement.

---

## 10. Modèle de données

### 10.1 Entités principales

| Entité | Attributs principaux |
|---|---|
| **Utilisateur** | id, nom, prénom, téléphone (unique), e-mail, mot de passe (haché), photo, rôle (CLIENT, ARTISAN, ADMIN), statut (ACTIF, SUSPENDU), téléphone vérifié, date de création |
| **ProfilArtisan** | id, utilisateur, description, années d'expérience, adresse, latitude, longitude, quartier, rayon d'intervention, horaires, disponible, statut de validation (EN_ATTENTE, VALIDÉ, REJETÉ), note moyenne, nombre d'avis, score de classement |
| **Catégorie** | id, nom, icône, active |
| **Spécialité** | id, catégorie, nom |
| **Zone** | id, pays, ville, quartier |
| **Justificatif** | id, profil artisan, type, fichier, statut, date |
| **Réalisation** (portfolio) | id, profil artisan, image, légende, date |
| **TarifIndicatif** | id, profil artisan, libellé, prix minimum, prix maximum |
| **Demande** | id, client, artisan, catégorie, description, adresse, date souhaitée, urgente, statut, montant du devis, délai du devis, motif d'annulation ou de refus, dates de création / acceptation / fin |
| **PhotoDemande** | id, demande, image |
| **Message** | id, demande, auteur, contenu, date |
| **Avis** | id, demande (unique), note qualité, note ponctualité, note prix, note comportement, note globale, commentaire, statut (PUBLIÉ, MASQUÉ), réponse de l'artisan, date de réponse, date de création |
| **PhotoAvis** | id, avis, image |
| **Badge** | id, code, libellé, description, seuils |
| **BadgeArtisan** | profil artisan, badge, date d'attribution |
| **Favori** | client, profil artisan, date |
| **Signalement** | id, auteur, type de cible (AVIS, UTILISATEUR), cible, motif, statut (OUVERT, TRAITÉ, REJETÉ), décision, date |
| **Notification** | id, destinataire, type, titre, contenu, lien, lue, date |

### 10.2 Associations

- Un Utilisateur de rôle ARTISAN possède exactement un ProfilArtisan (1–1).
- Un ProfilArtisan est lié à une ou plusieurs Catégories et Spécialités (n–n).
- Un ProfilArtisan possède 0..n Réalisations, Justificatifs, Tarifs indicatifs, Badges.
- Un Client émet 0..n Demandes ; un Artisan reçoit 0..n Demandes.
- Une Demande possède 0..n Messages et Photos, et 0..1 Avis.
- Un Avis possède 0..n Photos.
- Un Utilisateur reçoit 0..n Notifications et émet 0..n Signalements.

---

## 11. Architecture et choix techniques

### 11.1 Architecture générale

Architecture client-serveur à trois niveaux, avec une API REST unique consommée par les deux clients :

```
┌──────────────────┐     ┌──────────────────┐
│ Application web  │     │ Application      │
│ (clients,        │     │ mobile           │
│ artisans, admin) │     │ (clients,        │
│                  │     │ artisans)        │
└────────┬─────────┘     └────────┬─────────┘
         │      HTTPS / JSON      │
         └───────────┬────────────┘
                     ▼
          ┌─────────────────────┐      ┌──────────────────────┐
          │      API REST       │─────►│ Services externes :  │
          │ (logique métier,    │      │ e-mail / SMS, push,  │
          │ authentification)   │      │ stockage d'images,   │
          └──────────┬──────────┘      │ cartographie         │
                     ▼                 └──────────────────────┘
          ┌─────────────────────┐
          │   Base de données   │
          │     relationnelle   │
          └─────────────────────┘
```

### 11.2 Pile technique recommandée

Le choix directeur est **un seul langage (TypeScript) sur les trois composants**, afin de réduire la courbe d'apprentissage d'une petite équipe et de partager du code (types, validations) entre web, mobile et serveur.

| Composant | Technologie recommandée | Justification |
|---|---|---|
| API | Node.js + Express (ou NestJS) en TypeScript | Léger, très documenté, même langage que les clients |
| Base de données | PostgreSQL | Libre, robuste, adapté aux données relationnelles ; extension PostGIS possible pour la recherche géographique |
| Accès aux données | Prisma (ORM) | Schéma lisible, migrations, typage automatique |
| Application web | React (Vite) + bibliothèque de composants (Tailwind CSS) | Écosystème large, responsive |
| Application mobile | React Native avec Expo | Une seule base de code Android/iOS, réutilisation des compétences React |
| Authentification | JWT (jeton d'accès + jeton de rafraîchissement), mots de passe hachés avec bcrypt | Standard, sans état, adapté au mobile |
| Cartographie | OpenStreetMap (Leaflet sur le web, composant carte sur mobile) | Gratuit, sans clé payante |
| Stockage des images | Service de stockage d'objets ou d'images avec offre gratuite (ou disque du serveur en développement) | Compression et redimensionnement |
| Notifications push | Service de notifications d'Expo / Firebase Cloud Messaging | Gratuit |
| E-mail | Service SMTP transactionnel avec offre gratuite | Vérification de compte, relances |
| Documentation de l'API | OpenAPI (Swagger) | Contrat partagé entre web et mobile |
| Tests | Jest (unitaires, API), tests manuels de recette ; collection Postman pour l'API | Outils standards |
| Gestion de versions | Git + GitHub | Travail collaboratif |
| Modélisation | UML (StarUML, Draw.io ou PlantUML) ; maquettes sous Figma | Livrables du mémoire |
| Hébergement | Offres gratuites ou à bas coût pour l'API, la base et le site web | Budget étudiant |

**Alternative acceptable** si l'équipe maîtrise déjà PHP : Laravel + MySQL pour l'API, Flutter pour le mobile. Le cahier des charges fonctionnel reste identique. **[À VALIDER]**

**Remarque sur l'OTP par SMS** : l'envoi de SMS est payant. Pour la soutenance, la vérification se fera par e-mail ou par un code simulé en environnement de démonstration ; l'intégration d'une passerelle SMS locale est prévue comme évolution.

### 11.3 Principales ressources de l'API

| Ressource | Opérations |
|---|---|
| `/auth` | inscription, connexion, rafraîchissement, vérification OTP, mot de passe oublié |
| `/users/me` | consulter, modifier, supprimer son compte |
| `/categories`, `/zones` | lister (public) ; créer, modifier, désactiver (admin) |
| `/artisans` | rechercher et filtrer ; consulter un profil ; modifier son profil |
| `/artisans/{id}/portfolio` | lister, ajouter, supprimer une réalisation |
| `/artisans/{id}/reviews` | lister les avis d'un artisan |
| `/requests` | créer, lister ses demandes, consulter, changer de statut (accepter, refuser, démarrer, terminer, confirmer, annuler) |
| `/requests/{id}/messages` | lister, envoyer |
| `/requests/{id}/review` | déposer, modifier un avis |
| `/reviews/{id}/reply` | répondre à un avis |
| `/reports` | signaler ; lister et traiter (admin) |
| `/favorites` | lister, ajouter, retirer |
| `/notifications` | lister, marquer comme lue |
| `/rankings` | classement par catégorie et par ville |
| `/admin/...` | validation des artisans, gestion des utilisateurs, statistiques |

---

## 12. Interfaces et ergonomie

### 12.1 Liste des écrans

| Espace | Écrans |
|---|---|
| Public | Accueil (recherche, catégories, artisans les mieux notés) ; résultats (liste et carte) ; profil artisan ; classement ; inscription ; connexion |
| Client | Tableau de bord ; formulaire de demande ; mes demandes ; détail d'une demande (statut, messages, devis) ; formulaire de notation ; favoris ; notifications ; mon profil |
| Artisan | Tableau de bord (demandes reçues, note, statistiques) ; édition du profil ; portfolio ; justificatifs ; demandes reçues ; détail d'une demande ; mes avis et réponses ; notifications |
| Administrateur (web uniquement) | Tableau de bord statistique ; artisans à valider ; utilisateurs ; catégories et zones ; signalements et avis ; paramètres (seuils des badges) |

### 12.2 Principes d'ergonomie

- Conception « mobile d'abord ».
- Une icône et une couleur par métier ; étoiles pour la notation ; gros boutons d'action.
- Formulaires courts, découpés en étapes ; messages d'erreur clairs en français simple.
- Badges et note visibles dès la carte de résultat de recherche.
- Charte graphique sobre : une couleur principale (émeraude), une couleur d'accent (ambre), bon contraste. Nom retenu : **ProxiService** (logo : étoile sur fond émeraude)

---

## 13. Sécurité et cadre juridique

### 13.1 Exigences de sécurité

| ID | Exigence |
|---|---|
| S-01 | Toutes les communications passent par HTTPS. |
| S-02 | Les mots de passe sont hachés (bcrypt) ; jamais stockés ni journalisés en clair. |
| S-03 | Contrôle d'accès par rôle sur chaque route de l'API ; un utilisateur n'accède qu'à ses propres données. |
| S-04 | Validation et assainissement de toutes les entrées côté serveur (protection contre injections SQL et XSS). |
| S-05 | Limitation du nombre de tentatives de connexion et d'envois d'OTP. |
| S-06 | Contrôle du type et de la taille des fichiers téléversés. |
| S-07 | Les justificatifs d'identité ne sont accessibles qu'à l'artisan concerné et à l'administrateur. |
| S-08 | Le numéro de téléphone de l'artisan n'est révélé au client qu'après acceptation de la demande ; l'adresse précise du client n'est visible que par l'artisan sollicité. **[À VALIDER]** |
| S-09 | Secrets (clés, mots de passe de base de données) hors du dépôt Git, dans des variables d'environnement. |
| S-10 | Journalisation des actions sensibles (connexion administrateur, modération, suspension). |

### 13.2 Protection des données personnelles

La plateforme traite des données personnelles (identité, téléphone, localisation, pièce d'identité). Elle doit respecter la loi camerounaise n° 2024/017 du 23 décembre 2024 relative à la protection des données personnelles au Cameroun et les formalités auprès de l'ANTIC (Agence Nationale des Technologies de l'Information et de la Communication). Principes retenus :

- consentement explicite à l'inscription ; conditions générales d'utilisation et politique de confidentialité accessibles ;
- collecte limitée aux données nécessaires ;
- droit d'accès, de rectification et de suppression du compte ;
- conservation des justificatifs limitée à la durée nécessaire à la vérification.

### 13.3 Responsabilité

Les conditions d'utilisation précisent que la plateforme est un intermédiaire de mise en relation : elle n'est pas partie au contrat entre le client et l'artisan et ne garantit pas la prestation. Une charte des avis encadre le contenu autorisé.

---

## 14. Stratégie de tests et recette

| Niveau | Objet | Outil |
|---|---|---|
| Tests unitaires | Calcul des notes et du score bayésien, attribution des badges, transitions de statut d'une demande, règles de gestion | Jest |
| Tests d'API | Chaque route : cas nominal, erreurs, droits d'accès par rôle | Jest / Postman |
| Tests fonctionnels | Scénarios complets sur web et mobile | Manuels, selon cahier de recette |
| Tests utilisateurs | 5 à 10 personnes (clients et artisans réels) réalisent les parcours clés ; recueil des difficultés | Observation, questionnaire |
| Tests de compatibilité | Navigateurs cibles, smartphones Android d'entrée de gamme, connexion lente simulée | Outils de développement du navigateur |

### Scénarios de recette principaux

1. Un artisan s'inscrit, complète son profil, est validé par l'administrateur et apparaît dans la recherche.
2. Un visiteur recherche un plombier dans un quartier, filtre par note et consulte un profil.
3. Un client envoie une demande ; l'artisan l'accepte avec devis ; la prestation est menée jusqu'au statut « Terminée ».
4. Le client note la prestation ; la note, la répartition et les badges de l'artisan sont mis à jour ; l'artisan répond.
5. Un client sans prestation terminée ne peut pas noter (contrôle de RG-09).
6. Un second avis sur la même prestation est refusé (RG-10).
7. Un avis signalé est masqué par l'administrateur ; la note est recalculée (RG-12).
8. Un artisan suspendu disparaît de la recherche (RG-04).
9. Une demande sans réponse expire automatiquement (RG-06).

Critère d'acceptation global : toutes les exigences de priorité **M** sont implémentées et les scénarios de recette 1 à 9 sont réussis sur web et sur mobile.

---

## 15. Organisation, planning et livrables

### 15.1 Méthode

Démarche itérative inspirée de Scrum : itérations de 2 semaines, tableau de tâches (Trello ou GitHub Projects), point régulier avec l'encadreur, démonstration à la fin de chaque itération. La modélisation suit UML.

### 15.2 Planning prévisionnel (indicatif, à caler sur le calendrier académique)

| Phase | Contenu | Durée indicative | Livrable |
|---|---|---|---|
| 1. Cadrage et étude | Étude de l'existant, enquête de terrain, validation du présent cahier des charges | 2 semaines | Cahier des charges validé |
| 2. Conception | Diagrammes UML, modèle de données, maquettes, contrat d'API | 3 semaines | Dossier de conception, maquettes |
| 3. Itération 1 | Socle technique, authentification, catégories, profil artisan, back-office de validation | 2 semaines | API + web : comptes et profils |
| 4. Itération 2 | Recherche, filtres, géolocalisation, page publique de l'artisan | 2 semaines | Recherche fonctionnelle |
| 5. Itération 3 | Demandes de prestation, cycle de vie, messages, notifications | 2 semaines | Mise en relation complète |
| 6. Itération 4 | Notation, avis, réponses, badges, classement, signalements, modération | 2 semaines | Système de notation complet |
| 7. Itération 5 | Application mobile (reprise des parcours client et artisan), notifications push | 3 semaines | Application mobile |
| 8. Tests et déploiement | Recette, tests utilisateurs, corrections, mise en ligne | 2 semaines | Plateforme déployée, rapport de tests |
| 9. Rédaction et soutenance | Finalisation du mémoire, préparation de la démonstration | En parallèle + 2 semaines | Mémoire, présentation |

Total indicatif : environ 20 semaines. Si le délai est plus court, l'ordre de sacrifice est : exigences **C**, puis **S**, puis réduction de l'application mobile au seul parcours client.

### 15.3 Livrables

- Cahier des charges (présent document).
- Dossier de conception (UML, modèle de données, maquettes).
- Code source versionné (API, web, mobile) et documentation de l'API.
- Plateforme web déployée et application mobile installable (APK).
- Jeu de données de démonstration.
- Cahier de recette et rapport de tests.
- Guide d'utilisation et guide d'installation.
- Mémoire et support de soutenance.

### 15.4 Ressources nécessaires

| Poste | Détail | Coût |
|---|---|---|
| Matériel | Ordinateurs de développement, au moins un smartphone Android de test | Existant |
| Logiciels | Éditeur de code, Git, PostgreSQL, Figma, outil UML | Gratuits |
| Hébergement | API, base de données, site web | Offres gratuites, ou à chiffrer |
| Nom de domaine | Facultatif pour la soutenance | À chiffrer |
| Publication sur les boutiques d'applications | Facultatif (distribution par APK pour la soutenance) | À chiffrer |
| SMS | Facultatif (OTP par e-mail en V1) | À chiffrer |
| Connexion Internet | Développement et tests | À chiffrer |

---

## 16. Risques et évolutions

### 16.1 Analyse des risques

| Risque | Probabilité | Impact | Mesure de réduction |
|---|---|---|---|
| Périmètre trop ambitieux pour le délai (web + mobile) | Élevée | Élevé | Priorisation MoSCoW, API unique, mobile développé après stabilisation du web |
| Maîtrise insuffisante des technologies | Moyenne | Élevé | Langage unique, courte phase d'autoformation, prototype technique en début de projet |
| Faux avis et manipulation des notes | Moyenne | Élevé | Avis liés à une prestation terminée, score bayésien, signalements, modération |
| Contournement de la plateforme (client et artisan traitent directement, aucune note déposée) | Élevée | Moyen | Relances de notation, badges dépendant des prestations terminées, parcours de clôture très simple |
| Faible adoption par des artisans peu à l'aise avec le numérique | Moyenne | Élevé | Interface très simple, inscription assistée, tests avec de vrais artisans |
| Démarrage à froid (aucun artisan, aucun avis) | Élevée | Moyen | Jeu de données de démonstration ; ciblage d'une seule ville pilote ; badge « Nouveau » |
| Avis diffamatoires, conflits | Moyenne | Moyen | Charte des avis, droit de réponse, modération |
| Fuite de données personnelles ou de pièces d'identité | Faible | Élevé | Mesures de la section 13 |
| Connectivité médiocre des utilisateurs | Élevée | Moyen | Compression des images, pagination, cache hors ligne |
| Indisponibilité des offres d'hébergement gratuites | Moyenne | Moyen | Déploiement conteneurisé reproductible, solution de repli locale pour la soutenance |

### 16.2 Évolutions envisagées

1. Paiement par Mobile Money via un agrégateur de paiement local, avec séquestre libéré à la confirmation de fin de prestation.
2. Messagerie instantanée et partage de position en temps réel.
3. Modèle économique : commission, abonnement premium, mise en avant payante.
4. Extension à d'autres métiers (menuisiers, maçons, mécaniciens, coiffeurs, frigoristes).
5. Langues locales et interface vocale.
6. Vérification renforcée (partenariat avec les chambres de métiers, attestations de formation).
7. Recommandation personnalisée d'artisans et détection automatique des avis frauduleux.
8. Appels d'offres : le client publie un besoin, plusieurs artisans proposent un devis.
9. Passerelle SMS / USSD pour les artisans sans smartphone.

---

## 17. Points à valider

| N° | Point | Proposition par défaut |
|---|---|---|
| 1 | Pays et ville pilote | Cameroun, Douala |
| 2 | Nom, logo et charte graphique de la plateforme | ProxiService, palette émeraude/ambre |
| 3 | Taille de l'équipe et date de soutenance | Planning de 20 semaines à ajuster |
| 4 | Pile technique | TypeScript : Node.js, PostgreSQL, React, React Native |
| 5 | Plateformes existantes à comparer et enquête de terrain | 2 à 3 plateformes locales + questionnaire |
| 6 | Critères de notation | Qualité, ponctualité, prix, comportement |
| 7 | Paramètres : poids bayésien (5), expiration d'une demande (48 h), confirmation automatique (7 j), délai de notation (30 j), seuils des badges | Valeurs indiquées dans ce document |
| 8 | Moment où le numéro de l'artisan est révélé | Après acceptation de la demande |
| 9 | Devis intégré dès la V1 | Oui, sous forme simple (montant + délai) |
| 10 | Cible iOS | Non prioritaire (Android d'abord) |
| 11 | Autorité de protection des données et formalités applicables | ANTIC, loi n° 2024/017 (Cameroun) |

---

## 18. Glossaire

| Terme | Définition |
|---|---|
| Artisan / prestataire | Professionnel proposant un service manuel ou technique |
| Prestation | Service réalisé par un artisan pour un client |
| Demande | Sollicitation d'un artisan par un client, suivie de la création à la clôture |
| Avis vérifié | Évaluation rattachée à une prestation terminée sur la plateforme |
| Moyenne bayésienne | Moyenne pondérée qui rapproche la note d'un artisan ayant peu d'avis de la moyenne générale |
| Badge | Distinction attribuée automatiquement selon des critères objectifs |
| MVP | Produit minimum viable : première version limitée aux fonctions essentielles |
| MoSCoW | Méthode de priorisation (Must, Should, Could, Won't) |
| API REST | Interface de programmation exposant les fonctionnalités du serveur aux applications clientes |
| OTP | Code à usage unique servant à vérifier un numéro ou un e-mail |
| JWT | Jeton signé utilisé pour l'authentification |
| Back-office | Interface d'administration de la plateforme |
| Mobile Money | Service de paiement par téléphone mobile |
