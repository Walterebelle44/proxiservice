import random
from datetime import timedelta
from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone
from PIL import Image, ImageDraw, ImageFont

from marketplace import services
from marketplace.models import ArtisanProfile, Category, Document, Message, PortfolioItem, Rate, Review, ServiceRequest, Zone

User = get_user_model()
S = ServiceRequest.Status
PASSWORD = "Demo@2026"

CATEGORIES = [("Plomberie", "plomberie", "droplets"), ("Électricité", "electricite", "zap"), ("Couture", "couture", "scissors")]
ZONES = {
    "Douala": ["Akwa", "Bonanjo", "Deïdo", "New Bell"],
    "Yaoundé": ["Bastos", "Mokolo"],
    "Bafoussam": ["Famla"],
}
CITY_COORDS = {"Douala": (4.0511, 9.7679), "Yaoundé": (3.8480, 11.5021), "Bafoussam": (5.4781, 10.4177)}
CLIENTS = [
    ("Aïcha", "Abena"), ("Rodrigue", "Etoundi"), ("Fatou", "Belinga"), ("Serge", "Kamdem"),
    ("Mariam", "Ngono"), ("Yves", "Fouda"), ("Nadège", "Essomba"), ("Ibrahim", "Nsangou"),
]
# (prénom, nom, métier, spécialités, expérience, niveau de qualité, prestations terminées, validé depuis n jours)
ARTISANS = [
    ("Dieudonné", "Takam", "plomberie", "Dépannage de fuites, installation sanitaire", 12, 4.8, 56, 400),
    ("Moussa", "Nsangou", "plomberie", "Chauffe-eau, débouchage de canalisations", 6, 4.2, 14, 200),
    ("Pascal", "Kamga", "plomberie", "Forage, pose de pompes et de réservoirs", 9, 3.4, 9, 150),
    ("Brice", "Fotso", "plomberie", "Salles de bain, robinetterie", 2, 4.9, 2, 10),
    ("Arnaud", "Etoundi", "electricite", "Installation domestique, tableaux électriques", 15, 4.7, 31, 380),
    ("Ousmane", "Hamadou", "electricite", "Dépannage, climatisation, groupes électrogènes", 7, 4.4, 18, 250),
    ("Christian", "Djoumessi", "electricite", "Panneaux solaires, onduleurs", 4, 3.8, 11, 120),
    ("Abdoulaye", "Sali", "electricite", "Éclairage, câblage de bâtiments", 3, 4.5, 0, 5),
    ("Chantal", "Ngo Bassa", "couture", "Tenues traditionnelles, robes de mariée", 18, 4.9, 44, 420),
    ("Aminata", "Mbarga", "couture", "Prêt-à-porter dame, retouches", 8, 4.5, 22, 300),
    ("Clément", "Mvondo", "couture", "Costumes homme, bomba et boubous", 10, 4.0, 13, 180),
    ("Estelle", "Bekono", "couture", "Tenues enfants, uniformes scolaires", 5, 3.1, 8, 90),
]
PENDING_ARTISAN = ("Gildas", "Wanko", "plomberie", "Plomberie générale", 3)
RATES = {
    "plomberie": [("Déplacement et diagnostic", 2000, 5000), ("Réparation de fuite", 5000, 15000), ("Pose d'un sanitaire", 10000, 30000)],
    "electricite": [("Déplacement et diagnostic", 2000, 5000), ("Pose d'une prise ou d'un interrupteur", 2500, 6000), ("Installation d'un tableau", 25000, 80000)],
    "couture": [("Retouche simple", 500, 2500), ("Robe ou ensemble sur mesure", 8000, 25000), ("Tenue de cérémonie", 20000, 70000)],
}
NEEDS = {
    "plomberie": ["Fuite sous l'évier de la cuisine", "Chasse d'eau qui coule en continu", "Installation d'un chauffe-eau", "Canalisation bouchée dans la douche"],
    "electricite": ["Le disjoncteur saute régulièrement", "Pose de trois prises dans le salon", "Installation d'un ventilateur de plafond", "Panne de courant dans une chambre"],
    "couture": ["Robe en pagne pour un mariage", "Deux chemises sur mesure", "Retouche d'un pantalon", "Uniformes scolaires pour deux enfants"],
}
COMMENTS = {
    5: ["Travail impeccable, je recommande vivement.", "Très professionnel et ponctuel. Parfait.", "Excellent résultat, prix honnête."],
    4: ["Bon travail dans l'ensemble, délai respecté.", "Satisfait du résultat, artisan sérieux.", "Bonne prestation, rien à redire sur la qualité."],
    3: ["Travail correct mais léger retard.", "Résultat acceptable, communication à améliorer."],
    2: ["Délai annoncé non respecté, j'ai dû relancer plusieurs fois.", "Résultat moyen pour le prix demandé."],
    1: ["Très déçu : retard important et finitions bâclées."],
}
REPLIES = ["Merci pour votre confiance, à bientôt !", "Merci pour ce retour, je reste à votre disposition.", "Désolé pour ce désagrément, je ferai mieux la prochaine fois."]


CATEGORY_COLORS = {
    "plomberie": ((14, 116, 144), (103, 232, 249)),
    "electricite": ((180, 83, 9), (253, 224, 71)),
    "couture": ((159, 18, 57), (253, 164, 175)),
}
PORTFOLIO_CAPTIONS = {
    "plomberie": ["Rénovation d'une salle de bain", "Pose d'un chauffe-eau", "Remplacement de tuyauterie", "Installation sanitaire neuve"],
    "electricite": ["Tableau électrique refait à neuf", "Installation de plafonniers", "Pose d'un compteur prépayé", "Câblage d'une villa"],
    "couture": ["Ensemble pagne sur mesure", "Robe de cérémonie", "Costume trois pièces", "Uniformes scolaires"],
}
AVATAR_COLORS = [(4, 120, 87), (3, 105, 161), (109, 40, 217), (190, 24, 93), (180, 83, 9), (15, 118, 110)]


def make_png(primary, secondary, letter, name="image.png"):
    image = Image.new("RGB", (480, 480), primary)
    draw = ImageDraw.Draw(image)
    draw.polygon([(0, 480), (480, 480), (480, 60)], fill=secondary)
    font = ImageFont.load_default(size=190)
    width = draw.textlength(letter, font=font)
    draw.text(((480 - width) / 2, 130), letter, fill="white", font=font)
    buffer = BytesIO()
    image.save(buffer, "PNG")
    return ContentFile(buffer.getvalue(), name=name)


def star(level, rng):
    return max(1, min(5, round(rng.gauss(level, 0.6))))


class Command(BaseCommand):
    help = "Charge un jeu de données de démonstration (base vide uniquement)."

    def handle(self, *args, **options):
        if User.objects.exists():
            raise CommandError("La base contient déjà des données. Utilisez une base vide (supprimez db.sqlite3 puis migrate).")
        rng = random.Random(2026)
        now = timezone.now()

        categories = {slug: Category.objects.create(name=name, slug=slug, icon=icon) for name, slug, icon in CATEGORIES}
        zones = [Zone.objects.create(country="Cameroun", city=city, district=d) for city, districts in ZONES.items() for d in districts]

        User.objects.create_superuser("90000000", "Admin@2026", first_name="Admin", last_name="Plateforme", email="admin@proxiservice.app")
        clients = [
            User.objects.create_user(f"9700000{i}", PASSWORD, first_name=first, last_name=last, email="client@proxiservice.app" if i == 1 else "")
            for i, (first, last) in enumerate(CLIENTS, start=1)
        ]

        for i, (first, last, slug, specialties, years, level, jobs, validated_days) in enumerate(ARTISANS, start=1):
            user = User.objects.create_user(f"96000{i:03d}", PASSWORD, first_name=first, last_name=last, role="ARTISAN", email="artisan@proxiservice.app" if i == 1 else "")
            zone = zones[i % len(zones)]
            center = CITY_COORDS.get(zone.city, (4.05, 9.77))
            profile = ArtisanProfile.objects.create(
                user=user, zone=zone, specialties=specialties, years_experience=years,
                description=f"{categories[slug].name} depuis {years} ans à {zone.city}. {specialties}. Devis gratuit, travail soigné.",
                address=f"Quartier {zone.district}, {zone.city}", hours="Lun - Sam, 8h - 18h",
                latitude=center[0] + rng.uniform(-0.02, 0.02), longitude=center[1] + rng.uniform(-0.02, 0.02),
                available=i % 5 != 0, validation_status="VALIDATED", validated_at=now - timedelta(days=validated_days),
            )
            profile.categories.add(categories[slug])
            Rate.objects.bulk_create([Rate(profile=profile, label=l, price_min=a, price_max=b) for l, a, b in RATES[slug]])
            initials = first[0] + last[0]
            color = AVATAR_COLORS[i % len(AVATAR_COLORS)]
            user.photo = make_png(color, tuple(min(255, c + 60) for c in color), initials, f"avatar_{user.phone}.png")
            user.save(update_fields=["photo"])
            Document.objects.create(
                profile=profile, kind="ID", file=make_png((71, 85, 105), (148, 163, 184), "ID", f"doc_{user.phone}.png")
            )
            for index, caption in enumerate(rng.sample(PORTFOLIO_CAPTIONS[slug], 3), start=1):
                main, light = CATEGORY_COLORS[slug]
                PortfolioItem.objects.create(
                    profile=profile, caption=caption,
                    image=make_png(main, light, categories[slug].name[0], f"p_{user.phone}_{index}.png"),
                )

            for _ in range(jobs):
                age = rng.randint(3, max(4, validated_days - 1))
                created = now - timedelta(days=age, hours=rng.randint(0, 20))
                response = timedelta(minutes=rng.randint(10, 90 if level >= 4.4 else 600))
                done = created + timedelta(days=rng.randint(1, 3))
                reviewed = rng.random() < 0.85
                req = ServiceRequest.objects.create(
                    client=rng.choice(clients), artisan=profile, category=categories[slug],
                    description=rng.choice(NEEDS[slug]), address=f"Quartier {rng.choice(zones).district}",
                    status=S.REVIEWED if reviewed else S.DONE, quote_amount=rng.randrange(3000, 40000, 500),
                    quote_delay=rng.choice(["Dans la journée", "2 jours", "1 semaine"]),
                    responded_at=created + response, finished_at=done, confirmed_at=done if reviewed else now - timedelta(days=2),
                )
                ServiceRequest.objects.filter(pk=req.pk).update(created_at=created)
                if reviewed:
                    marks = [star(level, rng) for _ in range(4)]
                    review = Review.objects.create(
                        request=req, quality=marks[0], punctuality=marks[1], price=marks[2], behavior=marks[3],
                        comment=rng.choice(COMMENTS[round(sum(marks) / 4)]),
                    )
                    updates = {"created_at": done + timedelta(hours=5)}
                    if rng.random() < 0.4:
                        updates.update(reply=REPLIES[2] if sum(marks) < 12 else rng.choice(REPLIES[:2]), replied_at=done + timedelta(days=1))
                    Review.objects.filter(pk=review.pk).update(**updates)

        first, last, slug, specialties, years = PENDING_ARTISAN
        user = User.objects.create_user("96000099", PASSWORD, first_name=first, last_name=last, role="ARTISAN")
        pending = ArtisanProfile.objects.create(user=user, zone=zones[0], specialties=specialties, years_experience=years)
        pending.categories.add(categories[slug])
        Document.objects.create(
            profile=pending, kind="ID", file=make_png((71, 85, 105), (148, 163, 184), "ID", "doc_pending.png")
        )

        # Demandes en cours pour le compte client de démonstration
        demo, plumber, electrician, tailor = clients[0], *[ArtisanProfile.objects.get(user__phone=p) for p in ("96000001", "96000005", "96000009")]
        ServiceRequest.objects.create(
            client=demo, artisan=plumber, category=categories["plomberie"], urgent=True,
            description="Fuite importante sous le lavabo de la salle de bain", address="Akwa, rue Joffre",
        )
        accepted = ServiceRequest.objects.create(
            client=demo, artisan=electrician, category=categories["electricite"], status=S.ACCEPTED,
            description="Installation de deux ventilateurs de plafond", address="Akwa, rue Joffre",
            quote_amount=18000, quote_delay="Samedi matin", responded_at=now,
        )
        Message.objects.create(request=accepted, author=electrician.user, content="Bonjour, je peux passer samedi à 9h. Cela vous convient ?")
        ServiceRequest.objects.create(
            client=demo, artisan=tailor, category=categories["couture"], status=S.DONE,
            description="Robe en pagne pour une cérémonie", address="Atelier de la couturière",
            quote_amount=15000, quote_delay="1 semaine", responded_at=now - timedelta(days=8),
            finished_at=now - timedelta(days=1), confirmed_at=now - timedelta(hours=3),
        )

        services.recompute_all()
        self.stdout.write(self.style.SUCCESS(
            "Données de démonstration chargées.\n"
            "  Administrateur : 90000000 / Admin@2026\n"
            f"  Client         : 97000001 / {PASSWORD}\n"
            f"  Artisan        : 96000001 / {PASSWORD}\n"
            f"  Artisan en attente de validation : 96000099 / {PASSWORD}"
        ))
