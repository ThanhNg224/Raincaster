import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const location = new URL(request.url).searchParams.get("q")?.trim();
  if (!location || location.length > 120) {
    return NextResponse.json({ error: "Enter a valid location." }, { status: 400 });
  }

  const key = process.env.WEATHER_API_KEY?.trim();
  if (!key) {
    return NextResponse.json({ error: "Weather service is not configured." }, { status: 503 });
  }

  const url = new URL("https://api.weatherapi.com/v1/current.json");
  url.search = new URLSearchParams({ key, q: location, aqi: "no" }).toString();

  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (response.status === 400) {
      return NextResponse.json({ error: "Location not found." }, { status: 404 });
    }
    if (response.ok) {
      const data = await response.json();
      if (data?.location && data?.current) {
        return NextResponse.json({ location: data.location, current: data.current });
      }
    }
  } catch {
    // Do not forward errors containing the upstream URL or API key.
  }

  return NextResponse.json({ error: "Weather service is unavailable." }, { status: 502 });
}
