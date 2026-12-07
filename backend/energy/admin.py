from django.contrib import admin
from .models import ElectricityTariff, EnergyConsumptionRecord, EnergyMeter

admin.site.register(EnergyMeter)
admin.site.register(EnergyConsumptionRecord)
admin.site.register(ElectricityTariff)
