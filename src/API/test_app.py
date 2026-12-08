import importlib.util
from pathlib import Path
import unittest
from unittest.mock import Mock, patch


class PredictRouteTest(unittest.TestCase):
    def test_weather_values_reach_the_trained_feature_columns(self):
        model = Mock()
        model.predict.return_value = [1]
        spec = importlib.util.spec_from_file_location(
            "raincaster_api_under_test", Path(__file__).with_name("app.py")
        )
        api = importlib.util.module_from_spec(spec)
        with patch("joblib.load", return_value=model):
            spec.loader.exec_module(api)

        response = api.app.test_client().post(
            "/predict",
            json={
                "min_temp": 14.25,
                "max_temp": 32.75,
                "wind": 61.5,
                "humidity": 73,
                "pressure": 1008.4,
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"prediction": "Yes"})
        model.predict.assert_called_once()
        features = model.predict.call_args.args[0]
        self.assertEqual(features.shape, (1, 66))
        self.assertEqual(features[0, 0], 14.25)  # MinTemp
        self.assertEqual(features[0, 1], 32.75)  # MaxTemp
        self.assertEqual(features[0, 8:10].tolist(), [73, 73])  # Humidity9am/3pm
        self.assertEqual(features[0, 10:12].tolist(), [1008.4, 1008.4])  # Pressure9am/3pm
        # The request gives one wind reading, not a gust or time-specific wind.
        self.assertEqual(features[0, 5:8].tolist(), [41, 17, 20])

    def test_invalid_json_and_readings_return_bad_request(self):
        model = Mock()
        spec = importlib.util.spec_from_file_location(
            "raincaster_api_under_test", Path(__file__).with_name("app.py")
        )
        api = importlib.util.module_from_spec(spec)
        with patch("joblib.load", return_value=model):
            spec.loader.exec_module(api)

        client = api.app.test_client()
        self.assertEqual(client.post("/predict", data="{").status_code, 400)
        self.assertEqual(client.post("/predict", json=[]).status_code, 400)
        self.assertEqual(client.post("/predict", json={}).status_code, 400)

        sample = {"min_temp": 14, "max_temp": 32, "wind": 61, "humidity": 73, "pressure": 1008}
        for value in ("73", True, float("inf"), 10**400):
            with self.subTest(value=value):
                response = client.post("/predict", json={**sample, "humidity": value})
                self.assertEqual(response.status_code, 400)
                self.assertIn("humidity", response.get_json()["error"])
        model.predict.assert_not_called()
