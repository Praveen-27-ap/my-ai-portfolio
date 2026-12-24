"""AI-27 Used Car Price Insight Assistant. Run with: streamlit run app.py"""
import pandas as pd
import streamlit as st
from dotenv import load_dotenv
from pathlib import Path

from src import insights
from src.ai.assistant import NOT_CONFIGURED, answer
from src.ai.providers import AIError, get_provider
from src.data import OWNERS, load_data
from src.model import train
from src.validation import validate

load_dotenv(Path(__file__).with_name(".env"))
st.set_page_config(page_title="AI-27 Used Car Price Insight Assistant", page_icon="🚗", layout="wide")


@st.cache_data
def get_data():
    return load_data()


@st.cache_resource(show_spinner="Training the price model (first run only)...")
def get_model():
    return train(get_data())


st.title("🚗 AI-27: Used Car Price Insight Assistant")
st.caption("Estimates come from Indian listings with model years up to 2019. "
           "They show patterns in that data and are **not current market prices**.")

try:
    df = get_data()
    model = get_model()
except Exception as exc:  # the app cannot work without data, so explain and stop
    st.error(f"Could not load the dataset or train the model: {type(exc).__name__}: {exc}")
    st.stop()


def options(column: str) -> list:
    return sorted(df[column].unique())


with st.sidebar:
    st.header("Car details")
    brand = st.selectbox("Brand", options("brand"), index=options("brand").index("Maruti"))
    models = sorted(df.loc[df["brand"] == brand, "model"].unique())
    car_model = st.selectbox("Model", models, index=models.index("Swift") if "Swift" in models else 0)
    year = st.number_input("Manufacturing year", int(df["year"].min()), int(df["year"].max()), 2015, key="year")
    km = st.number_input("Kilometres driven", 0, 500_000, 50_000, step=1_000, key="km")
    fuel = st.selectbox("Fuel type", options("fuel"), index=options("fuel").index("Petrol"))
    transmission = st.selectbox("Transmission", options("transmission"), index=options("transmission").index("Manual"))
    owner = st.selectbox("Owner number (current)", OWNERS)
    location = st.selectbox("Location", options("location"), index=options("location").index("Chennai"))
    asking = st.number_input("Asking price in ₹ lakh (optional, 0 = none)", 0.0, 500.0, 0.0, step=0.1, key="asking")
    submitted = st.button("Estimate price", type="primary")

car = {"brand": brand, "model": car_model, "year": year, "km": km, "fuel": fuel,
       "transmission": transmission, "owner": owner, "location": location}

if submitted:
    errors, warnings = validate(car, df)
    if errors:
        st.session_state.pop("result", None)
        for e in errors:
            st.error(e)
    else:
        try:
            estimate, low, high = model.predict(car)
            st.session_state.result = {
                "car": car, "estimate": estimate, "low": low, "high": high,
                "asking": asking or None, "warnings": warnings,
                "factors": insights.price_factors(model, df, car),
                "advice": insights.recommendations(car, df, estimate, low, high, asking or None),
            }
        except Exception as exc:
            st.session_state.pop("result", None)
            st.error(f"Prediction failed: {type(exc).__name__}. Please check the inputs.")

result = st.session_state.get("result")
estimate_tab, insight_tab, chat_tab, about_tab = st.tabs(
    ["Estimate", "Market insights", "AI assistant", "About the model"])

with estimate_tab:
    if not result:
        st.info("Enter the car details on the left and press **Estimate price**.")
    else:
        c = result["car"]
        st.subheader(f"{c['year']} {c['brand']} {c['model']} ({c['fuel']}, {c['transmission']}), {c['location']}")
        for w in result["warnings"]:
            st.warning(w)
        left, right = st.columns(2)
        left.metric("Estimated price", f"₹ {result['estimate']:.2f} lakh")
        right.metric("Likely range", f"₹ {result['low']:.2f} to {result['high']:.2f} lakh")
        st.caption("The range covers the error seen on about 80% of test listings.")
        if result["asking"]:
            st.info(f"Asking price ₹ {result['asking']:.2f} lakh: "
                    f"**{insights.deal_verdict(result['asking'], result['low'], result['high'])}**")

        st.markdown("#### What is influencing this price")
        if result["factors"]:
            for f in result["factors"]:
                direction = "adds" if f["effect_lakh"] > 0 else "removes"
                if abs(f["effect_lakh"]) < 0.01:
                    st.write(f"- **{f['factor']}** ({f['yours']}): almost no effect compared with {f['compared_with']}")
                else:
                    st.write(f"- **{f['factor']}** ({f['yours']}) {direction} about ₹ {abs(f['effect_lakh']):.2f} lakh "
                             f"compared with {f['compared_with']}")
            st.caption("Each line changes one input and re-runs the model. The effects do not add up exactly.")
        else:
            st.write("Your inputs match the typical values for this model.")

        buyer, seller = st.columns(2)
        buyer.markdown("#### 🛒 If you are buying")
        for tip in result["advice"]["buyer"]:
            buyer.write(f"- {tip}")
        seller.markdown("#### 💰 If you are selling")
        for tip in result["advice"]["seller"]:
            seller.write(f"- {tip}")

with insight_tab:
    group = insights.comparables(df, car)
    st.markdown(f"#### {brand} {car_model} in this dataset")
    a, b, c_ = st.columns(3)
    a.metric("Listings", len(group))
    b.metric("Median price", f"₹ {group['price'].median():.2f} lakh")
    c_.metric("Price range", f"₹ {group['price'].min():.2f} to {group['price'].max():.2f} lakh")
    st.markdown("**Median price by manufacturing year (₹ lakh)**")
    st.bar_chart(group.groupby("year")["price"].median().rename(index=str))
    st.markdown("**Median price by city (₹ lakh)**")
    st.bar_chart(group.groupby("location")["price"].median())

with chat_tab:
    try:
        provider = get_provider()
        config_error = None
    except AIError as exc:
        provider, config_error = None, str(exc)

    if config_error:
        st.error(f"AI provider settings are incomplete: {config_error}")
    elif provider is None:
        st.info(NOT_CONFIGURED)
    else:
        st.caption(f"Configured: {provider.describe()}. Your question and the car details are sent to this service.")

    history = st.session_state.setdefault("history", [])
    for message in history:
        st.chat_message(message["role"]).write(message["content"])
    question = st.chat_input("Ask about buying or selling this car", disabled=provider is None, max_chars=1000)
    if question and provider:
        st.chat_message("user").write(question)
        facts = None
        if result:
            facts = {k: result[k] for k in ("car", "estimate", "low", "high", "asking", "factors")}
        try:
            with st.spinner("Asking the AI service..."):
                reply = answer(provider, [*history, {"role": "user", "content": question}], facts)
        except AIError as exc:
            st.error(f"No AI answer: {exc}")
        else:
            st.chat_message("assistant").write(reply)
            history.extend([{"role": "user", "content": question}, {"role": "assistant", "content": reply}])

with about_tab:
    st.markdown(f"**Model used:** {model.name}, trained on {len(df) - model.metrics['Test rows']:,} listings.")
    st.markdown("**Hold-out test results**")
    st.table(pd.DataFrame({"Value": {k: f"{v:.2f}" if isinstance(v, float) else str(v)
                                     for k, v in model.metrics.items()}}))
    st.markdown("**Model selection (5-fold cross-validated MAE, ₹ lakh)**")
    st.table(pd.DataFrame({"MAE": {k: f"{v:.2f}" for k, v in model.comparison.items()}}))
    st.markdown("**Which inputs matter most (permutation importance)**")
    st.bar_chart(model.importance)
