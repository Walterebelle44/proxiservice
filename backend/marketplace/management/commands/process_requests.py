from django.core.management.base import BaseCommand

from marketplace import services


class Command(BaseCommand):
    help = "Expire les demandes sans réponse, confirme les prestations en attente et recalcule les classements."

    def handle(self, *args, **options):
        expired, confirmed = services.apply_timeouts()
        services.recompute_all()
        self.stdout.write(f"{expired} demande(s) expirée(s), {confirmed} prestation(s) confirmée(s) automatiquement.")
