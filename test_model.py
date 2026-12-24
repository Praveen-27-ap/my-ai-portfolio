from src import insights
from src.data import split_name
from src.validation import validate


def test_name_splitting():
    assert split_name("Maruti Wagon R LXI CNG") == ("Maruti", "Wagon R")
    assert split_name("Land Rover Range Rover 2.2L") == ("Land Rover", "Range Rover")
    assert split_name("Mercedes-Benz New C-Class C 220") == ("Mercedes-Benz", "C-Class")
    assert split_name("BMW 3 Series 320d") == ("BMW", "3 Series")


def test_valid_input(df, car):
    errors, _ = validate(car, df)
    assert errors == []


def test_invalid_inputs_are_rejected(df, car):
    for bad in ({"year": 2025}, {"year": 1900}, {"year": 2015.5}, {"km": -1}, {"km": 900_000},
                {"km": None}, {"fuel": "Water"}, {"owner": "Ninth"}, {"brand": "Acme"},
                {"model": "X5"}, {"location": "Atlantis"}):
        errors, _ = validate({**car, **bad}, df)
        assert errors, bad


def test_unusual_combination_warns(df, car):
    errors, warnings = validate({**car, "fuel": "Electric"}, df)
    assert not errors and warnings


def test_prediction_without_any_ai_key(model, car):
    estimate, low, high = model.predict(car)
    assert 0 < low < estimate < high
    assert 2 < estimate < 8  # plausible for a 2015 Swift in this data, in lakh


def test_newer_car_is_worth_more(model, car):
    assert model.predict({**car, "year": 2018})[0] > model.predict({**car, "year": 2010})[0]


def test_model_quality(model):
    assert model.metrics["R2"] > 0.75
    assert model.metrics["Median error (%)"] < 20


def test_insights(df, model, car):
    old = {**car, "year": 2008, "km": 200_000, "owner": "Third"}
    assert insights.price_factors(model, df, old)
    estimate, low, high = model.predict(old)
    advice = insights.recommendations(old, df, estimate, low, high, asking=high + 1)
    assert "high" in advice["buyer"][0]
    assert insights.deal_verdict(low - 1, low, high).startswith("Below")
