"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Navigation,
  LocateFixed,
  AlertTriangle,
  CheckCircle2,
  Download,
  PhoneCall,
  Layers,
  Square,
  Compass,
} from "lucide-react";
import { RutaItem, RutaPoint } from "@/types/ruta";
import { distancePointToRouteMeters } from "@/lib/geo";

type MapLayerMode = "topo" | "street" | "satellite";

interface RouteLiveMapProps {
  rutas: RutaItem[];
  selectedSlug?: string;
  onSelectSlug?: (slug: string) => void;
  whatsappNumero?: string;
  locale?: string;
  heightClass?: string;
}

const OFFLINE_CACHE_KEY = "ushuaia_offline_routes_v1";

const TILE_LAYERS: Record<MapLayerMode, { url: string; attribution: string; labelEs: string; labelEn: string }> = {
  topo: {
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attribution: "© OpenStreetMap, SRTM | OpenTopoMap",
    labelEs: "Topográfico",
    labelEn: "Topo",
  },
  street: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "© OpenStreetMap contributors",
    labelEs: "Calles",
    labelEn: "Streets",
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "© Esri World Imagery",
    labelEs: "Satélite",
    labelEn: "Satellite",
  },
};

const WAYPOINT_COLORS: Record<string, string> = {
  inicio: "#10b981",
  mirador: "#22d3ee",
  agua: "#3b82f6",
  peligro: "#f59e0b",
  fin: "#ef4444",
};

export default function RouteLiveMap({
  rutas,
  selectedSlug,
  onSelectSlug,
  whatsappNumero = "5492901655210",
  locale = "es",
  heightClass = "h-[480px] sm:h-[560px]",
}: RouteLiveMapProps) {
  const isEn = locale === "en";
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const routesLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const [layerMode, setLayerMode] = useState<MapLayerMode>("topo");
  const [tracking, setTracking] = useState(false);
  const [followUser, setFollowUser] = useState(true);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [userPos, setUserPos] = useState<(RutaPoint & { accuracy?: number; speedKmh?: number }) | null>(null);
  const [savedOffline, setSavedOffline] = useState(false);

  const activeRoute = useMemo(() => {
    if (!rutas.length) return null;
    if (selectedSlug) {
      return rutas.find((r) => r.slug === selectedSlug) || rutas[0];
    }
    return rutas[0];
  }, [rutas, selectedSlug]);

  const distanceToRouteM = useMemo(() => {
    if (!userPos || !activeRoute || activeRoute.puntos.length < 2) return null;
    return Math.round(distancePointToRouteMeters(userPos, activeRoute.puntos));
  }, [userPos, activeRoute]);

  // Inicializar mapa Leaflet una sola vez
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [-54.8065, -68.308],
      zoom: 12,
      zoomControl: true,
    });

    const initialLayer = L.tileLayer(TILE_LAYERS.topo.url, {
      attribution: TILE_LAYERS.topo.attribution,
      maxZoom: 17,
    }).addTo(map);

    const routesGroup = L.layerGroup().addTo(map);
    const userGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    tileLayerRef.current = initialLayer;
    routesLayerRef.current = routesGroup;
    userLayerRef.current = userGroup;

    return () => {
      if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      wakeLockRef.current?.release().catch(() => {});
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Cambiar capa base (Topo / Calles / Satélite)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = TILE_LAYERS[layerMode];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 17,
    }).addTo(map);
  }, [layerMode]);

  // Dibujar rutas y waypoints
  useEffect(() => {
    const map = mapRef.current;
    const group = routesLayerRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const boundsPoints: [number, number][] = [];

    rutas.forEach((ruta) => {
      if (!ruta.puntos || ruta.puntos.length < 2) return;
      const isSelected = activeRoute ? ruta.slug === activeRoute.slug : true;
      const latLngs: [number, number][] = ruta.puntos.map((p) => [p.lat, p.lng]);

      const line = L.polyline(latLngs, {
        color: ruta.colorHex || "#22d3ee",
        weight: isSelected ? 6 : 3,
        opacity: isSelected ? 0.95 : 0.45,
        dashArray: ruta.estado === "CERRADO" ? "8 8" : undefined,
      }).addTo(group);

      line.on("click", () => {
        if (onSelectSlug) onSelectSlug(ruta.slug);
      });

      if (isSelected) {
        latLngs.forEach((pt) => boundsPoints.push(pt));

        // Marcador de inicio y fin
        const start = latLngs[0];
        const end = latLngs[latLngs.length - 1];
        L.circleMarker(start, {
          radius: 8,
          fillColor: "#10b981",
          color: "#ffffff",
          weight: 2,
          fillOpacity: 1,
        })
          .bindPopup(`<strong>${isEn ? "Start" : "Inicio"}:</strong> ${ruta.nombre}`)
          .addTo(group);

        L.circleMarker(end, {
          radius: 8,
          fillColor: "#ef4444",
          color: "#ffffff",
          weight: 2,
          fillOpacity: 1,
        })
          .bindPopup(`<strong>${isEn ? "End" : "Fin"}:</strong> ${ruta.nombre}`)
          .addTo(group);

        // Waypoints intermedios
        (ruta.waypoints || []).forEach((wp) => {
          const color = WAYPOINT_COLORS[wp.tipo] || "#22d3ee";
          L.circleMarker([wp.lat, wp.lng], {
            radius: 7,
            fillColor: color,
            color: "#09090b",
            weight: 2,
            fillOpacity: 0.95,
          })
            .bindPopup(
              `<div style="min-width:140px"><strong>${wp.nombre}</strong><br/><small>${wp.tipo.toUpperCase()}</small>${
                wp.nota ? `<p style="margin:4px 0 0;font-size:12px">${wp.nota}</p>` : ""
              }</div>`
            )
            .addTo(group);
        });
      }
    });

    if (boundsPoints.length >= 2) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36] });
    }
  }, [rutas, activeRoute, onSelectSlug, isEn]);

  // Dibujar posición en vivo del usuario
  useEffect(() => {
    const map = mapRef.current;
    const userGroup = userLayerRef.current;
    if (!map || !userGroup) return;

    userGroup.clearLayers();
    if (!userPos) return;

    if (userPos.accuracy && userPos.accuracy < 500) {
      L.circle([userPos.lat, userPos.lng], {
        radius: userPos.accuracy,
        color: "#38bdf8",
        fillColor: "#38bdf8",
        fillOpacity: 0.15,
        weight: 1,
      }).addTo(userGroup);
    }

    const pulseIcon = L.divIcon({
      className: "ushuaia-user-gps-dot",
      html: `<div style="width:18px;height:18px;border-radius:9999px;background:#0ea5e9;border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(14,165,233,0.35);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    L.marker([userPos.lat, userPos.lng], { icon: pulseIcon })
      .bindPopup(isEn ? "Your current GPS position" : "Tu ubicación GPS actual")
      .addTo(userGroup);

    if (followUser) {
      map.panTo([userPos.lat, userPos.lng], { animate: true });
    }
  }, [userPos, followUser, isEn]);

  const stopTracking = () => {
    if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    wakeLockRef.current?.release().catch(() => {});
    wakeLockRef.current = null;
    setTracking(false);
  };

  const startTracking = async () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsError(isEn ? "Geolocation is not supported on this device." : "Tu dispositivo no soporta GPS.");
      return;
    }

    setGpsError(null);
    setTracking(true);
    setFollowUser(true);

    try {
      if ("wakeLock" in navigator) {
        wakeLockRef.current = await navigator.wakeLock.request("screen");
      }
    } catch {
      // WakeLock opcional
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const speedKmh =
          typeof pos.coords.speed === "number" && pos.coords.speed >= 0
            ? Math.round(pos.coords.speed * 3.6)
            : undefined;
        setUserPos({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
          speedKmh,
        });
      },
      (err) => {
        setGpsError(
          err.code === 1
            ? isEn
              ? "Location permission denied. Enable GPS to track yourself on the trail."
              : "Permiso de ubicación denegado. Activa el GPS para seguir el recorrido."
            : isEn
            ? "Could not obtain GPS signal."
            : "No se pudo obtener señal GPS."
        );
        stopTracking();
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 2000,
      }
    );
  };

  const handleSaveOffline = () => {
    if (typeof window === "undefined" || !rutas.length) return;
    try {
      localStorage.setItem(
        OFFLINE_CACHE_KEY,
        JSON.stringify({ savedAt: new Date().toISOString(), rutas })
      );
      setSavedOffline(true);
      setTimeout(() => setSavedOffline(false), 3500);
    } catch {
      // Storage full fallback
    }
  };

  const buildSosWhatsappUrl = () => {
    const cleanPhone = (whatsappNumero || "5492901655210").replace(/[^\d]/g, "");
    const coordsText = userPos
      ? `https://maps.google.com/?q=${userPos.lat.toFixed(6)},${userPos.lng.toFixed(6)}`
      : isEn
      ? "(GPS not active yet)"
      : "(GPS sin señal aún)";
    const text = isEn
      ? `Hi Ushuaia Bike Rental! Assistance / check-in on trail "${activeRoute?.nombre || "Ushuaia"}". My location: ${coordsText}`
      : `¡Hola Ushuaia Bike Rental! Estoy realizando la ruta "${activeRoute?.nombre || "Ushuaia"}" y comparto mi ubicación GPS: ${coordsText}`;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="space-y-3">
      {/* Barra superior de controles GPS y capas */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          {!tracking ? (
            <button
              type="button"
              onClick={startTracking}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold text-xs sm:text-sm transition"
            >
              <Navigation className="w-4 h-4" />
              {isEn ? "Start Live GPS" : "Iniciar GPS en vivo"}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopTracking}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs sm:text-sm transition"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              {isEn ? "Stop GPS" : "Pausar GPS"}
            </button>
          )}

          {userPos && (
            <button
              type="button"
              onClick={() => {
                setFollowUser(true);
                mapRef.current?.setView([userPos.lat, userPos.lng], 15, { animate: true });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold transition"
            >
              <LocateFixed className="w-4 h-4 text-cyan-400" />
              {isEn ? "Center on me" : "Centrar"}
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveOffline}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            {savedOffline
              ? isEn
                ? "Saved!"
                : "¡Guardada!"
              : isEn
              ? "Save offline"
              : "Guardar offline"}
          </button>

          <a
            href={buildSosWhatsappUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600/20 border border-emerald-500/40 hover:bg-emerald-600/30 text-emerald-300 text-xs font-semibold transition"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            {isEn ? "Share GPS (SOS)" : "Enviar ubicación"}
          </a>
        </div>

        {/* Selector de capa de mapa */}
        <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
          <Layers className="w-3.5 h-3.5 text-zinc-400 ml-1.5 mr-1" />
          {(["topo", "street", "satellite"] as MapLayerMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setLayerMode(mode)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                layerMode === mode
                  ? "bg-cyan-500 text-zinc-950 font-bold"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {isEn ? TILE_LAYERS[mode].labelEn : TILE_LAYERS[mode].labelEs}
            </button>
          ))}
        </div>
      </div>

      {/* Estado de telemetría GPS / Alerta fuera de ruta */}
      {(tracking || userPos || gpsError) && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {gpsError ? (
            <div className="sm:col-span-3 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{gpsError}</span>
            </div>
          ) : (
            <>
              <div
                className={`sm:col-span-2 flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-xs font-medium ${
                  distanceToRouteM === null
                    ? "bg-zinc-900 border-zinc-800 text-zinc-300"
                    : distanceToRouteM <= 85
                    ? "bg-emerald-950/50 border-emerald-500/40 text-emerald-200"
                    : "bg-amber-950/60 border-amber-500/50 text-amber-200"
                }`}
              >
                {distanceToRouteM === null ? (
                  <>
                    <Compass className="w-4 h-4 text-cyan-400 animate-pulse" />
                    <span>
                      {isEn ? "Searching GPS satellites..." : "Buscando señal satelital GPS..."}
                    </span>
                  </>
                ) : distanceToRouteM <= 85 ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      {isEn
                        ? `On trail (${distanceToRouteM} m from route track)`
                        : `En ruta (a ${distanceToRouteM} m del trazado)`}
                    </span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      {isEn
                        ? `Off-route alert: you are ${distanceToRouteM} m away from the trail`
                        : `Alerta fuera de ruta: estás a ${distanceToRouteM} m del sendero`}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-300">
                <span>
                  {isEn ? "Speed:" : "Vel:"}{" "}
                  <strong className="text-white">{userPos?.speedKmh ?? 0} km/h</strong>
                </span>
                <span>
                  {isEn ? "Acc:" : "Prec:"}{" "}
                  <strong className="text-cyan-400">±{userPos?.accuracy ?? "-"} m</strong>
                </span>
              </div>
            </>
          )}
        </div>
      )}

      {/* Contenedor del mapa */}
      <div className="relative rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-950">
        <div ref={mapContainerRef} className={`w-full ${heightClass} z-0`} />
      </div>
    </div>
  );
}
