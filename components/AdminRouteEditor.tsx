"use client";

import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Undo2, Trash2, Upload, MapPin, Route } from "lucide-react";
import { RutaPoint, RutaWaypoint, WaypointTipo } from "@/types/ruta";
import { calculateRouteDistanceKm, parseGpxOrKml } from "@/lib/geo";

interface AdminRouteEditorProps {
  puntos: RutaPoint[];
  waypoints: RutaWaypoint[];
  colorHex: string;
  onChangePuntos: (pts: RutaPoint[], calculatedKm: number) => void;
  onChangeWaypoints: (wps: RutaWaypoint[]) => void;
}

export default function AdminRouteEditor({
  puntos,
  waypoints,
  colorHex,
  onChangePuntos,
  onChangeWaypoints,
}: AdminRouteEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const drawLayerRef = useRef<L.LayerGroup | null>(null);

  const [mode, setMode] = useState<"route" | "waypoint">("route");
  const [wpNombre, setWpNombre] = useState("");
  const [wpTipo, setWpTipo] = useState<WaypointTipo>("mirador");
  const [wpNota, setWpNota] = useState("");
  const [gpxFeedback, setGpxFeedback] = useState<string | null>(null);

  // Refs para acceder al último estado desde el listener de click de Leaflet
  const stateRef = useRef({
    mode,
    puntos,
    waypoints,
    wpNombre,
    wpTipo,
    wpNota,
    onChangePuntos,
    onChangeWaypoints,
  });
  stateRef.current = {
    mode,
    puntos,
    waypoints,
    wpNombre,
    wpTipo,
    wpNota,
    onChangePuntos,
    onChangeWaypoints,
  };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [-54.8065, -68.308],
      zoom: 12,
    });

    L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap, OpenTopoMap",
      maxZoom: 17,
    }).addTo(map);

    const drawGroup = L.layerGroup().addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      const cur = stateRef.current;
      const newPt = {
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      };

      if (cur.mode === "route") {
        const nextPts = [...cur.puntos, newPt];
        cur.onChangePuntos(nextPts, calculateRouteDistanceKm(nextPts));
      } else {
        const nombre = cur.wpNombre.trim() || `Punto ${cur.waypoints.length + 1}`;
        const nextWps: RutaWaypoint[] = [
          ...cur.waypoints,
          {
            nombre,
            tipo: cur.wpTipo,
            lat: newPt.lat,
            lng: newPt.lng,
            nota: cur.wpNota.trim(),
          },
        ];
        cur.onChangeWaypoints(nextWps);
        setWpNombre("");
        setWpNota("");
      }
    });

    mapRef.current = map;
    drawLayerRef.current = drawGroup;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Redibujar puntos y waypoints cuando cambian
  useEffect(() => {
    const map = mapRef.current;
    const group = drawLayerRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (puntos.length > 0) {
      const latLngs: [number, number][] = puntos.map((p) => [p.lat, p.lng]);
      if (latLngs.length >= 2) {
        L.polyline(latLngs, {
          color: colorHex || "#22d3ee",
          weight: 5,
          opacity: 0.9,
        }).addTo(group);
      }

      puntos.forEach((p, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === puntos.length - 1 && puntos.length > 1;
        L.circleMarker([p.lat, p.lng], {
          radius: isFirst || isLast ? 7 : 4,
          fillColor: isFirst ? "#10b981" : isLast ? "#ef4444" : "#ffffff",
          color: "#09090b",
          weight: 1.5,
          fillOpacity: 1,
        })
          .bindTooltip(`#${idx + 1} (${p.lat.toFixed(4)}, ${p.lng.toFixed(4)})`)
          .addTo(group);
      });
    }

    waypoints.forEach((wp, idx) => {
      L.circleMarker([wp.lat, wp.lng], {
        radius: 8,
        fillColor: "#f59e0b",
        color: "#ffffff",
        weight: 2,
        fillOpacity: 1,
      })
        .bindTooltip(`WP #${idx + 1}: ${wp.nombre} (${wp.tipo})`)
        .addTo(group);
    });
  }, [puntos, waypoints, colorHex]);

  const handleFitBounds = () => {
    const map = mapRef.current;
    if (!map || puntos.length < 2) return;
    const bounds = L.latLngBounds(puntos.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [30, 30] });
  };

  const handleUploadGpxKml = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseGpxOrKml(text);
      if (parsed.length < 2) {
        setGpxFeedback("No se encontraron coordenadas válidas en el archivo.");
        return;
      }
      const km = calculateRouteDistanceKm(parsed);
      onChangePuntos(parsed, km);
      setGpxFeedback(`Importados ${parsed.length} puntos (${km} km) desde ${file.name}.`);
      setTimeout(() => {
        if (mapRef.current) {
          mapRef.current.fitBounds(
            L.latLngBounds(parsed.map((p) => [p.lat, p.lng] as [number, number])),
            { padding: [30, 30] }
          );
        }
      }, 100);
    } catch {
      setGpxFeedback("Error leyendo el archivo GPX/KML.");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-950 border border-zinc-800 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode("route")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              mode === "route"
                ? "bg-cyan-500 text-zinc-950"
                : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            <Route className="w-3.5 h-3.5" />
            Dibujar trazado (click en mapa)
          </button>

          <button
            type="button"
            onClick={() => setMode("waypoint")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              mode === "waypoint"
                ? "bg-amber-400 text-zinc-950"
                : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            Marcar Waypoint
          </button>

          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold cursor-pointer transition">
            <Upload className="w-3.5 h-3.5 text-cyan-400" />
            Importar GPX / KML
            <input
              type="file"
              accept=".gpx,.kml,.xml"
              onChange={handleUploadGpxKml}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!puntos.length) return;
              const next = puntos.slice(0, -1);
              onChangePuntos(next, calculateRouteDistanceKm(next));
            }}
            disabled={puntos.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-xs text-zinc-200"
          >
            <Undo2 className="w-3.5 h-3.5" /> Deshacer punto
          </button>
          <button
            type="button"
            onClick={() => {
              onChangePuntos([], 0);
            }}
            disabled={puntos.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-900/40 hover:bg-rose-800/60 disabled:opacity-40 text-xs text-rose-200"
          >
            <Trash2 className="w-3.5 h-3.5" /> Limpiar trazado
          </button>
          {puntos.length >= 2 && (
            <button
              type="button"
              onClick={handleFitBounds}
              className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-cyan-300"
            >
              Centrar ruta
            </button>
          )}
        </div>
      </div>

      {mode === "waypoint" && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-amber-950/20 border border-amber-500/30 rounded-xl p-3">
          <input
            type="text"
            value={wpNombre}
            onChange={(e) => setWpNombre(e.target.value)}
            placeholder="Nombre del waypoint (ej. Mirador Beagle)"
            className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-white"
          />
          <select
            value={wpTipo}
            onChange={(e) => setWpTipo(e.target.value as WaypointTipo)}
            className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-white"
          >
            <option value="inicio">Inicio</option>
            <option value="mirador">Mirador</option>
            <option value="agua">Agua / Descanso</option>
            <option value="peligro">Precaución / Bajada técnica</option>
            <option value="fin">Fin / Llegada</option>
          </select>
          <input
            type="text"
            value={wpNota}
            onChange={(e) => setWpNota(e.target.value)}
            placeholder="Nota corta para el turista (opcional)"
            className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-white"
          />
        </div>
      )}

      {gpxFeedback && (
        <p className="text-xs text-cyan-300 bg-cyan-950/40 border border-cyan-500/30 rounded-lg px-3 py-2">
          {gpxFeedback}
        </p>
      )}

      <div className="rounded-xl overflow-hidden border border-zinc-800 bg-zinc-950">
        <div ref={containerRef} className="w-full h-[380px] z-0 cursor-crosshair" />
      </div>

      <div className="flex flex-wrap items-center justify-between text-xs text-zinc-400">
        <span>
          Puntos trazados: <strong className="text-white">{puntos.length}</strong> · Distancia
          calculada:{" "}
          <strong className="text-cyan-400">{calculateRouteDistanceKm(puntos)} km</strong>
        </span>
        <span>
          Waypoints: <strong className="text-amber-300">{waypoints.length}</strong>
        </span>
      </div>

      {waypoints.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {waypoints.map((wp, idx) => (
            <span
              key={`${wp.nombre}-${idx}`}
              className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-zinc-800 text-xs text-zinc-200 border border-zinc-700"
            >
              <span>
                {wp.nombre} <em className="text-zinc-400">({wp.tipo})</em>
              </span>
              <button
                type="button"
                onClick={() => onChangeWaypoints(waypoints.filter((_, i) => i !== idx))}
                className="text-rose-400 hover:text-rose-300 font-bold"
                aria-label="Eliminar waypoint"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
