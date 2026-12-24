"""Explanations, market comparisons and rule-based advice (no AI involved)."""
import pandas as pd

from .model import PriceModel


def comparables(df: pd.DataFrame, car: dict) -> pd.DataFrame:
    return df[(df["brand"] == car["brand"]) & (df["model"] == car["model"])]


def price_factors(model: PriceModel, df: pd.DataFrame, car: dict) -> list[dict]:
    """What-if analysis: change one input at a time and measure the change in estimate."""
    group = comparables(df, car)
    base = model.predict(car)[0]
    reference = {
        "year": int(group["year"].median()),
        "km": int(group["km"].median()),
        "owner": "First",
        "fuel": group["fuel"].mode()[0],
        "transmission": group["transmission"].mode()[0],
        "location": group["location"].mode()[0],
    }
    labels = {"year": "Manufacturing year", "km": "Kilometres driven", "owner": "Previous owners",
              "fuel": "Fuel type", "transmission": "Transmission", "location": "Location"}
    factors = []
    for field, typical in reference.items():
        if car[field] == typical:
            continue
        effect = base - model.predict({**car, field: typical})[0]
        factors.append({"factor": labels[field], "yours": car[field], "compared_with": typical,
                        "effect_lakh": round(effect, 2)})
    return sorted(factors, key=lambda f: abs(f["effect_lakh"]), reverse=True)


def deal_verdict(asking: float, low: float, high: float) -> str:
    if asking < low:
        return "Below the estimated range"
    if asking > high:
        return "Above the estimated range"
    return "Within the estimated range"


def recommendations(car: dict, df: pd.DataFrame, estimate: float, low: float, high: float,
                    asking: float | None = None) -> dict:
    buyer = [f"Treat ₹{low:.2f} to ₹{high:.2f} lakh as the negotiating range; start near the lower end."]
    seller = [f"List around ₹{estimate:.2f} to ₹{high:.2f} lakh if the car is in good condition."]

    if asking is not None:
        verdict = deal_verdict(asking, low, high)
        if verdict.startswith("Below"):
            buyer.insert(0, "The asking price is unusually low. Inspect carefully and check for accident or flood damage and loan dues.")
            seller.insert(0, "You may be underpricing the car. Compare a few current listings before accepting.")
        elif verdict.startswith("Above"):
            buyer.insert(0, "The asking price is high for this data. Negotiate or look at other cars.")
            seller.insert(0, "Buyers may find this expensive. Be ready to justify it with service records or lower it.")
        else:
            buyer.insert(0, "The asking price is in line with similar cars. Buy only after an inspection.")
            seller.insert(0, "The asking price is realistic for this data.")

    age_at_data = int(df["year"].max()) - car["year"]
    if car["km"] / max(age_at_data, 1) > 20_000:
        buyer.append("Usage per year is high. Check engine, clutch, suspension and tyres.")
        seller.append("Show service records to offset the high mileage.")
    if car["owner"] in ("Third", "Fourth & Above"):
        buyer.append("Several previous owners: verify the registration and transfer history.")
    if age_at_data >= 10:
        buyer.append("Older car: check local age and emission rules before buying, and budget for repairs.")
    buyer.append("Always verify the RC, insurance and service history, and take a test drive.")
    seller.append("Fix small faults and keep documents ready before showing the car.")
    return {"buyer": buyer, "seller": seller}
