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

export default function Home() {
  const [searchedText, setSearchedText] = useState<string>("");
  const [weatherDetails, setWeatherDetails] = useState<IWeather>({} as IWeather);
  const [locationDetails, setLocationDetails] = useState<ILocation>({} as ILocation);
  const [rainPrediction, setRainPrediction] = useState<string>("Loading...");

  const [weatherError, setWeatherError] = useState("");
  const latestRequest = useRef(0);

  const loadWeather = useCallback(async (location: string) => {
    const query = location.trim();
    if (!query) return;

    const requestId = ++latestRequest.current;
    setWeatherError("");
    setRainPrediction("Loading...");

    let current: IWeather;
    try {
      const response = await axios.get<{ location: ILocation; current: IWeather }>("/api/weather", {
        params: { q: query },
        timeout: 7000,
      });
      if (requestId !== latestRequest.current) return;
      current = response.data.current;
      setLocationDetails(response.data.location);
      setWeatherDetails(current);
      setSearchedText("");
    } catch (error) {
      if (requestId !== latestRequest.current) return;
      const message = axios.isAxiosError<{ error?: string }>(error)
        ? error.response?.data?.error
        : undefined;
      setWeatherError(message ?? "Unable to load weather. Try again.");
      setRainPrediction("Unavailable");
      return;
    }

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
      setRainPrediction(prediction === "Yes" || prediction === "No" ? prediction : "Unavailable");
    } catch {
      if (requestId === latestRequest.current) setRainPrediction("Unavailable");
    }
  }, []);

  useEffect(() => {
    void loadWeather("Hai Phong");
    return () => { latestRequest.current += 1; };
  }, [loadWeather]);

  const getUserCoordinates = () => {
    if (!navigator.geolocation) {
      setWeatherError("Location is not available in this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { void loadWeather(`${coords.latitude},${coords.longitude}`); },
      () => setWeatherError("Unable to get your location. Search for a city instead."),
    );
  };

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center relative bg-gradient-to-tl bg-opacity-80 bg-orange-600 from-gray-500">
      {weatherError && (
        <p role="alert" className="my-2 rounded bg-slate-800 px-4 py-2 text-white">
          {weatherError}
          {!weatherDetails?.condition && (
            <button type="button" className="ml-3 underline" onClick={() => void loadWeather("Hai Phong")}>
              Try again
            </button>
          )}
        </p>
      )}
      {weatherDetails?.condition && (
        <div
          className="flex lg:w-7/8 w-11/12 mx-auto rounded-tl-2xl lg:flex-row flex-col rounded-br-2xl"
          style={styling1}
        >
          <div className="lg:w-4/6 w-4/5 lg:relative bg-opacity-50 mx-auto lg:h-[560px] h-300px lg:p-0 p-3">
            <div className=" p-1 lg:my-7 my-4 ml-16">
              <Image
                src={`https:${weatherDetails?.condition?.icon}`}
                width={150}
                height={150}
                alt="Weather icon"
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
              <div className="text-md text-gray-200 lg:block hidden">
                <p className="lg:text-lg text-sm text-gray-100">
                  {weatherDetails?.condition?.text}
                </p>
                <small className="flex flex-col">
                  <span>Humidity: {weatherDetails.humidity}%</span>
                  <span>Wind:{weatherDetails.wind_kph} km/h</span>
                </small>
                <p id="prediction" className="text-gray-100 lg:text-lg text-sm">
                  Rain Prediction: <span id="result">{rainPrediction}</span>
                </p>
              </div>
            </motion.div>
          </div>

          <div className="flex-grow bg-opacity-70 bg-slate-600 rounded-br-2xl p-4 relative">
            <div className="w-full p-2 flex items-center">
              <input
                value={searchedText}
                type="text"
                onChange={(event) => setSearchedText(event.target.value)}
                className="text-gray-100 flex-grow bg-transparent border rounded-md px-2 py-1 border-gray-100"
                placeholder="Search here"
              />
              <button
                onClick={() => void loadWeather(searchedText)}
                className="py-1 px-4 ml-2 bg-white text-amber-600 rounded"
              >
                Search
              </button>
              <button
                onClick={getUserCoordinates}
                className="py-1 px-4 ml-2 bg-orange-500 text-white rounded-md hover:bg-orange-600 transition duration-300"
              >
                Location
              </button>
            </div>

            <div className="my-4 p-2">
              <p className="font-light text-white">Recent search</p>
              <hr />
              <div className="my-3  flex flex-col gap-2">
                {recentSearch.map((place: string) => (
                  <p
                    onClick={() => void loadWeather(place)}
                    key={place}
                    className="cursor-pointer text-gray-100 bg-gray-700 bg-opacity-40 px-3 py-1 rounded hover:bg-gray-200 hover:text-amber-700 hover:scale-105 duration-300"
                  >
                    {place}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
