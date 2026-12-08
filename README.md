# Raincaster

Raincaster is a full-stack weather dashboard. It shows current conditions for a
searched city or your device's location, alongside a **Yes / No** rain estimate
from a bundled scikit-learn model.

<img width="2492" height="1350" alt="Raincaster screenshot" src="https://github.com/user-attachments/assets/16f2cf01-9e88-4808-b051-034b93ee2fae" />

## How it works

- **Web:** Next.js 16, React 19, TypeScript, and Tailwind CSS. A server route
  fetches current conditions from WeatherAPI; the API key stays on the server.
- **Prediction:** Flask accepts weather readings at `POST /predict`, maps them
  to the model's feature order, and returns a JSON prediction.

The rain estimate is a demo, not a validated forecast. The app approximates the
daily temperature range from the current reading. The model uses fixed values
for unavailable measurements, including gusts and time-specific winds.

## Run locally

Use Node.js 22 or 24 and Python 3.11. Keep scikit-learn at the version in the
requirements file (1.2.2) to load the bundled model.

```sh
npm ci
cp .env.example .env.local
```

Set `WEATHER_API_KEY` in `.env.local` using your own WeatherAPI key. Then start
the prediction API in one terminal:

```sh
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r src/API/requirements.txt
npm run flask
```

In a second terminal, run `npm run dev` and open <http://localhost:3000>.

The frontend defaults to `http://127.0.0.1:5000/predict`. Set
`NEXT_PUBLIC_PREDICTION_URL` before building if the browser needs to reach Flask
elsewhere. Never put secrets in `NEXT_PUBLIC_` variables. Before exposing the
weather proxy publicly, put it behind an authenticated or rate-limited gateway.

## Verify

```sh
npm run lint    # Generate Next.js route types and run the TypeScript check
npm run build
python -m unittest discover -s src/API -p 'test_*.py' -v
```

The Flask tests use a mock model to check feature mapping and invalid input.
The local smoke test also exercised the built web app with synthetic weather
and called Flask with the bundled model. Neither check measures forecast accuracy.
