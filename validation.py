"""Check user input against what the dataset can support."""
import numbers

import pandas as pd

from .data import FEATURES, MAX_KM, OWNERS


def validate(car: dict, df: pd.DataFrame) -> tuple[list[str], list[str]]:
    """Return (errors, warnings). Errors block prediction; warnings lower confidence."""
    errors: list[str] = []
    warnings: list[str] = []
    missing = [f for f in FEATURES if car.get(f) in (None, "")]
    if missing:
        return [f"Please provide: {', '.join(missing)}."], warnings

    lo, hi = int(df["year"].min()), int(df["year"].max())
    for field, label, low, high in (("year", "Manufacturing year", lo, hi),
                                    ("km", "Kilometres driven", 0, MAX_KM)):
        value = car[field]
        if isinstance(value, bool) or not isinstance(value, numbers.Integral):
            errors.append(f"{label} must be a whole number.")
        elif not low <= value <= high:
            errors.append(f"{label} must be between {low} and {high}. The model has no data outside this range.")

    for field in ("brand", "fuel", "transmission", "location"):
        if car[field] not in set(df[field]):
            errors.append(f"Unknown {field}: {car[field]}.")
    if car["owner"] not in OWNERS:
        errors.append(f"Unknown owner type: {car['owner']}.")

    of_model = df[(df["brand"] == car["brand"]) & (df["model"] == car["model"])]
    if of_model.empty:
        errors.append(f"No {car['brand']} model called {car['model']} in the dataset.")
    if errors:
        return errors, warnings

    if len(of_model) < 10:
        warnings.append(f"Only {len(of_model)} listing(s) of this model, so the estimate is less reliable.")
    for field in ("fuel", "transmission"):
        if car[field] not in set(of_model[field]):
            warnings.append(f"The dataset has no {car[field]} {car['model']}. Check that this combination exists.")
    if not of_model["year"].min() <= car["year"] <= of_model["year"].max():
        warnings.append(f"This model only appears for {of_model['year'].min()} to {of_model['year'].max()}.")
    return errors, warnings
