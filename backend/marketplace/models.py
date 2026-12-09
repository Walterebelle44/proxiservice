from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils.translation import gettext_lazy as _

STARS = [MinValueValidator(1), MaxValueValidator(5)]


class Category(models.Model):
    name = models.CharField(max_length=60, unique=True)
    slug = models.SlugField(unique=True)
    icon = models.CharField(max_length=30, default="wrench")
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Zone(models.Model):
    country = models.CharField(max_length=60, blank=True)
    city = models.CharField(max_length=60)
    district = models.CharField(max_length=60)

    class Meta:
        ordering = ["city", "district"]
        unique_together = ["city", "district"]

    def __str__(self):
        return f"{self.district}, {self.city}"


class ArtisanProfile(models.Model):
    class Validation(models.TextChoices):
        PENDING = "PENDING", _("En attente")
        VALIDATED = "VALIDATED", _("Validé")
        REJECTED = "REJECTED", _("Rejeté")

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="artisan_profile")
    categories = models.ManyToManyField(Category, related_name="artisans")
    zone = models.ForeignKey(Zone, on_delete=models.PROTECT, related_name="artisans")
    description = models.TextField(blank=True)
    specialties = models.CharField(max_length=255, blank=True)
    years_experience = models.PositiveSmallIntegerField(default=0)
    address = models.CharField(max_length=255, blank=True)
    latitude = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)
    hours = models.CharField(max_length=120, blank=True)
    available = models.BooleanField(default=True)
    validation_status = models.CharField(max_length=10, choices=Validation.choices, default=Validation.PENDING)
    rejection_reason = models.CharField(max_length=255, blank=True)
    validated_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    # Valeurs dénormalisées, recalculées par services.recompute_profile (RG-13)
    rating_avg = models.FloatField(default=0)
    rating_quality = models.FloatField(default=0)
    rating_punctuality = models.FloatField(default=0)
    rating_price = models.FloatField(default=0)
    rating_behavior = models.FloatField(default=0)
    review_count = models.PositiveIntegerField(default=0)
    completed_count = models.PositiveIntegerField(default=0)
    ranking_score = models.FloatField(default=0)
    badges = models.JSONField(default=list, blank=True)

    def __str__(self):
        return self.user.full_name


class Document(models.Model):
    class Kind(models.TextChoices):
        ID = "ID", _("Pièce d'identité")
        DIPLOMA = "DIPLOMA", _("Diplôme")
        CERTIFICATE = "CERTIFICATE", _("Attestation")

    profile = models.ForeignKey(ArtisanProfile, on_delete=models.CASCADE, related_name="documents")
    kind = models.CharField(max_length=12, choices=Kind.choices, default=Kind.ID)
    file = models.FileField(upload_to="documents/")
    created_at = models.DateTimeField(auto_now_add=True)


class PortfolioItem(models.Model):
    profile = models.ForeignKey(ArtisanProfile, on_delete=models.CASCADE, related_name="portfolio")
    image = models.ImageField(upload_to="portfolio/")
    caption = models.CharField(max_length=120, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class Rate(models.Model):
    profile = models.ForeignKey(ArtisanProfile, on_delete=models.CASCADE, related_name="rates")
    label = models.CharField(max_length=100)
    price_min = models.PositiveIntegerField()
    price_max = models.PositiveIntegerField(null=True, blank=True)


class ServiceRequest(models.Model):
    class Status(models.TextChoices):
        PENDING = "PENDING", _("En attente")
        ACCEPTED = "ACCEPTED", _("Acceptée")
        IN_PROGRESS = "IN_PROGRESS", _("En cours")
        FINISHED = "FINISHED", _("Terminée (à confirmer)")
        DONE = "DONE", _("Terminée")
        REVIEWED = "REVIEWED", _("Notée")
        REFUSED = "REFUSED", _("Refusée")
        EXPIRED = "EXPIRED", _("Expirée")
        CANCELLED = "CANCELLED", _("Annulée")

    client = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="service_requests")
    artisan = models.ForeignKey(ArtisanProfile, on_delete=models.CASCADE, related_name="service_requests")
    category = models.ForeignKey(Category, on_delete=models.PROTECT)
    description = models.TextField()
    address = models.CharField(max_length=255)
    desired_date = models.DateField(null=True, blank=True)
    urgent = models.BooleanField(default=False)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.PENDING)
    quote_amount = models.PositiveIntegerField(null=True, blank=True)
    quote_delay = models.CharField(max_length=80, blank=True)
    close_reason = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    confirmed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]


class RequestPhoto(models.Model):
    request = models.ForeignKey(ServiceRequest, on_delete=models.CASCADE, related_name="photos")
    image = models.ImageField(upload_to="requests/")


class Message(models.Model):
    request = models.ForeignKey(ServiceRequest, on_delete=models.CASCADE, related_name="messages")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]


class Review(models.Model):
    class Status(models.TextChoices):
        PUBLISHED = "PUBLISHED", _("Publié")
        HIDDEN = "HIDDEN", _("Masqué")

    request = models.OneToOneField(ServiceRequest, on_delete=models.CASCADE, related_name="review")
    quality = models.PositiveSmallIntegerField(validators=STARS)
    punctuality = models.PositiveSmallIntegerField(validators=STARS)
    price = models.PositiveSmallIntegerField(validators=STARS)
    behavior = models.PositiveSmallIntegerField(validators=STARS)
    rating = models.FloatField()
    comment = models.TextField(blank=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PUBLISHED)
    reply = models.TextField(blank=True)
    replied_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        self.rating = (self.quality + self.punctuality + self.price + self.behavior) / 4
        super().save(*args, **kwargs)


class ReviewPhoto(models.Model):
    review = models.ForeignKey(Review, on_delete=models.CASCADE, related_name="photos")
    image = models.ImageField(upload_to="reviews/")


class Favorite(models.Model):
    client = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="favorites")
    profile = models.ForeignKey(ArtisanProfile, on_delete=models.CASCADE, related_name="favorited_by")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ["client", "profile"]
        ordering = ["-created_at"]


class Report(models.Model):
    class Status(models.TextChoices):
        OPEN = "OPEN", _("Ouvert")
        RESOLVED = "RESOLVED", _("Traité")
        REJECTED = "REJECTED", _("Rejeté")

    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reports")
    review = models.ForeignKey(Review, on_delete=models.CASCADE, null=True, blank=True, related_name="reports")
    target_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, null=True, blank=True, related_name="reports_against"
    )
    reason = models.TextField()
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.OPEN)
    decision = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class Notification(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications")
    kind = models.CharField(max_length=30)
    title = models.CharField(max_length=120, blank=True)
    body = models.CharField(max_length=255, blank=True)
    params = models.JSONField(default=dict, blank=True)
    link = models.CharField(max_length=120, blank=True)
    read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
