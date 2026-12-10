"use client";

import React, { use, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useLocale } from "next-intl";
import {
  ChevronLeft,
  MapPin,
  Clock,
  Mountain,
  Download,
  Flag,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { RutaItem } from "@/types/ruta";

const RouteLiveMap = dynamic(() => import("@/components/RouteLiveMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[520px] rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 text-sm">
      Cargando mapa GPS...
    </div>
  ),
});

export default function RutaDetallePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const locale = useLocale();
  const isEn = locale === "en";

  const [ruta, setRuta] = useState<RutaItem | null>(null);
  const [whatsappNumero, setWhatsappNumero] = useState("5492901655210");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [rutasRes, cfgRes] = await Promise.all([
          fetch("/api/rutas"),
          fetch("/api/admin/config"),
        ]);
        if (rutasRes.ok) {
          const list: RutaItem[] = await rutasRes.json();
          const found = list.find((r) => r.slug === slug) || null;
          setRuta(found);
        }
        if (cfgRes.ok) {
          const cfg = await cfgRes.json();
          if (cfg.whatsappNumero) setWhatsappNumero(cfg.whatsappNumero);
        }
      } catch {
        try {
          const cached = localStorage.getItem("ushuaia_offline_routes_v1");
          if (cached) {
            const parsed = JSON.parse(cached);
            const found = (parsed.rutas || []).find((r: RutaItem) => r.slug === slug);
            if (found) setRuta(found);
          }
        } catch {}
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [slug]);

  const handleDownloadGpx = () => {
    if (!ruta) return;
    const ptsXml = ruta.puntos
      .map((p) => `      <trkpt lat="${p.lat}" lon="${p.lng}"></trkpt>`)
      .join("\n");
    const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Ushuaia Bike Rental">
  <trk>
    <name>${ruta.nombre}</name>
    <trkseg>
${ptsXml}
    </trkseg>
  </trk>
</gpx>`;
    const blob = new Blob([gpx], { type: "application/gpx+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${ruta.slug}.gpx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-300 flex items-center justify-center">
        {isEn ? "Loading route..." : "Cargando ruta..."}
      </div>
    );
  }

  if (!ruta) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center gap-4 px-4">
        <p className="text-lg font-semibold">
          {isEn ? "Trail not found." : "No encontramos esa ruta."}
        </p>
        <Link
          href={`/${locale}/rutas`}
          className="px-4 py-2 rounded-xl bg-cyan-500 text-zinc-950 font-bold text-sm"
        >
          {isEn ? "See all routes" : "Ver todas las rutas"}
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href={`/${locale}/rutas`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 mb-2"
          >
            <ChevronLeft className="w-4 h-4" />
            {isEn ? "All Ushuaia Routes" : "Todas las rutas de Ushuaia"}
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white">{ruta.nombre}</h1>
            <span
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${
                ruta.estado === "ABIERTO"
                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                  : ruta.estado === "PRECAUCION"
                  ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                  : "bg-rose-500/15 text-rose-300 border-rose-500/30"
              }`}
            >
              {ruta.estado === "ABIERTO" ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : ruta.estado === "PRECAUCION" ? (
                <AlertTriangle className="w-3.5 h-3.5" />
              ) : (
                <XCircle className="w-3.5 h-3.5" />
              )}
              {ruta.estado}
            </span>
          </div>
          <p className="text-zinc-300 text-sm mt-2 max-w-2xl">
            {isEn && ruta.descripcionEn ? ruta.descripcionEn : ruta.descripcion}
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadGpx}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-white transition"
        >
          <Download className="w-4 h-4 text-cyan-400" />
          {isEn ? "Download GPX" : "Descargar GPX"}
        </button>
      </div>

      {/* Métricas de la ruta */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
          <span className="text-xs text-zinc-400">{isEn ? "Distance" : "Distancia"}</span>
          <p className="text-lg font-bold text-white flex items-center gap-1.5 mt-0.5">
            <MapPin className="w-4 h-4 text-cyan-400" /> {ruta.distanciaKm} km
          </p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
          <span className="text-xs text-zinc-400">{isEn ? "Duration" : "Duración"}</span>
          <p className="text-lg font-bold text-white flex items-center gap-1.5 mt-0.5">
            <Clock className="w-4 h-4 text-cyan-400" /> {ruta.duracion}
          </p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
          <span className="text-xs text-zinc-400">{isEn ? "Elevation gain" : "Desnivel +"}</span>
          <p className="text-lg font-bold text-white flex items-center gap-1.5 mt-0.5">
            <Mountain className="w-4 h-4 text-cyan-400" /> {ruta.desnivelM} m
          </p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
          <span className="text-xs text-zinc-400">{isEn ? "Difficulty" : "Dificultad"}</span>
          <p className="text-lg font-bold text-cyan-300 mt-0.5">{ruta.dificultad}</p>
        </div>
      </div>

      {/* Mapa GPS en vivo */}
      <RouteLiveMap
        rutas={[ruta]}
        selectedSlug={ruta.slug}
        whatsappNumero={whatsappNumero}
        locale={locale}
        heightClass="h-[500px] sm:h-[600px]"
      />

      {/* Puntos de interés / Waypoints */}
      {ruta.waypoints && ruta.waypoints.length > 0 && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Flag className="w-4 h-4 text-amber-400" />
            {isEn ? "Checkpoints & Highlights" : "Puntos clave del recorrido"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {ruta.waypoints.map((wp, idx) => (
              <div
                key={`${wp.nombre}-${idx}`}
                className="rounded-xl bg-zinc-950 border border-zinc-800 p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-white">{wp.nombre}</span>
                  <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-zinc-800 text-cyan-300 font-bold">
                    {wp.tipo}
                  </span>
                </div>
                {wp.nota && <p className="text-xs text-zinc-400">{wp.nota}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
