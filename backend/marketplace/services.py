import statistics
from datetime import timedelta
from math import asin, cos, radians, sin, sqrt

from django.conf import settings
from django.core.mail import send_mail
from django.db import IntegrityError
from django.db.models import Avg, Count
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from .models import ArtisanProfile, Notification, Review, ServiceRequest, Zone

S = ServiceRequest.Status
COMPLETED = [S.DONE, S.REVIEWED]
OPEN = [S.PENDING, S.ACCEPTED, S.IN_PROGRESS, S.FINISHED]

BADGE_MIN_REVIEWS = 10
BADGE_TOP_RATED = 4.5
BADGE_EXPERT_JOBS = 50
BADGE_EXPERT_RATING = 4.0
BADGE_NEW_DAYS = 30
BADGE_REACTIVE_HOURS = 2
BADGE_REACTIVE_MIN_RESPONSES = 3


def notify(user, kind, title, body="", link="", email=False):
    Notification.objects.create(user=user, kind=kind, title=title, body=body[:255], link=link)
    if email:
        send_email(user, title, body, link)


def send_email(user, title, body, link=""):
    """Notification par e-mail — silencieuse si l'utilisateur n'a pas d'adresse."""
    if not user.email:
        return
    url = f"{settings.SITE_URL}{link}" if link else settings.SITE_URL
    text = f"Bonjour {user.first_name},\n\n{body}\n\n{url}\n\n— L'équipe ProxiService"
    send_mail(f"ProxiService — {title}", text, settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=True)


def haversine_km(lat1, lng1, lat2, lng2):
    """Distance à vol d'oiseau entre deux points GPS."""
    dlat, dlng = radians(lat2 - lat1), radians(lng2 - lng1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlng / 2) ** 2
    return 6371 * 2 * asin(sqrt(a))


def resolve_zone(country="", city="", district=""):
    """Retrouve la zone existante ou la crée — l'inscription est ouverte à tous les pays/villes/quartiers."""
    city, district, country = city.strip(), district.strip(), country.strip()
    existing = Zone.objects.filter(city__iexact=city, district__iexact=district).first()
    if existing:
        return existing
    try:
        return Zone.objects.create(country=country, city=city, district=district)
    except IntegrityError:
        return Zone.objects.get(city__iexact=city, district__iexact=district)


def global_average():
    return Review.objects.filter(status=Review.Status.PUBLISHED).aggregate(a=Avg("rating"))["a"] or 0


def bayesian_score(n, r, c, m=None):
    """Score de classement : (n × R + m × C) / (n + m)."""
    m = settings.BAYES_WEIGHT if m is None else m
    return (n * r + m * c) / (n + m)


def median_response_hours(profile):
    delays = [
        (r.responded_at - r.created_at).total_seconds() / 3600
        for r in profile.service_requests.filter(responded_at__isnull=False).only("created_at", "responded_at")
    ]
    return statistics.median(delays) if len(delays) >= BADGE_REACTIVE_MIN_RESPONSES else None


def compute_badges(profile):
    badges = []
    if profile.validation_status != ArtisanProfile.Validation.VALIDATED:
        return badges
    badges.append("verified")
    if profile.validated_at and timezone.now() - profile.validated_at < timedelta(days=BADGE_NEW_DAYS):
        badges.append("new")
    enough = profile.review_count >= BADGE_MIN_REVIEWS
    if enough and profile.rating_avg >= BADGE_TOP_RATED:
        badges.append("top_rated")
    if profile.completed_count >= BADGE_EXPERT_JOBS and profile.rating_avg >= BADGE_EXPERT_RATING:
        badges.append("expert")
    if enough and profile.rating_punctuality >= BADGE_TOP_RATED:
        badges.append("punctual")
    median = median_response_hours(profile)
    if median is not None and median < BADGE_REACTIVE_HOURS:
        badges.append("reactive")
    return badges


def recompute_profile(profile, global_avg=None):
    """Recalcule notes, score de classement et badges d'un artisan (RG-12, RG-13)."""
    agg = Review.objects.filter(request__artisan=profile, status=Review.Status.PUBLISHED).aggregate(
        n=Count("id"), r=Avg("rating"), q=Avg("quality"), p=Avg("punctuality"), pr=Avg("price"), b=Avg("behavior")
    )
    profile.review_count = agg["n"]
    profile.rating_avg = agg["r"] or 0
    profile.rating_quality = agg["q"] or 0
    profile.rating_punctuality = agg["p"] or 0
    profile.rating_price = agg["pr"] or 0
    profile.rating_behavior = agg["b"] or 0
    profile.completed_count = profile.service_requests.filter(status__in=COMPLETED).count()
    c = global_average() if global_avg is None else global_avg
    profile.ranking_score = bayesian_score(profile.review_count, profile.rating_avg, c)
    profile.badges = compute_badges(profile)
    profile.save()
    return profile


def recompute_all():
    c = global_average()
    for profile in ArtisanProfile.objects.all():
        recompute_profile(profile, c)


def apply_timeouts():
    """Expiration des demandes sans réponse (RG-06) et confirmation automatique (RG-08)."""
    now = timezone.now()
    expired = ServiceRequest.objects.filter(
        status=S.PENDING, created_at__lt=now - timedelta(hours=settings.REQUEST_EXPIRY_HOURS)
    ).select_related("client", "artisan__user")
    for req in expired:
        req.status = S.EXPIRED
        req.save(update_fields=["status"])
        notify(
            req.client, "request_expired", "Demande expirée",
            f"{req.artisan.user.full_name} n'a pas répondu à temps. Essayez un autre artisan.", f"/demandes/{req.id}",
            email=True,
        )
    stale = ServiceRequest.objects.filter(
        status=S.FINISHED, finished_at__lt=now - timedelta(days=settings.AUTO_CONFIRM_DAYS)
    ).select_related("client", "artisan")
    for req in stale:
        req.status = S.DONE
        req.confirmed_at = now
        req.save(update_fields=["status", "confirmed_at"])
        recompute_profile(req.artisan)
        notify(
            req.client, "review_reminder", "Prestation confirmée automatiquement",
            "Donnez votre avis sur cette prestation.", f"/demandes/{req.id}", email=True,
        )
    return len(expired), len(stale)


# action -> (acteur autorisé, statuts de départ, statut d'arrivée)
TRANSITIONS = {
    "accept": ("artisan", [S.PENDING], S.ACCEPTED),
    "refuse": ("artisan", [S.PENDING], S.REFUSED),
    "start": ("artisan", [S.ACCEPTED], S.IN_PROGRESS),
    "finish": ("artisan", [S.IN_PROGRESS], S.FINISHED),
    "confirm": ("client", [S.FINISHED], S.DONE),
    "cancel": ("both", [S.PENDING, S.ACCEPTED, S.IN_PROGRESS], S.CANCELLED),
}


def perform_action(req, user, action, data):
    if action not in TRANSITIONS:
        raise ValidationError({"detail": "Action inconnue."})
    actor, sources, target = TRANSITIONS[action]
    is_client = req.client_id == user.id
    is_artisan = req.artisan.user_id == user.id
    if not ((actor in ("client", "both") and is_client) or (actor in ("artisan", "both") and is_artisan)):
        raise PermissionDenied("Vous ne pouvez pas effectuer cette action.")
    if req.status not in sources:
        raise ValidationError({"detail": "Cette action n'est pas possible dans l'état actuel de la demande."})

    now = timezone.now()
    link = f"/demandes/{req.id}"
    artisan_name = req.artisan.user.full_name
    req.status = target
    if action == "accept":
        req.responded_at = now
        amount = data.get("quote_amount")
        if amount not in (None, ""):
            try:
                req.quote_amount = int(amount)
            except (TypeError, ValueError):
                raise ValidationError({"quote_amount": "Montant invalide."})
            if req.quote_amount < 0:
                raise ValidationError({"quote_amount": "Montant invalide."})
        req.quote_delay = str(data.get("quote_delay", ""))[:80]
        notify(req.client, "request_accepted", "Demande acceptée", f"{artisan_name} a accepté votre demande.", link, email=True)
    elif action == "refuse":
        req.responded_at = now
        req.close_reason = str(data.get("reason", ""))[:255]
        notify(req.client, "request_refused", "Demande refusée", f"{artisan_name} n'est pas disponible pour cette demande.", link, email=True)
    elif action == "start":
        notify(req.client, "request_started", "Prestation démarrée", f"{artisan_name} a commencé le travail.", link)
    elif action == "finish":
        req.finished_at = now
        notify(req.client, "request_finished", "Prestation terminée ?", f"{artisan_name} a déclaré la prestation terminée. Confirmez et donnez votre avis.", link, email=True)
    elif action == "confirm":
        req.confirmed_at = now
        notify(req.artisan.user, "request_confirmed", "Prestation confirmée", f"{req.client.full_name} a confirmé la fin de la prestation.", link)
    elif action == "cancel":
        req.close_reason = str(data.get("reason", ""))[:255]
        other = req.artisan.user if is_client else req.client
        notify(other, "request_cancelled", "Demande annulée", f"{user.full_name} a annulé la demande.", link)
    req.save()
    if action in ("accept", "refuse", "confirm"):
        recompute_profile(req.artisan)
    return req
