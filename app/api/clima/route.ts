import { NextResponse } from "next/server";

interface ClimaCache {
  timestamp: number;
  data: {
    temperaturaC: number;
    sensacionC: number;
    vientoKmh: number;
    rafagasKmh: number;
    codigoClima: number;
    esDeDia: boolean;
    condicionEs: string;
    condicionEn: string;
    recomendacionEs: string;
    recomendacionEn: string;
    actualizado: string;
  };
}

const USHUAIA_LAT = -54.8019;
const USHUAIA_LNG = -68.303;
const CACHE_TTL_MS = 15 * 60 * 1000;

let climaCache: ClimaCache | null = null;

function describeWeatherCode(code: number): { es: string; en: string } {
  if (code === 0) return { es: "Despejado", en: "Clear sky" };
  if (code <= 3) return { es: "Parcialmente nublado", en: "Partly cloudy" };
  if (code === 45 || code === 48) return { es: "Niebla", en: "Foggy" };
  if (code >= 51 && code <= 67) return { es: "Llovizna / lluvia", en: "Rain / drizzle" };
  if (code >= 71 && code <= 77) return { es: "Nieve", en: "Snow" };
  if (code >= 80 && code <= 82) return { es: "Chaparrones", en: "Rain showers" };
  if (code >= 85 && code <= 86) return { es: "Nevadas aisladas", en: "Snow showers" };
  if (code >= 95) return { es: "Tormenta", en: "Thunderstorm" };
  return { es: "Variable patagónico", en: "Changeable Patagonian weather" };
}

function buildCyclingAdvice(tempC: number, windKmh: number, code: number): { es: string; en: string } {
  if (windKmh >= 45) {
    return {
      es: "Viento fuerte en costa: ideal senderos protegidos en bosque.",
      en: "Strong coastal winds: forested trails are recommended.",
    };
  }
  if (code >= 71 && code <= 86) {
    return {
      es: "Nieve/aguanieve: consultar cubiertas y estado de senderos de altura.",
      en: "Snow/sleet: check trail status before climbing.",
    };
  }
  if (code >= 51 && code <= 82) {
    return {
      es: "Llevar campera impermeable; suelo húmedo en senderos.",
      en: "Bring a waterproof jacket; wet trail surfaces.",
    };
  }
  if (tempC <= 4) {
    return {
      es: "Día frío: usar guantes térmicos y primera capa.",
      en: "Chilly conditions: pack thermal gloves and base layer.",
    };
  }
  return {
    es: "Buenas condiciones para pedalear por Ushuaia.",
    en: "Good riding conditions across Ushuaia.",
  };
}

/** GET /api/clima — Clima actual de Ushuaia via Open-Meteo (cache 15 min) */
export async function GET() {
  const now = Date.now();
  if (climaCache && now - climaCache.timestamp < CACHE_TTL_MS) {
    return NextResponse.json(climaCache.data);
  }

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${USHUAIA_LAT}&longitude=${USHUAIA_LNG}` +
      `&current=temperature_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_gusts_10m` +
      `&timezone=America%2FArgentina%2FUshuaia`;

    const res = await fetch(url, { next: { revalidate: 900 } });
    if (!res.ok) {
      throw new Error(`Open-Meteo status ${res.status}`);
    }

    const json = await res.json();
    const current = json.current || {};
    const temp = Math.round(Number(current.temperature_2m ?? 6));
    const sensacion = Math.round(Number(current.apparent_temperature ?? temp));
    const viento = Math.round(Number(current.wind_speed_10m ?? 18));
    const rafagas = Math.round(Number(current.wind_gusts_10m ?? viento));
    const codigo = Number(current.weather_code ?? 2);
    const desc = describeWeatherCode(codigo);
    const advice = buildCyclingAdvice(temp, viento, codigo);

    const payload = {
      temperaturaC: temp,
      sensacionC: sensacion,
      vientoKmh: viento,
      rafagasKmh: rafagas,
      codigoClima: codigo,
      esDeDia: Boolean(current.is_day ?? 1),
      condicionEs: desc.es,
      condicionEn: desc.en,
      recomendacionEs: advice.es,
      recomendacionEn: advice.en,
      actualizado: new Date().toISOString(),
    };

    climaCache = { timestamp: now, data: payload };
    return NextResponse.json(payload);
  } catch {
    if (climaCache) {
      return NextResponse.json(climaCache.data);
    }
    return NextResponse.json({
      temperaturaC: 6,
      sensacionC: 3,
      vientoKmh: 20,
      rafagasKmh: 30,
      codigoClima: 2,
      esDeDia: true,
      condicionEs: "Clima fueguino variable",
      condicionEn: "Variable Fuegian weather",
      recomendacionEs: "Llevar rompeviento y capas térmicas.",
      recomendacionEn: "Bring windproof shell and warm layers.",
      actualizado: new Date().toISOString(),
      fallback: true,
    });
  }
}
