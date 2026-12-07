from ml_engine.sample_data import generate_sample_energy_dataset


def test_sample_generator_multi_meter_and_non_negative():
    df = generate_sample_energy_dataset(days=10, seed=123)
    assert set(df["meter_id"].unique()) == {"MTR-HQ-01", "MTR-LAB-02"}
    assert len(df) == 10 * 24 * 2
    assert (df["consumption_kwh"] > 0).all()
    assert set(["timestamp", "meter_id", "consumption_kwh", "temperature", "humidity"]).issubset(
        df.columns
    )
