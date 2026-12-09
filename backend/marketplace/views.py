from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Avg, Count, Q
from django.db.models.deletion import ProtectedError
from django.db.models.functions import TruncMonth
from django.http import Http404, HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone, translation
from django.utils.translation import gettext as _
from rest_framework import generics, status, viewsets
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from . import services
from .pdf import quote_pdf
from .models import (
    ArtisanProfile, Category, Favorite, Notification, PortfolioItem, Rate, Report, Review, ServiceRequest, Zone,
)
from .permissions import IsAdmin, IsAdminOrReadOnly, IsArtisan, IsClient
from .serializers import (
    AdminUserSerializer, ArtisanDetailSerializer, ArtisanListSerializer, ArtisanPrivateSerializer,
    ArtisanWriteSerializer, CategorySerializer, DocumentSerializer, MessageSerializer, NotificationSerializer,
    PortfolioSerializer, RateSerializer, RegisterSerializer, ReportSerializer, RequestSerializer, ReviewSerializer,
    UserSerializer, ZoneSerializer,
)

User = get_user_model()
S = ServiceRequest.Status
V = ArtisanProfile.Validation


class Pagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = "page_size"
    max_page_size = 50


def visible_artisans():
    """RG-02 et RG-04 : seuls les artisans validés et non suspendus sont publics."""
    return (
        ArtisanProfile.objects.filter(validation_status=V.VALIDATED, user__is_active=True)
        .select_related("user", "zone")
        .prefetch_related("categories")
    )


def auth_payload(user, request):
    refresh = RefreshToken.for_user(user)
    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "user": UserSerializer(user, context={"request": request}).data,
    }


class PublicStatsView(APIView):
    """Chiffres publics de la plateforme, affichés sur la page d'accueil."""

    permission_classes = [AllowAny]

    def get(self, request):
        artisans = visible_artisans()
        reviews = Review.objects.filter(status=Review.Status.PUBLISHED)
        testimonials = (
            reviews.filter(comment__gt="")
            .select_related("request__client", "request__artisan__user", "request__category")
            .order_by("-rating", "-created_at")[:9]
        )
        # Un témoignage par artisan, le plus récent d'abord
        seen, picked = set(), []
        for review in sorted(testimonials, key=lambda r: -r.created_at.timestamp()):
            if review.request.artisan_id in seen:
                continue
            seen.add(review.request.artisan_id)
            picked.append({
                "client": review.request.client.full_name,
                "category": review.request.category.name,
                "artisan": review.request.artisan.user.full_name,
                "rating": review.rating,
                "comment": review.comment,
            })
            if len(picked) == 3:
                break
        return Response({
            "artisans": artisans.count(),
            "categories": Category.objects.filter(active=True).count(),
            "cities": Zone.objects.values("city").distinct().count(),
            "completed_requests": ServiceRequest.objects.filter(status__in=services.COMPLETED).count(),
            "reviews": reviews.count(),
            "average_rating": reviews.aggregate(a=Avg("rating"))["a"] or 0,
            "testimonials": picked,
        })


# ---------------------------------------------------------------- Comptes


class RegisterView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = RegisterSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        if user.role == "ARTISAN":
            for admin in User.objects.filter(role="ADMIN", is_active=True):
                services.notify(admin, "artisan_pending", "/admin/artisans", name=user.full_name)
        return Response(auth_payload(user, request), status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        identifier = str(request.data.get("identifier", "")).replace(" ", "").strip()
        password = str(request.data.get("password", ""))
        user = User.objects.filter(Q(phone=identifier) | Q(email__iexact=identifier)).first() if identifier else None
        if not user or not user.check_password(password):
            raise ValidationError({"detail": _("Identifiant ou mot de passe incorrect.")})
        if not user.is_active:
            raise PermissionDenied(_("Ce compte est suspendu. Contactez l'administrateur."))
        return Response(auth_payload(user, request))


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user, context={"request": request}).data)

    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request):
        """RG-15 : le compte est anonymisé, les avis sont conservés."""
        user = request.user
        if user.role == "ADMIN":
            raise PermissionDenied(_("Un administrateur ne peut pas supprimer son compte ici."))
        user.first_name, user.last_name = "Utilisateur", "supprimé"
        user.phone, user.email = f"supprime-{user.id}", ""
        user.photo = None
        user.is_active = False
        user.deleted_at = timezone.now()
        user.set_unusable_password()
        user.save()
        ServiceRequest.objects.filter(Q(client=user) | Q(artisan__user=user), status__in=services.OPEN).update(
            status=S.CANCELLED, close_reason="Compte supprimé"
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class ForgotPasswordView(APIView):
    """Envoie un lien de réinitialisation si l'identifiant correspond à un compte (F-AUT-05)."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        from django.contrib.auth.tokens import default_token_generator
        from django.core.mail import send_mail
        from django.utils.encoding import force_bytes
        from django.utils.http import urlsafe_base64_encode

        identifier = str(request.data.get("identifier", "")).replace(" ", "").strip()
        user = (
            User.objects.filter(Q(phone=identifier) | Q(email__iexact=identifier), is_active=True, deleted_at__isnull=True)
            .exclude(email="")
            .first()
        )
        payload = {"detail": _("Si un compte est associé à cet identifiant, un lien de réinitialisation vient d'être envoyé à son adresse e-mail.")}
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            link = f"{request.data.get('origin', '').rstrip('/')}/reinitialiser?uid={uid}&token={token}"
            with translation.override(user.language):
                send_mail(
                    _("ProxiService - Réinitialisation du mot de passe"),
                    _("Bonjour {name},\n\nOuvrez ce lien pour choisir un nouveau mot de passe (valable 1 h) :\n{link}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message.").format(
                        name=user.first_name, link=link
                    ),
                    None,
                    [user.email],
                    fail_silently=True,
                )
            if settings.DEBUG:
                payload["dev_link"] = link
        return Response(payload)


class ResetPasswordView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        from django.contrib.auth.tokens import default_token_generator
        from django.utils.encoding import force_str
        from django.utils.http import urlsafe_base64_decode

        try:
            user = User.objects.get(pk=force_str(urlsafe_base64_decode(str(request.data.get("uid", "")))))
        except (User.DoesNotExist, ValueError, TypeError, OverflowError):
            user = None
        if not user or not default_token_generator.check_token(user, str(request.data.get("token", ""))):
            raise ValidationError({"detail": _("Ce lien est invalide ou a expiré. Refaites une demande.")})
        new = str(request.data.get("new_password", ""))
        try:
            validate_password(new, user)
        except DjangoValidationError as exc:
            raise ValidationError({"new_password": exc.messages})
        user.set_password(new)
        user.save()
        return Response({"detail": _("Mot de passe modifié. Vous pouvez vous connecter.")})


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if not request.user.check_password(str(request.data.get("current_password", ""))):
            raise ValidationError({"current_password": _("Mot de passe actuel incorrect.")})
        new = str(request.data.get("new_password", ""))
        try:
            validate_password(new, request.user)
        except DjangoValidationError as exc:
            raise ValidationError({"new_password": exc.messages})
        request.user.set_password(new)
        request.user.save()
        return Response({"detail": _("Mot de passe modifié.")})


# ---------------------------------------------------------------- Catalogue


class ProtectedDestroyMixin:
    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            raise ValidationError({"detail": _("Élément utilisé par des artisans ou des demandes : suppression impossible.")})


class CategoryViewSet(ProtectedDestroyMixin, viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = Category.objects.annotate(
            artisan_count=Count(
                "artisans", filter=Q(artisans__validation_status=V.VALIDATED, artisans__user__is_active=True)
            )
        )
        user = self.request.user
        return qs if user.is_authenticated and user.role == "ADMIN" else qs.filter(active=True)


class ZoneViewSet(ProtectedDestroyMixin, viewsets.ModelViewSet):
    serializer_class = ZoneSerializer
    permission_classes = [IsAdminOrReadOnly]
    queryset = Zone.objects.all()


# ---------------------------------------------------------------- Artisans

ORDERINGS = {
    "ranking": ["-ranking_score", "-review_count"],
    "rating": ["-rating_avg", "-review_count"],
    "reviews": ["-review_count", "-rating_avg"],
    "recent": ["-validated_at"],
}


class ArtisanListView(generics.ListAPIView):
    serializer_class = ArtisanListSerializer
    permission_classes = [AllowAny]
    pagination_class = Pagination

    def get_queryset(self):
        params = self.request.query_params
        qs = visible_artisans()
        if params.get("category"):
            qs = qs.filter(categories__slug=params["category"])
        if params.get("country"):
            qs = qs.filter(zone__country__iexact=params["country"].strip())
        if params.get("city"):
            qs = qs.filter(zone__city=params["city"])
        if params.get("zone", "").isdigit():
            qs = qs.filter(zone_id=params["zone"])
        if params.get("available") == "1":
            qs = qs.filter(available=True)
        if params.get("rated") == "1":
            qs = qs.filter(review_count__gt=0)
        try:
            if params.get("min_rating"):
                qs = qs.filter(rating_avg__gte=float(params["min_rating"]))
        except ValueError:
            pass
        q = params.get("q", "").strip()
        if q:
            for word in q.split():
                qs = qs.filter(
                    Q(user__first_name__icontains=word) | Q(user__last_name__icontains=word)
                    | Q(specialties__icontains=word) | Q(description__icontains=word)
                    | Q(categories__name__icontains=word) | Q(zone__district__icontains=word)
                )
        qs = qs.distinct().order_by(*ORDERINGS.get(params.get("ordering"), ORDERINGS["ranking"]), "id")
        try:
            lat, lng = float(params["lat"]), float(params["lng"])
        except (KeyError, TypeError, ValueError):
            return qs
        profiles = list(qs)
        for profile in profiles:
            profile.distance_km = (
                services.haversine_km(lat, lng, profile.latitude, profile.longitude)
                if profile.latitude is not None and profile.longitude is not None else None
            )
        if params.get("ordering") == "distance":
            profiles.sort(key=lambda p: (p.distance_km is None, p.distance_km or 0, -p.ranking_score))
        return profiles


class ArtisanDetailView(generics.RetrieveAPIView):
    permission_classes = [AllowAny]

    def get_object(self):
        user = self.request.user
        profile = get_object_or_404(ArtisanProfile.objects.select_related("user", "zone"), pk=self.kwargs["pk"])
        self.private = user.is_authenticated and (user.role == "ADMIN" or profile.user_id == user.id)
        if not self.private and not (profile.validation_status == V.VALIDATED and profile.user.is_active):
            raise Http404
        return profile

    def get_serializer_class(self):
        return ArtisanPrivateSerializer if getattr(self, "private", False) else ArtisanDetailSerializer


class MyProfileView(APIView):
    permission_classes = [IsArtisan]

    def get(self, request):
        return Response(ArtisanPrivateSerializer(request.user.artisan_profile, context={"request": request}).data)

    def patch(self, request):
        profile = request.user.artisan_profile
        serializer = ArtisanWriteSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return self.get(request)


class MyProfileItemsView(APIView):
    """Ajout d'éléments au profil : portfolio, tarifs, justificatifs."""

    permission_classes = [IsArtisan]
    kinds = {"portfolio": PortfolioSerializer, "rates": RateSerializer, "documents": DocumentSerializer}

    def post(self, request, kind):
        profile = request.user.artisan_profile
        if kind not in self.kinds:
            raise Http404
        if kind == "portfolio" and profile.portfolio.count() >= settings.MAX_PORTFOLIO:
            raise ValidationError({"detail": _("Le portfolio est limité à {max} photos.").format(max=settings.MAX_PORTFOLIO)})
        serializer = self.kinds[kind](data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save(profile=profile)
        if kind == "documents" and profile.validation_status == V.REJECTED:
            profile.validation_status = V.PENDING
            profile.save(update_fields=["validation_status"])
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def delete(self, request, kind, pk):
        model = {"portfolio": PortfolioItem, "rates": Rate}.get(kind)
        if model is None:
            raise ValidationError({"detail": _("Suppression impossible.")})
        get_object_or_404(model, pk=pk, profile__user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ArtisanReviewsView(generics.ListAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [AllowAny]
    pagination_class = Pagination

    def get_queryset(self):
        return (
            Review.objects.filter(request__artisan_id=self.kwargs["pk"], status=Review.Status.PUBLISHED)
            .select_related("request__client", "request__category")
            .prefetch_related("photos")
        )


class FavoriteView(APIView):
    permission_classes = [IsClient]

    def get(self, request):
        profiles = visible_artisans().filter(favorited_by__client=request.user)
        return Response(ArtisanListSerializer(profiles, many=True, context={"request": request}).data)

    def post(self, request, pk=None):
        if pk is None:
            return Response({"detail": _("Précisez l'artisan : /favorites/<id>/.")}, status=status.HTTP_405_METHOD_NOT_ALLOWED)
        profile = get_object_or_404(visible_artisans(), pk=pk)
        favorite, created = Favorite.objects.get_or_create(client=request.user, profile=profile)
        if not created:
            favorite.delete()
        return Response({"is_favorite": created})


# ---------------------------------------------------------------- Demandes


def requests_for(user):
    qs = ServiceRequest.objects.select_related("client", "artisan__user", "category", "review").prefetch_related(
        "photos", "review__photos"
    )
    if user.role == "CLIENT":
        return qs.filter(client=user)
    if user.role == "ARTISAN":
        return qs.filter(artisan__user=user)
    return qs.none()


class RequestListCreateView(generics.ListCreateAPIView):
    serializer_class = RequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        services.apply_timeouts()
        qs = requests_for(self.request.user)
        group = self.request.query_params.get("group")
        if group == "open":
            qs = qs.filter(status__in=services.OPEN)
        elif group == "closed":
            qs = qs.exclude(status__in=services.OPEN)
        return qs

    def perform_create(self, serializer):
        user = self.request.user
        if user.role != "CLIENT":
            raise PermissionDenied(_("Seul un client peut envoyer une demande."))
        req = serializer.save(client=user)
        services.notify(
            req.artisan.user, "request_new_urgent" if req.urgent else "request_new",
            f"/demandes/{req.id}", email=True, name=user.full_name, text=req.description[:120],
        )


class RequestDetailView(generics.RetrieveAPIView):
    serializer_class = RequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return requests_for(self.request.user)


class RequestActionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk, action):
        req = get_object_or_404(requests_for(request.user), pk=pk)
        services.perform_action(req, request.user, action, request.data)
        return Response(RequestSerializer(req, context={"request": request}).data)


class QuotePdfView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        req = get_object_or_404(requests_for(request.user), pk=pk)
        if not req.quote_amount:
            raise ValidationError({"detail": _("Aucun devis n'a été proposé pour cette demande.")})
        response = HttpResponse(quote_pdf(req), content_type="application/pdf")
        response["Content-Disposition"] = f'attachment; filename="devis-{req.id}.pdf"'
        return response


class MessageView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        req = get_object_or_404(requests_for(request.user), pk=pk)
        return Response(MessageSerializer(req.messages.select_related("author"), many=True).data)

    def post(self, request, pk):
        req = get_object_or_404(requests_for(request.user), pk=pk)
        if req.status not in services.OPEN:
            raise ValidationError({"detail": _("Cette demande est close.")})
        serializer = MessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(request=req, author=request.user)
        other = req.artisan.user if req.client_id == request.user.id else req.client
        services.notify(other, "message", f"/demandes/{req.id}", name=request.user.full_name, text=serializer.data["content"][:200])
        return Response(serializer.data, status=status.HTTP_201_CREATED)


# ---------------------------------------------------------------- Avis


class ReviewView(APIView):
    permission_classes = [IsClient]

    def post(self, request, pk):
        """RG-09 et RG-10 : un seul avis, sur une prestation terminée, dans le délai imparti."""
        req = get_object_or_404(requests_for(request.user), pk=pk)
        if req.status == S.REVIEWED or hasattr(req, "review"):
            raise ValidationError({"detail": _("Vous avez déjà noté cette prestation.")})
        if req.status != S.DONE:
            raise ValidationError({"detail": _("Seule une prestation terminée peut être notée.")})
        if timezone.now() - req.confirmed_at > timedelta(days=settings.REVIEW_WINDOW_DAYS):
            raise ValidationError({"detail": _("Le délai pour noter cette prestation est dépassé.")})
        serializer = ReviewSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        review = serializer.save(request=req)
        req.status = S.REVIEWED
        req.save(update_fields=["status"])
        services.recompute_profile(req.artisan)
        services.notify(
            req.artisan.user, "review_new", f"/demandes/{req.id}",
            email=True, name=request.user.full_name, rating=f"{review.rating:.1f}",
        )
        return Response(ReviewSerializer(review, context={"request": request}).data, status=status.HTTP_201_CREATED)

    def patch(self, request, pk):
        req = get_object_or_404(requests_for(request.user), pk=pk)
        review = get_object_or_404(Review, request=req)
        if timezone.now() - review.created_at > timedelta(hours=settings.REVIEW_EDIT_HOURS):
            raise ValidationError({"detail": _("Cet avis n'est plus modifiable.")})
        serializer = ReviewSerializer(review, data=request.data, partial=True, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        services.recompute_profile(req.artisan)
        return Response(serializer.data)


class ReviewReplyView(APIView):
    permission_classes = [IsArtisan]

    def post(self, request, pk):
        """RG-11 : une seule réponse par avis."""
        review = get_object_or_404(Review, pk=pk, request__artisan__user=request.user)
        if review.reply:
            raise ValidationError({"detail": _("Vous avez déjà répondu à cet avis.")})
        reply = str(request.data.get("reply", "")).strip()
        if not reply:
            raise ValidationError({"reply": _("La réponse est vide.")})
        review.reply = reply[:1000]
        review.replied_at = timezone.now()
        review.save()
        services.notify(
            review.request.client, "review_reply", f"/demandes/{review.request_id}",
            name=request.user.full_name,
        )
        return Response(ReviewSerializer(review, context={"request": request}).data)


class ReportCreateView(generics.CreateAPIView):
    serializer_class = ReportSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)
        for admin in User.objects.filter(role="ADMIN", is_active=True):
            services.notify(admin, "report_new", "/admin/signalements", text=serializer.validated_data["reason"][:200])


# ---------------------------------------------------------------- Notifications


class NotificationView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = request.user.notifications.all()
        return Response({
            "unread": qs.filter(read=False).count(),
            "results": NotificationSerializer(qs[:50], many=True).data,
        })

    def post(self, request):
        qs = request.user.notifications.filter(read=False)
        if request.data.get("id"):
            qs = qs.filter(pk=request.data["id"])
        qs.update(read=True)
        return Response({"unread": request.user.notifications.filter(read=False).count()})


# ---------------------------------------------------------------- Administration


class AdminStatsView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        services.apply_timeouts()
        users = User.objects.filter(deleted_at__isnull=True)
        since = (timezone.now() - timedelta(days=180)).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        signups = (
            users.filter(date_joined__gte=since).annotate(month=TruncMonth("date_joined"))
            .values("month").annotate(count=Count("id")).order_by("month")
        )
        labels = dict(S.choices)
        return Response({
            "clients": users.filter(role="CLIENT").count(),
            "artisans": users.filter(role="ARTISAN").count(),
            "artisans_pending": ArtisanProfile.objects.filter(validation_status=V.PENDING, user__is_active=True).count(),
            "requests": ServiceRequest.objects.count(),
            "reviews": Review.objects.filter(status=Review.Status.PUBLISHED).count(),
            "average_rating": Review.objects.filter(status=Review.Status.PUBLISHED).aggregate(a=Avg("rating"))["a"] or 0,
            "reports_open": Report.objects.filter(status=Report.Status.OPEN).count(),
            "requests_by_status": [
                {"status": row["status"], "label": labels[row["status"]], "count": row["count"]}
                for row in ServiceRequest.objects.values("status").annotate(count=Count("id")).order_by("-count")
            ],
            "artisans_by_category": [
                {"name": c.name, "count": c.count}
                for c in Category.objects.annotate(
                    count=Count("artisans", filter=Q(artisans__validation_status=V.VALIDATED))
                )
            ],
            "signups_by_month": [{"month": row["month"].strftime("%Y-%m"), "count": row["count"]} for row in signups],
        })


class AdminArtisanListView(generics.ListAPIView):
    serializer_class = ArtisanPrivateSerializer
    permission_classes = [IsAdmin]

    def get_queryset(self):
        wanted = self.request.query_params.get("status", V.PENDING)
        return (
            ArtisanProfile.objects.filter(validation_status=wanted, user__deleted_at__isnull=True)
            .select_related("user", "zone").prefetch_related("categories", "documents", "portfolio", "rates")
            .order_by("-created_at")
        )


class AdminArtisanDecisionView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, pk, decision):
        profile = get_object_or_404(ArtisanProfile, pk=pk)
        link = "/artisan/profil"
        if decision == "validate":
            profile.validation_status = V.VALIDATED
            profile.validated_at = profile.validated_at or timezone.now()
            profile.rejection_reason = ""
            services.notify(profile.user, "profile_validated", link, email=True)
        elif decision == "reject":
            profile.validation_status = V.REJECTED
            profile.rejection_reason = str(request.data.get("reason", ""))[:255]
            services.notify(profile.user, "profile_rejected", link, email=True, text=profile.rejection_reason)
        else:
            raise ValidationError({"detail": _("Décision inconnue.")})
        services.recompute_profile(profile)
        return Response(ArtisanPrivateSerializer(profile, context={"request": request}).data)


class AdminUserListView(generics.ListAPIView):
    serializer_class = AdminUserSerializer
    permission_classes = [IsAdmin]
    pagination_class = Pagination

    def get_queryset(self):
        params = self.request.query_params
        qs = User.objects.filter(deleted_at__isnull=True).order_by("-date_joined")
        if params.get("role"):
            qs = qs.filter(role=params["role"])
        q = params.get("q", "").strip()
        if q:
            qs = qs.filter(Q(first_name__icontains=q) | Q(last_name__icontains=q) | Q(phone__icontains=q))
        return qs


def set_user_active(user, active):
    if user.role == "ADMIN":
        raise ValidationError({"detail": _("Un administrateur ne peut pas être suspendu.")})
    user.is_active = active
    user.save(update_fields=["is_active"])


class AdminUserActionView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, pk, action):
        user = get_object_or_404(User, pk=pk, deleted_at__isnull=True)
        if action not in ("suspend", "reactivate"):
            raise ValidationError({"detail": _("Action inconnue.")})
        set_user_active(user, action == "reactivate")
        return Response(AdminUserSerializer(user).data)


class AdminReportListView(generics.ListAPIView):
    serializer_class = ReportSerializer
    permission_classes = [IsAdmin]

    def get_queryset(self):
        wanted = self.request.query_params.get("status", Report.Status.OPEN)
        return Report.objects.filter(status=wanted).select_related(
            "author", "target_user", "review__request__client", "review__request__category"
        )


class AdminReportDecisionView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        report = get_object_or_404(Report, pk=pk, status=Report.Status.OPEN)
        action = request.data.get("action")
        if action == "reject":
            report.status = Report.Status.REJECTED
            report.decision = str(_("Signalement rejeté"))
        elif action == "sanction" and report.review:
            review = report.review
            review.status = Review.Status.HIDDEN
            review.save()
            services.recompute_profile(review.request.artisan)
            services.notify(review.request.client, "review_hidden")
            report.status = Report.Status.RESOLVED
            report.decision = str(_("Avis masqué"))
        elif action == "sanction" and report.target_user:
            set_user_active(report.target_user, False)
            report.status = Report.Status.RESOLVED
            report.decision = str(_("Utilisateur suspendu"))
        else:
            raise ValidationError({"detail": _("Action inconnue.")})
        report.save()
        services.notify(report.author, "report_handled", text=report.decision)
        return Response(ReportSerializer(report, context={"request": request}).data)
