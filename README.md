# Raincaster

Raincaster shows current weather from WeatherAPI and a rain estimate from a Flask
API backed by the bundled scikit-learn model. The estimate is a demo, not a
validated forecast. The demo uses fixed values for unavailable training features
(including winds at specific times) and estimates daily minimum/maximum
temperatures from the current temperature. It does not treat these as observations.

## Run locally

Requirements: Node.js 22 or 24 and Python 3.11. The model was serialized with
scikit-learn 1.2.2, so use the requirements below rather than upgrading
scikit-learn independently of the model.

```sh
npm ci
cp .env.example .env.local
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r src/API/requirements.txt
npm run flask
```

Set `WEATHER_API_KEY` in `.env.local` using your own WeatherAPI key; it is read
only by the Next.js server. In a second terminal run `npm run dev` and open
<http://localhost:3000>. The frontend uses `http://127.0.0.1:5000/predict` locally.
If Flask runs elsewhere, set `NEXT_PUBLIC_PREDICTION_URL` to its browser-reachable
`/predict` URL before building the frontend. Do not put secrets in
`NEXT_PUBLIC_` variables. The weather proxy is for local development; put an
authenticated or rate-limited gateway in front of it before exposing it publicly.

## Verify

```sh
npm run lint    # TypeScript check
npm run build
python -m unittest discover -s src/API -p 'test_*.py' -v
```

The backend regression exercises `POST /predict` without using external services
or running the trained model. The response is `{"prediction":"Yes"}` or
`{"prediction":"No"}`; invalid requests return HTTP 400.

<img width="2492" height="1350" alt="Raincaster screenshot" src="https://github.com/user-attachments/assets/16f2cf01-9e88-4808-b051-034b93ee2fae" />
