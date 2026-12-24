"""Price regression. This module has no dependency on any AI provider."""
from dataclasses import dataclass

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.inspection import permutation_importance
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import KFold, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from .data import FEATURES

CATEGORICAL = ["brand", "model", "fuel", "transmission", "owner", "location"]
SEED = 42


def _pipeline(estimator) -> Pipeline:
    encode = ColumnTransformer(
        [("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL)],
        remainder="passthrough",
    )
    return Pipeline([("encode", encode), ("model", estimator)])


def _forest() -> RandomForestRegressor:
    return RandomForestRegressor(n_estimators=200, min_samples_leaf=2, random_state=SEED, n_jobs=-1)


CANDIDATES = {"Ridge regression": lambda: Ridge(alpha=1.0), "Random forest": _forest}


@dataclass
class PriceModel:
    pipeline: Pipeline
    name: str
    metrics: dict          # measured on a 20% hold-out set
    comparison: dict       # cross-validated MAE per candidate, on the other 80%
    error_band: float      # 80th percentile of |log error| on the hold-out set
    importance: pd.Series  # permutation importance on the hold-out set

    def predict(self, car: dict) -> tuple[float, float, float]:
        """Return (estimate, low, high) in INR lakh."""
        log_price = float(self.pipeline.predict(pd.DataFrame([car])[FEATURES])[0])
        return tuple(float(np.expm1(log_price + d)) for d in (0.0, -self.error_band, self.error_band))


def train(df: pd.DataFrame) -> PriceModel:
    """Pick the candidate with the lowest cross-validated error, then test it once."""
    X, y = df[FEATURES], np.log1p(df["price"])
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=SEED)

    comparison = {}
    folds = KFold(n_splits=5, shuffle=True, random_state=SEED)
    for name, make in CANDIDATES.items():
        errors = []
        for fit_idx, val_idx in folds.split(X_train):
            p = _pipeline(make()).fit(X_train.iloc[fit_idx], y_train.iloc[fit_idx])
            pred = np.expm1(p.predict(X_train.iloc[val_idx]))
            errors.append(mean_absolute_error(np.expm1(y_train.iloc[val_idx]), pred))
        comparison[name] = float(np.mean(errors))

    best = min(comparison, key=comparison.get)
    pipeline = _pipeline(CANDIDATES[best]()).fit(X_train, y_train)

    log_pred = pipeline.predict(X_test)
    actual, pred = np.expm1(y_test), np.expm1(log_pred)
    metrics = {
        "MAE (lakh)": float(mean_absolute_error(actual, pred)),
        "Median error (%)": float(np.median(np.abs(pred - actual) / actual) * 100),
        "R2": float(r2_score(actual, pred)),
        "Test rows": int(len(y_test)),
    }
    imp = permutation_importance(pipeline, X_test, y_test, n_repeats=5, random_state=SEED)
    return PriceModel(
        pipeline=pipeline, name=best, metrics=metrics, comparison=comparison,
        error_band=float(np.quantile(np.abs(log_pred - y_test), 0.8)),
        importance=pd.Series(imp.importances_mean, index=FEATURES).sort_values(ascending=False),
    )
