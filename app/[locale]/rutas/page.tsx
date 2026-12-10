"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useLocale } from "next-intl";
import {
  MapPin,
  Clock,
  Mountain,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Wind,
  Thermometer,
  ChevronLeft,
} from "lucide-react";
import { RutaItem } from "@/types/ruta";

const RouteLiveMap = dynamic(() => import("@/components/RouteLiveMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[480px] sm:h-[560px] rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 text-sm">
      Cargando mapa interactivo...
    </div>
  ),
});

interface ClimaData {
  temperaturaC: number;
  vientoKmh: number;
  condicionEs: string;
  condicionEn: string;
  recomendacionEs: string;
  recomendacionEn: string;
}

export default function RutasExplorerPage() {
  const locale = useLocale();
  const isEn = locale === "en";

  const [rutas, setRutas] = useState<RutaItem[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string | undefined>(undefined);
  const [whatsappNumero, setWhatsappNumero] = useState("5492901655210");
  const [clima, setClima] = useState<ClimaData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [rutasRes, cfgRes, climaRes] = await Promise.all([
          fetch("/api/rutas"),
          fetch("/api/admin/config"),
          fetch("/api/clima"),
        ]);
        if (rutasRes.ok) {
          const data: RutaItem[] = await rutasRes.json();
          setRutas(data);
          if (data.length > 0) setSelectedSlug(data[0].slug);
          try {
            localStorage.setItem(
              "ushuaia_offline_routes_v1",
              JSON.stringify({ savedAt: new Date().toISOString(), rutas: data })
            );
          } catch {}
        } else {
          const cached = localStorage.getItem("ushuaia_offline_routes_v1");
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed.rutas)) {
              setRutas(parsed.rutas);
              if (parsed.rutas[0]) setSelectedSlug(parsed.rutas[0].slug);
            }
          }
        }
        if (cfgRes.ok) {
          const cfg = await cfgRes.json();
          if (cfg.whatsappNumero) setWhatsappNumero(cfg.whatsappNumero);
        }
        if (climaRes.ok) {
          setClima(await climaRes.json());
        }
      } catch {
        try {
          const cached = localStorage.getItem("ushuaia_offline_routes_v1");
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed.rutas)) setRutas(parsed.rutas);
          }
        } catch {}
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const statusBadge = (estado: RutaItem["estado"]) => {
    if (estado === "ABIERTO") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold">
          <CheckCircle2 className="w-3 h-3" /> {isEn ? "Open" : "Abierta"}
        </span>
      );
    }
    if (estado === "PRECAUCION") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[11px] font-semibold">
          <AlertTriangle className="w-3 h-3" /> {isEn ? "Caution" : "Precaución"}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[11px] font-semibold">
        <XCircle className="w-3 h-3" /> {isEn ? "Closed" : "Cerrada"}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href={`/${locale}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 mb-2"
          >
            <ChevronLeft className="w-4 h-4" />
            {isEn ? "Back to Fleet & Booking" : "Volver al catálogo y reservas"}
          </Link>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            {isEn ? "Live GPS Cycling Routes in Ushuaia" : "Rutas en Vivo y Mapa GPS · Ushuaia"}
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            {isEn
              ? "Select a trail, activate your phone GPS and follow the route in real time with off-route alerts."
              : "Elegí un circuito, activá el GPS de tu teléfono y seguí el trazado en tiempo real con alerta si te desviás."}
          </p>
        </div>

        {clima && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-3 text-xs space-y-1 max-w-sm">
            <div className="flex items-center gap-3 font-semibold text-white">
              <span className="inline-flex items-center gap-1 text-cyan-300">
                <Thermometer className="w-3.5 h-3.5" /> {clima.temperaturaC}°C
              </span>
              <span className="inline-flex items-center gap-1 text-zinc-300">
                <Wind className="w-3.5 h-3.5" /> {clima.vientoKmh} km/h
              </span>
              <span className="text-zinc-400">{isEn ? clima.condicionEn : clima.condicionEs}</span>
            </div>
            <p className="text-zinc-400 leading-snug">
              {isEn ? clima.recomendacionEn : clima.recomendacionEs}
            </p>
          </div>
        )}
      </div>

      {loading ? (
        <div className="h-[480px] rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 text-sm">
          {isEn ? "Loading trails..." : "Cargando rutas..."}
        </div>
      ) : (
        <RouteLiveMap
          rutas={rutas}
          selectedSlug={selectedSlug}
          onSelectSlug={setSelectedSlug}
          whatsappNumero={whatsappNumero}
          locale={locale}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
        {rutas.map((ruta) => {
          const isSelected = ruta.slug === selectedSlug;
          return (
            <div
              key={ruta._id || ruta.slug}
              onClick={() => setSelectedSlug(ruta.slug)}
              className={`cursor-pointer rounded-2xl border p-5 transition space-y-3 ${
                isSelected
                  ? "bg-zinc-900 border-cyan-500/70 shadow-lg shadow-cyan-950/30"
                  : "bg-zinc-900/60 border-zinc-800 hover:border-zinc-700"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full inline-block"
                      style={{ backgroundColor: ruta.colorHex || "#22d3ee" }}
                    />
                    <h2 className="text-lg font-bold text-white">{ruta.nombre}</h2>
                  </div>
                  <p className="text-xs text-zinc-400 mt-0.5 uppercase tracking-wider font-semibold">
                    {ruta.dificultad}
                  </p>
                </div>
                {statusBadge(ruta.estado)}
              </div>

              <p className="text-sm text-zinc-300 line-clamp-3">
                {isEn && ruta.descripcionEn ? ruta.descripcionEn : ruta.descripcion}
              </p>

              <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400 pt-1">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400" /> {ruta.distanciaKm} km
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" /> {ruta.duracion}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Mountain className="w-3.5 h-3.5 text-cyan-400" /> +{ruta.desnivelM} m
                </span>
              </div>

              <div className="pt-2">
                <Link
                  href={`/${locale}/rutas/${ruta.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400 hover:text-cyan-300"
                >
                  {isEn ? "Open full-screen GPS guide" : "Abrir guía GPS de esta ruta"}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
