import re
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from django.utils import timezone
from django.utils.translation import gettext as _
from rest_framework import serializers

from .models import (
    ArtisanProfile, Category, Document, Message, Notification, PortfolioItem, Rate, Report, RequestPhoto, Review,
    ReviewPhoto, ServiceRequest, Zone,
)
from .services import resolve_zone
from .strings import notification_text

User = get_user_model()
S = ServiceRequest.Status
CONTACT_VISIBLE = [S.ACCEPTED, S.IN_PROGRESS, S.FINISHED, S.DONE, S.REVIEWED]
DOCUMENT_EXTENSIONS = (".pdf", ".jpg", ".jpeg", ".png", ".webp")


def check_size(file):
    if file.size > settings.MAX_UPLOAD_SIZE:
        raise serializers.ValidationError(_("Fichier trop volumineux (5 Mo maximum)."))
    return file


def photo_url(user, request):
    if not user.photo:
        return None
    return request.build_absolute_uri(user.photo.url) if request else user.photo.url


def photos_field():
    return serializers.ListField(
        child=serializers.ImageField(validators=[check_size]), required=False, write_only=True,
        max_length=settings.MAX_PHOTOS,
    )


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)
    profile_id = serializers.SerializerMethodField()
    validation_status = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "first_name", "last_name", "full_name", "phone", "email", "photo", "role", "language", "profile_id", "validation_status"]
        read_only_fields = ["phone", "role"]
        extra_kwargs = {"photo": {"validators": [check_size]}}

    def _profile(self, user):
        return getattr(user, "artisan_profile", None) if user.role == "ARTISAN" else None

    def get_profile_id(self, user):
        profile = self._profile(user)
        return profile.id if profile else None

    def get_validation_status(self, user):
        profile = self._profile(user)
        return profile.validation_status if profile else None

    def validate_email(self, value):
        if value and User.objects.filter(email__iexact=value).exclude(pk=getattr(self.instance, "pk", None)).exists():
            raise serializers.ValidationError(_("Cet e-mail est déjà utilisé."))
        return value


class RegisterSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150)
    phone = serializers.CharField(max_length=20)
    email = serializers.EmailField(required=False, allow_blank=True)
    password = serializers.CharField(write_only=True)
    role = serializers.ChoiceField(choices=["CLIENT", "ARTISAN"])
    consent = serializers.BooleanField(write_only=True)
    categories = serializers.PrimaryKeyRelatedField(queryset=Category.objects.filter(active=True), many=True, required=False)
    zone = serializers.PrimaryKeyRelatedField(queryset=Zone.objects.all(), required=False)
    zone_country = serializers.CharField(required=False, allow_blank=True, write_only=True, max_length=60)
    zone_city = serializers.CharField(required=False, allow_blank=True, write_only=True, max_length=60)
    zone_district = serializers.CharField(required=False, allow_blank=True, write_only=True, max_length=60)

    def validate_phone(self, value):
        value = re.sub(r"[\s.-]", "", value)
        if not re.fullmatch(r"\+?\d{8,15}", value):
            raise serializers.ValidationError(_("Numéro de téléphone invalide."))
        if User.objects.filter(phone=value).exists():
            raise serializers.ValidationError(_("Ce numéro est déjà utilisé."))
        return value

    def validate_email(self, value):
        if value and User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(_("Cet e-mail est déjà utilisé."))
        return value

    def validate_password(self, value):
        validate_password(value)
        return value

    def validate(self, data):
        if not data.get("consent"):
            raise serializers.ValidationError({"consent": _("Vous devez accepter les conditions d'utilisation.")})
        if data["role"] == "ARTISAN":
            if not data.get("categories"):
                raise serializers.ValidationError({"categories": _("Choisissez au moins un métier.")})
            if not data.get("zone") and not (data.get("zone_country") and data.get("zone_city") and data.get("zone_district")):
                raise serializers.ValidationError({"zone": _("Choisissez votre pays, votre ville et votre quartier.")})
        return data

    def create(self, data):
        data.pop("consent")
        categories = data.pop("categories", [])
        zone = data.pop("zone", None)
        request = self.context.get("request")
        data["language"] = getattr(request, "LANGUAGE_CODE", "fr")[:5]
        if not zone:
            zone = resolve_zone(data.pop("zone_country", ""), data.pop("zone_city", ""), data.pop("zone_district", ""))
        else:
            data.pop("zone_country", None), data.pop("zone_city", None), data.pop("zone_district", None)
        with transaction.atomic():
            user = User.objects.create_user(**data)
            if user.role == "ARTISAN":
                profile = ArtisanProfile.objects.create(user=user, zone=zone)
                profile.categories.set(categories)
        return user


class CategorySerializer(serializers.ModelSerializer):
    artisan_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "icon", "active", "artisan_count"]


class ZoneSerializer(serializers.ModelSerializer):
    class Meta:
        model = Zone
        fields = ["id", "country", "city", "district"]


class PortfolioSerializer(serializers.ModelSerializer):
    class Meta:
        model = PortfolioItem
        fields = ["id", "image", "caption"]
        extra_kwargs = {"image": {"validators": [check_size]}}


class RateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Rate
        fields = ["id", "label", "price_min", "price_max"]

    def validate(self, data):
        if data.get("price_max") is not None and data["price_max"] < data["price_min"]:
            raise serializers.ValidationError({"price_max": _("Le prix maximum doit dépasser le prix minimum.")})
        return data


class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = ["id", "kind", "file", "created_at"]

    def validate_file(self, file):
        if not file.name.lower().endswith(DOCUMENT_EXTENSIONS):
            raise serializers.ValidationError(_("Format accepté : PDF ou image."))
        return check_size(file)


class ArtisanListSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="user.full_name", read_only=True)
    photo = serializers.ImageField(source="user.photo", read_only=True)
    categories = CategorySerializer(many=True, read_only=True)
    zone = ZoneSerializer(read_only=True)
    distance_km = serializers.SerializerMethodField()

    class Meta:
        model = ArtisanProfile
        fields = [
            "id", "name", "photo", "categories", "zone", "rating_avg", "review_count", "completed_count", "badges",
            "available", "years_experience", "specialties", "description", "distance_km",
        ]

    def get_distance_km(self, profile):
        distance = getattr(profile, "distance_km", None)
        return round(distance, 1) if distance is not None else None


class ArtisanDetailSerializer(ArtisanListSerializer):
    portfolio = PortfolioSerializer(many=True, read_only=True)
    rates = RateSerializer(many=True, read_only=True)
    distribution = serializers.SerializerMethodField()
    is_favorite = serializers.SerializerMethodField()

    class Meta(ArtisanListSerializer.Meta):
        fields = ArtisanListSerializer.Meta.fields + [
            "user_id", "address", "hours", "latitude", "longitude", "rating_quality", "rating_punctuality",
            "rating_price", "rating_behavior", "portfolio", "rates", "distribution", "is_favorite", "created_at",
        ]

    def get_distribution(self, profile):
        counts = {str(i): 0 for i in range(1, 6)}
        ratings = Review.objects.filter(request__artisan=profile, status=Review.Status.PUBLISHED).values_list("rating", flat=True)
        for rating in ratings:
            counts[str(min(5, max(1, int(rating + 0.5))))] += 1
        return counts

    def get_is_favorite(self, profile):
        user = self.context["request"].user
        return user.is_authenticated and profile.favorited_by.filter(client=user).exists()


class ArtisanPrivateSerializer(ArtisanDetailSerializer):
    """Vue complète, réservée à l'artisan lui-même et à l'administrateur."""

    documents = DocumentSerializer(many=True, read_only=True)
    phone = serializers.CharField(source="user.phone", read_only=True)
    email = serializers.CharField(source="user.email", read_only=True)

    class Meta(ArtisanDetailSerializer.Meta):
        fields = ArtisanDetailSerializer.Meta.fields + ["validation_status", "rejection_reason", "documents", "phone", "email"]


class ArtisanWriteSerializer(serializers.ModelSerializer):
    zone = serializers.PrimaryKeyRelatedField(queryset=Zone.objects.all(), required=False)
    zone_country = serializers.CharField(required=False, allow_blank=True, write_only=True, max_length=60)
    zone_city = serializers.CharField(required=False, allow_blank=True, write_only=True, max_length=60)
    zone_district = serializers.CharField(required=False, allow_blank=True, write_only=True, max_length=60)

    class Meta:
        model = ArtisanProfile
        fields = [
            "categories", "zone", "zone_country", "zone_city", "zone_district", "description", "specialties",
            "years_experience", "address", "hours", "available", "latitude", "longitude",
        ]
        extra_kwargs = {"categories": {"allow_empty": False}}

    def validate(self, data):
        parts = [data.get("zone_country"), data.get("zone_city"), data.get("zone_district")]
        if not data.get("zone") and any(parts) and not all(parts):
            raise serializers.ValidationError({"zone": _("Pays, ville et quartier sont requis pour une nouvelle zone.")})
        return data

    def update(self, instance, data):
        country = data.pop("zone_country", "")
        city = data.pop("zone_city", "")
        district = data.pop("zone_district", "")
        if not data.get("zone") and city and district:
            data["zone"] = resolve_zone(country, city, district)
        return super().update(instance, data)


class ReviewSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="request.client.full_name", read_only=True)
    client_photo = serializers.SerializerMethodField()
    category = serializers.CharField(source="request.category.name", read_only=True)
    artisan_id = serializers.IntegerField(source="request.artisan_id", read_only=True)
    photos = serializers.SerializerMethodField()
    new_photos = photos_field()
    editable = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = [
            "id", "request_id", "artisan_id", "quality", "punctuality", "price", "behavior", "rating", "comment",
            "status", "reply", "replied_at", "created_at", "client_name", "client_photo", "category", "photos",
            "new_photos", "editable",
        ]
        read_only_fields = ["rating", "status", "reply", "replied_at"]

    def get_client_photo(self, review):
        return photo_url(review.request.client, self.context.get("request"))

    def get_photos(self, review):
        request = self.context.get("request")
        return [request.build_absolute_uri(p.image.url) if request else p.image.url for p in review.photos.all()]

    def get_editable(self, review):
        return timezone.now() - review.created_at < timedelta(hours=settings.REVIEW_EDIT_HOURS)

    def create(self, validated_data):
        photos = validated_data.pop("new_photos", [])
        review = super().create(validated_data)
        ReviewPhoto.objects.bulk_create([ReviewPhoto(review=review, image=image) for image in photos])
        return review

    def update(self, review, validated_data):
        validated_data.pop("new_photos", None)
        return super().update(review, validated_data)


class RequestSerializer(serializers.ModelSerializer):
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    artisan_info = serializers.SerializerMethodField()
    client_info = serializers.SerializerMethodField()
    photos = serializers.SerializerMethodField()
    new_photos = photos_field()
    review = ReviewSerializer(read_only=True)
    can_review = serializers.SerializerMethodField()

    class Meta:
        model = ServiceRequest
        fields = [
            "id", "artisan", "category", "category_name", "description", "address", "desired_date", "urgent", "status",
            "status_label", "quote_amount", "quote_delay", "close_reason", "created_at", "responded_at", "finished_at",
            "confirmed_at", "artisan_info", "client_info", "photos", "new_photos", "review", "can_review",
        ]
        read_only_fields = [
            "status", "quote_amount", "quote_delay", "close_reason", "responded_at", "finished_at", "confirmed_at",
        ]

    def _party(self, user, req, extra=None):
        data = {
            "id": user.id,
            "name": user.full_name,
            "photo": photo_url(user, self.context.get("request")),
            "phone": user.phone if req.status in CONTACT_VISIBLE else None,
        }
        data.update(extra or {})
        return data

    def get_artisan_info(self, req):
        return self._party(req.artisan.user, req, {"profile_id": req.artisan_id})

    def get_client_info(self, req):
        return self._party(req.client, req)

    def get_photos(self, req):
        request = self.context.get("request")
        return [request.build_absolute_uri(p.image.url) if request else p.image.url for p in req.photos.all()]

    def get_can_review(self, req):
        return (
            req.status == S.DONE
            and req.confirmed_at is not None
            and timezone.now() - req.confirmed_at < timedelta(days=settings.REVIEW_WINDOW_DAYS)
        )

    def validate_artisan(self, profile):
        if profile.validation_status != ArtisanProfile.Validation.VALIDATED or not profile.user.is_active:
            raise serializers.ValidationError(_("Cet artisan n'est pas disponible."))
        return profile

    def validate_desired_date(self, value):
        if value and value < timezone.localdate():
            raise serializers.ValidationError(_("La date souhaitée est déjà passée."))
        return value

    def validate(self, data):
        if not data["artisan"].categories.filter(pk=data["category"].pk).exists():
            raise serializers.ValidationError({"category": _("Cet artisan n'exerce pas ce métier.")})
        return data

    def create(self, validated_data):
        photos = validated_data.pop("new_photos", [])
        req = super().create(validated_data)
        RequestPhoto.objects.bulk_create([RequestPhoto(request=req, image=image) for image in photos])
        return req


class MessageSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source="author.full_name", read_only=True)

    class Meta:
        model = Message
        fields = ["id", "author", "author_name", "content", "created_at"]
        read_only_fields = ["author"]


class ReportSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source="author.full_name", read_only=True)
    target_user_name = serializers.CharField(source="target_user.full_name", read_only=True, default=None)
    review_detail = ReviewSerializer(source="review", read_only=True)

    class Meta:
        model = Report
        fields = [
            "id", "author_name", "review", "review_detail", "target_user", "target_user_name", "reason", "status",
            "decision", "created_at",
        ]
        read_only_fields = ["status", "decision"]

    def validate(self, data):
        if bool(data.get("review")) == bool(data.get("target_user")):
            raise serializers.ValidationError(_("Signalez soit un avis, soit un utilisateur."))
        return data


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "kind", "title", "body", "link", "read", "created_at"]

    def to_representation(self, notification):
        data = super().to_representation(notification)
        if not notification.title:
            data["title"], data["body"] = notification_text(notification)
        return data


class AdminUserSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)

    class Meta:
        model = User
        fields = ["id", "full_name", "phone", "email", "role", "is_active", "date_joined", "deleted_at"]
