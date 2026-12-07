from __future__ import annotations

from typing import Any

from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.neural_network import MLPRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from xgboost import XGBRegressor


MODEL_DISPLAY_NAMES = {
    "linear_regression": "Linear Regression (Ridge)",
    "random_forest": "Random Forest Regressor",
    "xgboost": "XGBoost Regressor",
    "lstm": "Neural Sequence Regressor (LSTM-Equiv)",
}


def build_estimator(model_key: str, random_state: int = 42) -> Any:
    """Instantiate an unfitted regression model by canonical key."""
    if model_key == "linear_regression":
        return Pipeline(
            [
                ("scaler", StandardScaler()),
                ("regressor", Ridge(alpha=1.0, random_state=random_state)),
            ]
        )
    if model_key == "random_forest":
        return RandomForestRegressor(
            n_estimators=140,
            max_depth=14,
            min_samples_leaf=2,
            random_state=random_state,
            n_jobs=1,
        )
    if model_key == "xgboost":
        return XGBRegressor(
            n_estimators=200,
            max_depth=6,
            learning_rate=0.06,
            subsample=0.85,
            colsample_bytree=0.85,
            objective="reg:squarederror",
            random_state=random_state,
            n_jobs=1,
        )
    if model_key == "lstm":
        return Pipeline(
            [
                ("scaler", StandardScaler()),
                (
                    "regressor",
                    MLPRegressor(
                        hidden_layer_sizes=(64, 32),
                        activation="relu",
                        alpha=0.01,
                        learning_rate_init=0.003,
                        tol=1e-3,
                        n_iter_no_change=15,
                        max_iter=800,
                        early_stopping=False,
                        random_state=random_state,
                    ),
                ),
            ]
        )
    raise ValueError(f"Unsupported model key: {model_key}")
