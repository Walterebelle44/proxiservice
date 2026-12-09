from django.contrib import admin

from .models import ArtisanProfile, Category, Report, Review, ServiceRequest, Zone

admin.site.register([Category, Zone, ArtisanProfile, ServiceRequest, Review, Report])
