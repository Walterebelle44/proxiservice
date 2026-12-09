from datetime import timedelta

from django.contrib.auth import get_user_model
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from . import services
from .models import ArtisanProfile, Category, Report, Review, ServiceRequest, Zone

User = get_user_model()
S = ServiceRequest.Status
RATINGS = {"quality": 5, "punctuality": 4, "price": 4, "behavior": 5, "comment": "Très bon travail"}


class BaseTest(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Plomberie", slug="plomberie")
        self.zone = Zone.objects.create(city="Douala", district="Akwa")
        self.client_user = User.objects.create_user("90000001", "pass12345!", first_name="Awa", last_name="Client")
        self.other_client = User.objects.create_user("90000002", "pass12345!", first_name="Koffi", last_name="Autre")
        self.admin = User.objects.create_superuser("90000009", "pass12345!", first_name="Ad", last_name="Min")
        self.artisan = self.make_artisan("90000003", "Jean")

    def make_artisan(self, phone, name, validated=True):
        user = User.objects.create_user(phone, "pass12345!", first_name=name, last_name="Artisan", role="ARTISAN")
        profile = ArtisanProfile.objects.create(
            user=user, zone=self.zone,
            validation_status="VALIDATED" if validated else "PENDING",
            validated_at=timezone.now() if validated else None,
        )
        profile.categories.add(self.category)
        return profile

    def make_request(self, status=S.PENDING, artisan=None, client=None):
        req = ServiceRequest.objects.create(
            client=client or self.client_user, artisan=artisan or self.artisan, category=self.category,
            description="Fuite sous l'évier", address="Rue 12", status=status,
            confirmed_at=timezone.now() if status in (S.DONE, S.REVIEWED) else None,
        )
        return req

    def login(self, user):
        self.client.force_authenticate(user)

    def ids(self, response):
        return [a["id"] for a in response.data["results"]]


class AuthTests(BaseTest):
    def test_register_artisan_creates_pending_profile(self):
        r = self.client.post("/api/auth/register/", {
            "first_name": "Ali", "last_name": "Sow", "phone": "97 00 00 10", "password": "motdepasse!9",
            "role": "ARTISAN", "categories": [self.category.id], "zone": self.zone.id, "consent": True,
        }, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(r.data["user"]["validation_status"], "PENDING")
        self.assertEqual(r.data["user"]["phone"], "97000010")

    def test_register_artisan_with_new_zone(self):
        r = self.client.post("/api/auth/register/", {
            "first_name": "Jean", "last_name": "Dupont", "phone": "97000011", "password": "motdepasse!9",
            "role": "ARTISAN", "categories": [self.category.id],
            "zone_country": "France", "zone_city": "Lyon", "zone_district": "Croix-Rousse", "consent": True,
        }, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        zone = Zone.objects.get(city="Lyon")
        self.assertEqual(zone.country, "France")
        self.assertEqual(zone.district, "Croix-Rousse")

    def test_register_artisan_zone_partial_rejected(self):
        r = self.client.post("/api/auth/register/", {
            "first_name": "Jean", "last_name": "Dupont", "phone": "97000012", "password": "motdepasse!9",
            "role": "ARTISAN", "categories": [self.category.id],
            "zone_country": "France", "zone_city": "Lyon", "consent": True,
        }, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertFalse(Zone.objects.filter(city="Lyon").exists())

    def test_artisan_profile_accepts_new_zone(self):
        self.login(self.artisan.user)
        r = self.client.patch("/api/artisans/me/", {
            "zone_country": "Sénégal", "zone_city": "Dakar", "zone_district": "Plateau",
        }, format="json")
        self.assertEqual(r.status_code, 200, r.data)
        self.artisan.refresh_from_db()
        self.assertEqual(self.artisan.zone.city, "Dakar")

    def test_register_rejects_duplicate_phone(self):
        r = self.client.post("/api/auth/register/", {
            "first_name": "A", "last_name": "B", "phone": "90000001", "password": "motdepasse!9", "role": "CLIENT",
            "consent": True,
        }, format="json")
        self.assertEqual(r.status_code, 400)

    def test_register_requires_consent(self):
        r = self.client.post("/api/auth/register/", {
            "first_name": "A", "last_name": "B", "phone": "90000042", "password": "motdepasse!9", "role": "CLIENT",
        }, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertFalse(User.objects.filter(phone="90000042").exists())

    @override_settings(DEBUG=True)
    def test_password_reset_flow(self):
        self.client_user.email = "awa@test.dev"
        self.client_user.save()
        r = self.client.post("/api/auth/forgot-password/", {"identifier": "90000001"}, format="json")
        self.assertEqual(r.status_code, 200)
        link = r.data["dev_link"]
        uid, token = link.split("uid=")[1].split("&token=")
        bad = self.client.post("/api/auth/reset-password/", {"uid": uid, "token": "faux", "new_password": "Nouveau@123"}, format="json")
        self.assertEqual(bad.status_code, 400)
        ok = self.client.post("/api/auth/reset-password/", {"uid": uid, "token": token, "new_password": "Nouveau@123"}, format="json")
        self.assertEqual(ok.status_code, 200)
        login = self.client.post("/api/auth/login/", {"identifier": "90000001", "password": "Nouveau@123"}, format="json")
        self.assertEqual(login.status_code, 200)

    def test_forgot_password_never_reveals_account(self):
        r = self.client.post("/api/auth/forgot-password/", {"identifier": "99999999"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertNotIn("dev_link", r.data)

    def test_login_with_phone_and_suspended_account(self):
        r = self.client.post("/api/auth/login/", {"identifier": "90000001", "password": "pass12345!"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertIn("access", r.data)
        self.client_user.is_active = False
        self.client_user.save()
        r = self.client.post("/api/auth/login/", {"identifier": "90000001", "password": "pass12345!"}, format="json")
        self.assertEqual(r.status_code, 403)


class SearchTests(BaseTest):
    def test_only_validated_active_artisans_are_listed(self):
        pending = self.make_artisan("90000004", "Paul", validated=False)
        suspended = self.make_artisan("90000005", "Marc")
        suspended.user.is_active = False
        suspended.user.save()
        r = self.client.get("/api/artisans/")
        self.assertEqual(self.ids(r), [self.artisan.id])
        self.assertEqual(self.client.get(f"/api/artisans/{pending.id}/").status_code, 404)

    def test_filters(self):
        self.assertEqual(self.ids(self.client.get("/api/artisans/?category=plomberie&q=jean")), [self.artisan.id])
        self.assertEqual(self.ids(self.client.get("/api/artisans/?category=couture")), [])
        self.assertEqual(self.ids(self.client.get("/api/artisans/?min_rating=4")), [])

    def test_phone_hidden_on_public_profile(self):
        r = self.client.get(f"/api/artisans/{self.artisan.id}/")
        self.assertNotIn("phone", r.data)


class RequestLifecycleTests(BaseTest):
    def post_action(self, req, action, data=None):
        return self.client.post(f"/api/requests/{req.id}/{action}/", data or {}, format="json")

    def test_only_client_can_create(self):
        payload = {"artisan": self.artisan.id, "category": self.category.id, "description": "Fuite", "address": "Rue 1"}
        self.login(self.artisan.user)
        self.assertEqual(self.client.post("/api/requests/", payload, format="json").status_code, 403)
        self.login(self.client_user)
        r = self.client.post("/api/requests/", payload, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(r.data["status"], S.PENDING)
        self.assertIsNone(r.data["artisan_info"]["phone"])
        self.assertEqual(self.artisan.user.notifications.count(), 1)

    def test_full_lifecycle(self):
        req = self.make_request()
        self.login(self.artisan.user)
        r = self.post_action(req, "accept", {"quote_amount": 15000, "quote_delay": "2 jours"})
        self.assertEqual(r.data["status"], S.ACCEPTED)
        self.assertEqual(r.data["quote_amount"], 15000)
        self.assertEqual(r.data["artisan_info"]["phone"], "90000003")
        self.assertEqual(self.post_action(req, "finish").status_code, 400)
        self.assertEqual(self.post_action(req, "start").data["status"], S.IN_PROGRESS)
        self.assertEqual(self.post_action(req, "confirm").status_code, 403)
        self.assertEqual(self.post_action(req, "finish").data["status"], S.FINISHED)
        self.login(self.client_user)
        self.assertEqual(self.post_action(req, "cancel").status_code, 400)
        self.assertEqual(self.post_action(req, "confirm").data["status"], S.DONE)
        self.artisan.refresh_from_db()
        self.assertEqual(self.artisan.completed_count, 1)

    def test_stranger_cannot_see_or_act(self):
        req = self.make_request()
        self.login(self.other_client)
        self.assertEqual(self.client.get(f"/api/requests/{req.id}/").status_code, 404)
        self.assertEqual(self.post_action(req, "cancel").status_code, 404)

    def test_timeouts(self):
        old = self.make_request()
        ServiceRequest.objects.filter(pk=old.pk).update(created_at=timezone.now() - timedelta(hours=49))
        finished = self.make_request(S.FINISHED)
        ServiceRequest.objects.filter(pk=finished.pk).update(finished_at=timezone.now() - timedelta(days=8))
        fresh = self.make_request()
        services.apply_timeouts()
        for req, expected in ((old, S.EXPIRED), (finished, S.DONE), (fresh, S.PENDING)):
            req.refresh_from_db()
            self.assertEqual(req.status, expected)


class ReviewTests(BaseTest):
    def review(self, req, data=None):
        return self.client.post(f"/api/requests/{req.id}/review/", data or RATINGS, format="json")

    def test_review_requires_done_request(self):
        self.login(self.client_user)
        for state in (S.PENDING, S.ACCEPTED, S.IN_PROGRESS, S.FINISHED, S.CANCELLED):
            self.assertEqual(self.review(self.make_request(state)).status_code, 400)

    def test_review_updates_rating_and_is_unique(self):
        req = self.make_request(S.DONE)
        self.login(self.client_user)
        r = self.review(req)
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(r.data["rating"], 4.5)
        self.artisan.refresh_from_db()
        self.assertEqual((self.artisan.review_count, self.artisan.rating_avg), (1, 4.5))
        req.refresh_from_db()
        self.assertEqual(req.status, S.REVIEWED)
        self.assertEqual(self.review(req).status_code, 400)

    def test_review_window_and_ownership(self):
        req = self.make_request(S.DONE)
        self.login(self.other_client)
        self.assertEqual(self.review(req).status_code, 404)
        ServiceRequest.objects.filter(pk=req.pk).update(confirmed_at=timezone.now() - timedelta(days=31))
        self.login(self.client_user)
        self.assertEqual(self.review(req).status_code, 400)

    def test_invalid_stars_rejected(self):
        self.login(self.client_user)
        self.assertEqual(self.review(self.make_request(S.DONE), {**RATINGS, "quality": 6}).status_code, 400)

    def test_edit_window(self):
        req = self.make_request(S.DONE)
        self.login(self.client_user)
        self.review(req)
        r = self.client.patch(f"/api/requests/{req.id}/review/", {"quality": 1}, format="json")
        self.assertEqual(r.data["rating"], 3.5)
        Review.objects.update(created_at=timezone.now() - timedelta(hours=49))
        r = self.client.patch(f"/api/requests/{req.id}/review/", {"quality": 5}, format="json")
        self.assertEqual(r.status_code, 400)

    def test_single_reply(self):
        req = self.make_request(S.DONE)
        self.login(self.client_user)
        review_id = self.review(req).data["id"]
        self.login(self.artisan.user)
        url = f"/api/reviews/{review_id}/reply/"
        self.assertEqual(self.client.post(url, {"reply": "Merci"}, format="json").status_code, 200)
        self.assertEqual(self.client.post(url, {"reply": "Encore"}, format="json").status_code, 400)

    def test_hidden_review_excluded_from_rating(self):
        req = self.make_request(S.DONE)
        self.login(self.client_user)
        review_id = self.review(req).data["id"]
        self.login(self.artisan.user)
        r = self.client.post("/api/reports/", {"review": review_id, "reason": "Injurieux"}, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        self.login(self.admin)
        report = Report.objects.get()
        r = self.client.post(f"/api/admin/reports/{report.id}/", {"action": "sanction"}, format="json")
        self.assertEqual(r.data["status"], "RESOLVED")
        self.artisan.refresh_from_db()
        self.assertEqual((self.artisan.review_count, self.artisan.rating_avg), (0, 0))
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(f"/api/artisans/{self.artisan.id}/reviews/").data["count"], 0)


class ScoringTests(BaseTest):
    def test_bayesian_example_from_spec(self):
        self.assertAlmostEqual(services.bayesian_score(1, 5.0, 4.0, 5), 4.17, places=2)
        self.assertAlmostEqual(services.bayesian_score(50, 4.7, 4.0, 5), 4.64, places=2)

    def add_reviews(self, artisan, count, stars):
        for _ in range(count):
            req = self.make_request(S.REVIEWED, artisan=artisan)
            Review.objects.create(request=req, quality=stars, punctuality=stars, price=stars, behavior=stars)

    def test_many_good_reviews_outrank_one_perfect_review(self):
        newcomer = self.make_artisan("90000006", "Nouveau")
        self.add_reviews(self.artisan, 12, 5)
        self.add_reviews(self.artisan, 3, 4)
        self.add_reviews(newcomer, 1, 5)
        self.add_reviews(self.make_artisan("90000007", "Moyen"), 6, 3)
        services.recompute_all()
        r = self.client.get("/api/artisans/?ordering=ranking")
        self.assertEqual(self.ids(r)[:2], [self.artisan.id, newcomer.id])
        self.artisan.refresh_from_db()
        self.assertIn("top_rated", self.artisan.badges)
        self.assertIn("punctual", self.artisan.badges)
        self.assertNotIn("expert", self.artisan.badges)
        newcomer.refresh_from_db()
        self.assertNotIn("top_rated", newcomer.badges)

    def test_distance_ordering_and_country_filter(self):
        near = self.make_artisan("90000006", "Proche")
        near.latitude, near.longitude = 4.06, 9.75
        near.save()
        far = self.make_artisan("90000007", "Loin")
        far.latitude, far.longitude = 4.20, 9.90
        far.save()
        self.artisan.latitude = self.artisan.longitude = None
        self.artisan.save()
        r = self.client.get("/api/artisans/?ordering=distance&lat=4.05&lng=9.70")
        results = r.data["results"]
        self.assertEqual(results[0]["id"], near.id)
        self.assertEqual(results[1]["id"], far.id)
        self.assertAlmostEqual(results[0]["distance_km"], 5.9, delta=1.0)
        self.assertIsNone(results[2]["distance_km"])
        self.zone.country = "Cameroun"
        self.zone.save()
        r = self.client.get("/api/artisans/?country=cameroun")
        self.assertEqual(r.data["count"], 3)
        r = self.client.get("/api/artisans/?country=France")
        self.assertEqual(r.data["count"], 0)


class AdminTests(BaseTest):
    def test_validation_flow_and_permissions(self):
        pending = self.make_artisan("90000008", "Attente", validated=False)
        url = f"/api/admin/artisans/{pending.id}/validate/"
        self.login(self.client_user)
        self.assertEqual(self.client.post(url).status_code, 403)
        self.login(self.admin)
        self.assertEqual(len(self.client.get("/api/admin/artisans/").data), 1)
        r = self.client.post(url)
        self.assertEqual(r.data["validation_status"], "VALIDATED")
        self.assertIn("verified", r.data["badges"])
        self.assertEqual(self.client.get("/api/admin/stats/").status_code, 200)

    def test_suspend_hides_artisan(self):
        self.login(self.admin)
        r = self.client.post(f"/api/admin/users/{self.artisan.user_id}/suspend/")
        self.assertFalse(r.data["is_active"])
        self.assertEqual(self.ids(self.client.get("/api/artisans/")), [])
        self.assertEqual(self.client.post(f"/api/admin/users/{self.admin.id}/suspend/").status_code, 400)

    def test_account_deletion_anonymizes_reviews(self):
        req = self.make_request(S.REVIEWED)
        Review.objects.create(request=req, quality=5, punctuality=5, price=5, behavior=5)
        self.login(self.client_user)
        self.assertEqual(self.client.delete("/api/me/").status_code, 204)
        self.client.force_authenticate(None)
        r = self.client.get(f"/api/artisans/{self.artisan.id}/reviews/")
        self.assertEqual(r.data["results"][0]["client_name"], "Utilisateur supprimé")
