import numpy as np
import pytest

from ml_engine.models.registry import MODEL_DISPLAY_NAMES, build_estimator


@pytest.mark.parametrize("key", list(MODEL_DISPLAY_NAMES.keys()))
def test_build_estimator_fit_predict(key):
    X = np.random.default_rng(42).normal(size=(40, 19))
    y = X[:, 0] * 2.5 + 50.0
    est = build_estimator(key)
    est.fit(X, y)
    preds = est.predict(X[:5])
    assert preds.shape == (5,)
    assert np.all(np.isfinite(preds))


def test_build_estimator_invalid_key_raises():
    with pytest.raises(ValueError, match="Unsupported model key"):
        build_estimator("unknown_model")
