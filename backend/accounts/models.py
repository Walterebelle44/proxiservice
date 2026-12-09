from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class UserManager(BaseUserManager):
    def create_user(self, phone, password=None, **extra):
        user = self.model(phone=phone, **extra)
        user.set_password(password)
        user.save()
        return user

    def create_superuser(self, phone, password=None, **extra):
        extra.update(role=User.Role.ADMIN, is_staff=True, is_superuser=True)
        return self.create_user(phone, password, **extra)


class User(AbstractUser):
    class Role(models.TextChoices):
        CLIENT = "CLIENT", "Client"
        ARTISAN = "ARTISAN", "Artisan"
        ADMIN = "ADMIN", "Administrateur"

    username = None
    phone = models.CharField("téléphone", max_length=20, unique=True)
    email = models.EmailField(blank=True)
    photo = models.ImageField(upload_to="avatars/", blank=True)
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.CLIENT)
    language = models.CharField(max_length=5, default="fr")
    deleted_at = models.DateTimeField(null=True, blank=True)

    USERNAME_FIELD = "phone"
    REQUIRED_FIELDS = ["first_name", "last_name"]

    objects = UserManager()

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}".strip()

    def __str__(self):
        return f"{self.full_name} ({self.phone})"
