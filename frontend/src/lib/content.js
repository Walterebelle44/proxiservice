import { BadgeCheck, Clock, ShieldCheck, Trophy } from 'lucide-react'

export const TRUST_FEATURES = [
  {
    icon: BadgeCheck,
    title: 'Des artisans vérifiés',
    text: "Chaque artisan fournit une pièce d'identité et ses justificatifs. Son profil n'est visible des clients qu'après contrôle par notre équipe.",
  },
  {
    icon: ShieldCheck,
    title: 'Des avis impossibles à truquer',
    text: "On ne peut noter qu'une prestation réellement commandée et terminée sur la plateforme. Pas de faux avis, pas d'amis qui s'attribuent des étoiles.",
  },
  {
    icon: Trophy,
    title: 'Les meilleurs sont récompensés',
    text: "Les badges (ponctuel, réactif, expert...) et le classement valorisent les artisans sérieux et guident votre choix en un coup d'œil.",
  },
  {
    icon: Clock,
    title: 'Une réponse sous 48 h',
    text: "Sans réponse de l'artisan sous 48 heures, votre demande expire proprement et vous pouvez en choisir un autre. Fini l'attente sans nouvelles.",
  },
]

export const FAQ = [
  {
    question: 'Combien coûte ProxiService ?',
    answer:
      "L'inscription et la recherche sont entièrement gratuites, pour les clients comme pour les artisans. Vous payez l'artisan directement, au prix convenu entre vous, en espèces ou par Mobile Money. La plateforme ne prend aucune commission.",
  },
  {
    question: "Comment le numéro de l'artisan est-il communiqué ?",
    answer:
      "Pour éviter les démarchages, le numéro de l'artisan n'est pas affiché publiquement. Il vous est communiqué dès qu'il accepte votre demande : vous pouvez alors l'appeler ou le contacter sur WhatsApp, ou utiliser la messagerie intégrée.",
  },
  {
    question: 'Comment les notes sont-elles calculées ?',
    answer:
      'Après chaque prestation terminée, le client note quatre critères : qualité du travail, ponctualité, rapport qualité-prix et professionnalisme. Un artisan expérimenté bien noté sur de nombreuses prestations est mieux classé qu\'un artisan avec un seul avis parfait.',
  },
  {
    question: 'Et si la prestation se passe mal ?',
    answer:
      "Votre avis honnête est le meilleur recours : il est public et l'artisan ne peut pas le supprimer, il peut seulement y répondre. Vous pouvez aussi signaler un avis ou un utilisateur à notre équipe de modération.",
  },
  {
    question: "La plateforme garantit-elle le travail de l'artisan ?",
    answer:
      "ProxiService est un service de mise en relation : le contrat se fait entre vous et l'artisan. Notre rôle est de vous donner les informations (vérification, avis, historique) pour choisir sereinement.",
  },
]

export const CGU = [
  ['Objet', "ProxiService est une plateforme de mise en relation entre des clients et des artisans (plombiers, électriciens, couturiers et autres métiers). La plateforme n'est pas partie au contrat de prestation conclu entre le client et l'artisan : elle ne réalise aucune prestation elle-même."],
  ['Comptes', "Un numéro de téléphone identifie chaque compte. L'inscription est gratuite. Les informations fournies doivent être exactes ; tout compte usurpant une identité ou fournissant de faux justificatifs sera suspendu."],
  ['Artisans', "Le profil d'un artisan n'est visible des clients qu'après validation par l'administrateur, sur présentation d'une pièce d'identité. L'artisan s'engage à honorer les demandes acceptées et à répondre dans un délai raisonnable."],
  ['Demandes et prestations', "Sans réponse de l'artisan sous 48 heures, une demande expire. La fin d'une prestation est confirmée par le client, ou automatiquement au bout de 7 jours. Le prix et le délai convenus engagent le client et l'artisan, pas la plateforme."],
  ['Avis', "Un avis ne peut être déposé que par le client d'une prestation terminée, dans les 30 jours. Il est public, modifiable pendant 48 heures, et l'artisan peut y répondre une fois. Les contenus injurieux, discriminatoires ou mensongers peuvent être masqués par la modération, sans que l'artisan puisse faire retirer un avis simplement défavorable."],
  ['Responsabilité', "La plateforme ne garantit ni la qualité, ni le délai, ni le prix des prestations. Elle met à disposition les informations disponibles (vérification, avis, historique) pour aider le client à choisir. En cas de litige, les parties restent seules responsables."],
  ['Sanctions', "Tout abus (faux avis, usurpation, contournement répété, comportement frauduleux) peut entraîner la suspension ou la suppression du compte."],
]

export const PRIVACY = [
  ['Données collectées', "Nous collectons uniquement ce qui est nécessaire au service : nom, prénom, téléphone, e-mail facultatif, photo, et pour les artisans la zone d'intervention et les justificatifs d'identité."],
  ['Utilisation', "Vos données servent à gérer votre compte, la mise en relation et la modération. Le numéro de l'artisan n'est révélé au client qu'après acceptation d'une demande ; les justificatifs ne sont visibles que par l'administrateur. Vos données ne sont ni vendues ni transmises à des tiers à des fins commerciales."],
  ['Avis et suppression', "Un compte supprimé est anonymisé : les avis publiés restent visibles sous le nom « Utilisateur supprimé » afin de préserver la fiabilité des notes. Vous pouvez exercer vos droits d'accès, de rectification et de suppression depuis la page « Mon compte »."],
  ['Sécurité', "Les mots de passe sont stockés hachés, les échanges passent par une connexion sécurisée et les fichiers sont contrôlés avant envoi."],
]
