"""Load and clean the used-car dataset. See data/README.md for its origin."""
from pathlib import Path

import pandas as pd

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "used_cars.csv"
MAX_KM = 500_000  # rows above this are treated as data-entry errors

OWNERS = ["First", "Second", "Third", "Fourth & Above"]
FEATURES = ["brand", "model", "year", "km", "fuel", "transmission", "owner", "location"]

_BRAND_FIXES = {"Land": "Land Rover", "ISUZU": "Isuzu"}
_TWO_WORD_MODELS = {
    "wagon r", "grand i10", "elite i20", "swift dzire", "range rover",
    "innova crysta", "santro xing", "zen estilo", "alto k10", "alto 800",
    "etios liva", "etios cross", "santa fe", "grand punto",
    "grand vitara", "grand cherokee",
}


def split_name(name: str) -> tuple[str, str]:
    """Split a listing name such as 'Maruti Wagon R LXI CNG' into brand and model."""
    words = name.split()
    brand = _BRAND_FIXES.get(words[0], words[0])
    name = name.replace("S Cross", "S-Cross").replace("S Class", "S-Class")
    words = name.split()
    rest = words[2:] if brand == "Land Rover" else words[1:]
    if len(rest) > 1 and rest[0].lower() == "new":
        rest = rest[1:]
    if not rest:
        return brand, "Unknown"
    first_two = " ".join(rest[:2])
    if first_two.lower() in _TWO_WORD_MODELS:
        return brand, first_two.title().replace("I10", "i10").replace("I20", "i20")
    if len(rest) > 1 and rest[1].lower() in {"series", "class"}:
        return brand, f"{rest[0]} {rest[1].title()}"
    return brand, rest[0]


def load_data(path: Path = DATA_PATH) -> pd.DataFrame:
    """Return cleaned rows with the model's feature names and price in INR lakh."""
    raw = pd.read_csv(path)
    names = raw["Name"].map(split_name)
    df = pd.DataFrame({
        "brand": names.str[0],
        "model": names.str[1],
        "year": raw["Year"],
        "km": raw["Kilometers_Driven"],
        "fuel": raw["Fuel_Type"],
        "transmission": raw["Transmission"],
        "owner": raw["Owner_Type"],
        "location": raw["Location"],
        "price": raw["Price"],
    }).dropna()
    # Merge spellings that differ only by case (for example XUV500 / Xuv500).
    canonical = df.groupby([df["brand"], df["model"].str.lower()])["model"].agg(
        lambda s: s.value_counts().index[0])
    df["model"] = [canonical[(b, m.lower())] for b, m in zip(df["brand"], df["model"])]
    return df[(df["km"] <= MAX_KM) & (df["price"] > 0)].reset_index(drop=True)
