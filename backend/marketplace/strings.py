"""Textes de notifications, rendus dans la langue du destinataire à l'envoi (e-mail)
ou du lecteur à l'affichage. Les notifications ne stockent que kind + params."""

from django.utils import translation
from django.utils.translation import gettext_lazy as _

# kind -> (titre, corps) ; {param} interpolé depuis Notification.params
NOTIFS = {
    "artisan_pending": (_("Nouvel artisan à valider"), _("{name} attend la validation de son profil.")),
    "request_new": (_("Nouvelle demande"), _("{name} : {text}")),
    "request_new_urgent": (_("Nouvelle demande urgente"), _("{name} : {text}")),
    "request_accepted": (_("Demande acceptée"), _("{name} a accepté votre demande.")),
    "request_refused": (_("Demande refusée"), _("{name} n'est pas disponible pour cette demande.")),
    "request_started": (_("Prestation démarrée"), _("{name} a commencé le travail.")),
    "request_finished": (_("Prestation terminée ?"), _("{name} a déclaré la prestation terminée. Confirmez et donnez votre avis.")),
    "request_confirmed": (_("Prestation confirmée"), _("{name} a confirmé la fin de la prestation.")),
    "request_cancelled": (_("Demande annulée"), _("{name} a annulé la demande.")),
    "request_expired": (_("Demande expirée"), _("{name} n'a pas répondu à temps. Essayez un autre artisan.")),
    "review_reminder": (_("Prestation confirmée automatiquement"), _("Donnez votre avis sur cette prestation.")),
    "message": (_("Message de {name}"), _("{text}")),
    "review_new": (_("Nouvel avis reçu"), _("{name} vous a attribué {rating}/5.")),
    "review_reply": (_("Réponse à votre avis"), _("{name} a répondu à votre avis.")),
    "review_hidden": (_("Avis masqué"), _("Votre avis a été masqué car il ne respecte pas la charte.")),
    "report_new": (_("Nouveau signalement"), _("{text}")),
    "report_handled": (_("Signalement traité"), _("{text}")),
    "profile_validated": (_("Profil validé"), _("Votre profil est maintenant visible par les clients.")),
    "profile_rejected": (_("Profil non validé"), _("{text}")),
}


def _fmt(template, params):
    try:
        return template.format(**params)
    except (KeyError, IndexError, ValueError):
        return template


DEFAULT_REJECT_REASON = _("Complétez vos justificatifs.")


def render_notification(kind, params, language=None):
    """Retourne (title, body) traduits. None si le kind est inconnu."""
    entry = NOTIFS.get(kind)
    if not entry:
        return None
    params = dict(params or {})
    with translation.override(language):
        if kind == "profile_rejected" and not params.get("text"):
            params["text"] = str(DEFAULT_REJECT_REASON)
        return _fmt(str(entry[0]), params), _fmt(str(entry[1]), params)


def notification_text(notification, language=None):
    """Texte d'une notification stockée, dans la langue demandée (défaut : langue du destinataire)."""
    rendered = render_notification(notification.kind, notification.params, language or notification.user.language)
    if rendered:
        return rendered
    return notification.title, notification.body
