"use client";
import { ILocation, IWeather } from "@/interface/interface";
import axios from "axios";
import { motion } from "framer-motion";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

const styling1 = {
  backgroundImage: `url('/weatherCard.jpg')`,
  backgroundRepeat: "no-repeat",
  backgroundPosition: "center",
  backgroundSize: "cover",
};

const recentSearch = [
  "Hai Phong",
  "Ha Noi",
  "Ho Chi Minh City",
  "Da Nang",
  "Bac Ninh",
  "Cao Bang",
  "Ha Nam",
  "Nghe An",
];

type Prediction = "loading" | "unavailable" | "Yes" | "No";
type WeatherResult = { location: ILocation; current: IWeather };

export default function Home() {
  const [searchedText, setSearchedText] = useState("");
  const [weather, setWeather] = useState<WeatherResult | null>(null);
  const [rainPrediction, setRainPrediction] = useState<Prediction>("loading");
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState("");
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");
  const lastQuery = useRef("Hai Phong");
  const latestRequest = useRef(0);
  const latestLocationAction = useRef(0);

  const requestPrediction = useCallback(async (current: IWeather, requestId: number) => {
    setRainPrediction("loading");
    const predictionUrl = process.env.NEXT_PUBLIC_PREDICTION_URL?.trim()
      || "http://127.0.0.1:5000/predict";
    try {
      const response = await axios.post<{ prediction?: string }>(predictionUrl, {
        min_temp: current.temp_c - 5,
        max_temp: current.temp_c + 5,
        humidity: current.humidity,
        pressure: current.pressure_mb,
        wind: current.wind_kph,
      }, { timeout: 5000 });
      if (requestId !== latestRequest.current) return;
      const prediction = response.data?.prediction;
      setRainPrediction(prediction === "Yes" || prediction === "No" ? prediction : "unavailable");
    } catch {
      if (requestId === latestRequest.current) setRainPrediction("unavailable");
    }
  }, []);

  const loadWeather = useCallback(async (location: string) => {
    const query = location.trim();
    if (!query) return;

    const requestId = ++latestRequest.current;
    latestLocationAction.current += 1;
    lastQuery.current = query;
    setLocationLoading(false);
    setLocationError("");
    setWeatherError("");
    setWeatherLoading(true);

    let result: WeatherResult;
    try {
      const response = await axios.get<WeatherResult>("/api/weather", {
        params: { q: query },
        timeout: 7000,
      });
      if (requestId !== latestRequest.current) return;
      result = response.data;
    } catch (error) {
      if (requestId !== latestRequest.current) return;
      const message = axios.isAxiosError<{ error?: string }>(error)
        ? error.response?.data?.error
        : undefined;
      setWeatherError(message ?? "Unable to load weather. Try again.");
      setWeatherLoading(false);
      setRainPrediction((previous) => previous === "loading" ? "unavailable" : previous);
      return;
    }

    setWeather(result);
    setWeatherLoading(false);
    void requestPrediction(result.current, requestId);
  }, [requestPrediction]);

  useEffect(() => {
    void loadWeather("Hai Phong");
    return () => {
      latestRequest.current += 1;
      latestLocationAction.current += 1;
    };
  }, [loadWeather]);

  const getUserCoordinates = () => {
    if (!navigator.geolocation) {
      setLocationError("Location is not available in this browser. Search for a city instead.");
      return;
    }

    const actionId = ++latestLocationAction.current;
    setLocationError("");
    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (actionId !== latestLocationAction.current) return;
        void loadWeather(`${coords.latitude},${coords.longitude}`);
      },
      () => {
        if (actionId !== latestLocationAction.current) return;
        setLocationLoading(false);
        setLocationError("Unable to get your location. Search for a city instead.");
      },
      { timeout: 8000, maximumAge: 60000 },
    );
  };

  const weatherDetails = weather?.current;
  const locationDetails = weather?.location;

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-gradient-to-tl bg-opacity-80 bg-orange-600 from-gray-500 py-8">
      <h1 className="sr-only">Raincaster weather dashboard</h1>
      <div
        className="flex w-11/12 max-w-6xl flex-col rounded-2xl lg:flex-row"
        style={styling1}
      >
        {weatherDetails && locationDetails ? (
          <section aria-label="Current weather" className="relative mx-auto w-full p-3 lg:min-h-[560px] lg:w-4/6">
            <div className="my-4 p-1 lg:my-7 lg:ml-16">
              <Image
                src={`https:${weatherDetails?.condition?.icon}`}
                width={150}
                height={150}
                alt=""
              />
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="lg:absolute lg:bottom-10 lg:left-0 lg:right-0 text-center flex lg:flex-row flex-col lg:justify-center justify-between items-center lg:gap-10 gap-3"
            >
              <p className="lg:text-8xl text-5xl font-sans font-semibold text-gray-100 flex items-center">
                {Math.round(weatherDetails.temp_c)}{" "}
                <sup className="lg:text-5xl text-2xl">o </sup>
                <span className="lg:text-7xl text-4xl"> C</span>
              </p>
              <div className="lg:w-[30%] w-full">
                <p className="lg:text-4xl text-xl text-gray-100">
                  {locationDetails.country}
                </p>
                <p className="text-gray-100 lg:text-sm text-xs">
                  <span className="font-semibold text-md">
                    {locationDetails.name}{" "}
                  </span>
                  {locationDetails.localtime}
                </p>
              </div>
              <div className="text-md text-gray-200">
                <p className="lg:text-lg text-sm text-gray-100">
                  {weatherDetails.condition.text}
                </p>
                <small className="flex flex-col">
                  <span>Humidity: {weatherDetails.humidity}%</span>
                  <span>Wind: {weatherDetails.wind_kph} km/h</span>
                </small>
                <p className="text-gray-100 lg:text-lg text-sm" role="status">
                  Rain estimate:{" "}
                  <span id="prediction-result">
                    {rainPrediction === "loading" ? "Loading…" : rainPrediction === "unavailable" ? "Unavailable" : rainPrediction}
                  </span>
                </p>
                {rainPrediction === "unavailable" && (
                  <button
                    type="button"
                    onClick={() => void requestPrediction(weatherDetails, latestRequest.current)}
                    disabled={weatherLoading}
                    className="mt-2 rounded bg-slate-900 px-2 py-1 text-sm text-white underline disabled:opacity-60"
                  >
                    Retry rain estimate
                  </button>
                )}
              </div>
            </motion.div>
          </section>
        ) : (
          <section aria-label="Current weather" className="w-full p-6 text-white lg:w-4/6">
            <p>{weatherLoading ? "Fetching current conditions…" : "Choose a city to see its current weather."}</p>
          </section>
        )}

        <div className="flex-grow rounded-2xl bg-slate-700/90 p-4">
          <form onSubmit={(event) => {
            event.preventDefault();
            void loadWeather(searchedText);
          }} role="search" className="p-2">
            <label htmlFor="weather-search" className="mb-1 block text-sm font-medium text-white">
              City or coordinates
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="weather-search"
                value={searchedText}
                type="search"
                maxLength={120}
                onChange={(event) => setSearchedText(event.target.value)}
                className="min-w-0 flex-grow rounded-md border border-gray-100 bg-transparent px-2 py-1 text-gray-100"
                placeholder="e.g. Hà Nội"
              />
              <button type="submit" className="rounded bg-white px-3 py-1 text-amber-800">
                Search
              </button>
              <button
                type="button"
                onClick={getUserCoordinates}
                disabled={locationLoading}
                className="rounded-md bg-orange-700 px-3 py-1 text-white hover:bg-orange-800 disabled:opacity-60"
              >
                Use my location
              </button>
            </div>
            {weatherLoading && <p role="status" className="mt-2 text-sm text-white">Loading weather…</p>}
            {locationLoading && <p role="status" className="mt-2 text-sm text-white">Finding your location…</p>}
            {weatherError && (
              <div role="alert" className="mt-2 text-sm text-white">
                {weatherError}{" "}
                <button type="button" className="underline" onClick={() => void loadWeather(lastQuery.current)}>
                  Retry weather
                </button>
              </div>
            )}
            {locationError && <p role="alert" className="mt-2 text-sm text-white">{locationError}</p>}
          </form>

          <div className="my-4 p-2">
            <h2 className="font-medium text-white">Suggested cities</h2>
            <ul className="my-3 flex flex-col gap-2">
              {recentSearch.map((place) => (
                <li key={place}>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchedText(place);
                      void loadWeather(place);
                    }}
                    className="w-full rounded bg-slate-800 px-3 py-1 text-left text-gray-100 hover:bg-gray-100 hover:text-amber-800"
                  >
                    {place}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}
