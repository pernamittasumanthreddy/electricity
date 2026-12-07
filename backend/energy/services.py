from django.db.models import Q
from .models import ElectricityTariff


def get_active_tariff(user=None) -> ElectricityTariff:
    """Resolve user's preferred tariff, falling back to system default or creating one."""
    if user and getattr(user, "is_authenticated", False):
        user_tariff = ElectricityTariff.objects.filter(user=user, is_default=True).first()
        if user_tariff:
            return user_tariff
        any_user_tariff = ElectricityTariff.objects.filter(user=user).first()
        if any_user_tariff:
            return any_user_tariff

    system_default = ElectricityTariff.objects.filter(
        Q(user__isnull=True) | Q(is_default=True)
    ).first()
    if system_default:
        return system_default

    return ElectricityTariff.objects.create(
        name="Standard Smart-Grid TOU Tariff",
        currency="USD",
        currency_symbol="$",
        flat_rate_per_kwh=0.14,
        peak_rate_per_kwh=0.22,
        off_peak_rate_per_kwh=0.09,
        peak_start_hour=17,
        peak_end_hour=21,
        use_time_of_use=True,
        is_default=True,
    )


def estimate_cost_for_kwh(kwh: float, tariff: ElectricityTariff, hour: int | None = None) -> float:
    """Compute Estimated Cost = Energy Consumption × Electricity Tariff."""
    if hour is not None:
        rate = tariff.rate_for_hour(hour)
    else:
        rate = float(tariff.flat_rate_per_kwh)
    return round(float(kwh) * rate, 2)
