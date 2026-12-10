"""Residual diagnostics boundary test #14."""

import numpy as np
import pytest
from ml_engine.evaluation.diagnostics import compute_residual_diagnostics

def test_diagnostics_empty_raises_14() -> None:
    with pytest.raises(ValueError):
        compute_residual_diagnostics([], np.array([]), np.array([]))
