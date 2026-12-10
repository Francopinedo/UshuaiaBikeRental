"use client";

import React, { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  ArrowRight,
  Zap,
  Shield,
  Compass,
  CheckCircle2,
  MapPin,
  Clock,
  Mountain,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Banknote,
  CreditCard,
  CheckCircle,
  MessageCircle,
  Star,
  Thermometer,
  Wind,
  Navigation,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import { RutaItem } from "@/types/ruta";

const RouteLiveMap = dynamic(() => import("@/components/RouteLiveMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[460px] rounded-3xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 text-sm">
      Cargando mapa interactivo...
    </div>
  ),
});

interface Bicicleta {
  _id: string;
  nombre: string;
  categoria: string;
  diario: number;
  medio?: number;
  talles?: string;
  rodado?: number;
  transmision?: string;
  horquilla?: string;
  stock: number;
  stockTotalFisico?: number;
  imagenUrl?: string;
  cantSel: number;
  talleSel: string;
}

interface ItemCarrito {
  _id: string;
  nombre: string;
  diario: number;
  medio: number;
  cantidad: number;
  talle: string;
}

interface ClimaData {
  temperaturaC: number;
  sensacionC: number;
  vientoKmh: number;
  condicionEs: string;
  condicionEn: string;
  recomendacionEs: string;
  recomendacionEn: string;
}

const CATEGORIAS = ["TODOS", "STANDARD", "PREMIUM", "PRO", "PRO DOBLE"];

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseTalles(tallesStr?: string): string[] {
  if (!tallesStr) return [];
  return tallesStr
    .split(/[,/|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function UshuaiaBikeRental() {
  const t = useTranslations();
  const locale = useLocale();
  const isEn = locale === "en";

  const [bicicletas, setBicicletas] = useState<Bicicleta[]>([]);
  const [loadingFleet, setLoadingFleet] = useState(true);
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [reservaExitosa, setReservaExitosa] = useState(false);
  const [lastWhatsappUrl, setLastWhatsappUrl] = useState<string | null>(null);

  const [pagoInApp, setPagoInApp] = useState(false);
  const [whatsappNumero, setWhatsappNumero] = useState("5492901655210");
  const [clima, setClima] = useState<ClimaData | null>(null);
  const [rutas, setRutas] = useState<RutaItem[]>([]);
  const [selectedRouteSlug, setSelectedRouteSlug] = useState<string | undefined>(undefined);

  // Filtro de disponibilidad por fecha y modalidad
  const [fechaFiltro, setFechaFiltro] = useState<string>(getTodayIsoDate());
  const [diasFiltro, setDiasFiltro] = useState<number>(1);
  const [modalidadFiltro, setModalidadFiltro] = useState<"DIARIO" | "MEDIO_DIA">("DIARIO");

  const [formData, setFormData] = useState({
    nombre: "",
    email: "",
    telefono: "",
    alojamiento: "",
    fechaInicio: getTodayIsoDate(),
    dias: 1,
    modalidad: "DIARIO" as "DIARIO" | "MEDIO_DIA",
    extras: [] as string[],
    notasCliente: "",
    metodoPago: "EFECTIVO",
    aceptoTerminos: false,
  });

  const fetchDisponibilidad = useCallback(async (fecha: string, dias: number, mod: "DIARIO" | "MEDIO_DIA") => {
    setLoadingFleet(true);
    try {
      const inicio = new Date(fecha || getTodayIsoDate());
      const fin = new Date(inicio);
      fin.setDate(inicio.getDate() + (mod === "MEDIO_DIA" ? 1 : Math.max(1, dias)));
      const url = `/api/bicicletas/disponibilidad?fechaInicio=${inicio.toISOString()}&fechaFin=${fin.toISOString()}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!Array.isArray(data)) return;

      setBicicletas((prev) =>
        data.map((b: any) => {
          const prevMatch = prev.find((p) => p._id === b._id);
          const tallesArr = parseTalles(b.talles);
          return {
            ...b,
            cantSel: prevMatch ? Math.min(prevMatch.cantSel, Math.max(1, b.stock)) : 1,
            talleSel: prevMatch?.talleSel || tallesArr[0] || "",
          };
        })
      );
    } catch (error) {
      console.error("Error cargando disponibilidad:", error);
    } finally {
      setLoadingFleet(false);
    }
  }, []);

  useEffect(() => {
    fetchDisponibilidad(fechaFiltro, diasFiltro, modalidadFiltro);
  }, [fechaFiltro, diasFiltro, modalidadFiltro, fetchDisponibilidad]);

  useEffect(() => {
    async function loadInitialExtras() {
      try {
        const [cfgRes, climaRes, rutasRes] = await Promise.all([
          fetch("/api/admin/config"),
          fetch("/api/clima"),
          fetch("/api/rutas"),
        ]);
        if (cfgRes.ok) {
          const cfg = await cfgRes.json();
          setPagoInApp(Boolean(cfg.habilitado));
          if (cfg.whatsappNumero) setWhatsappNumero(cfg.whatsappNumero);
        }
        if (climaRes.ok) {
          setClima(await climaRes.json());
        }
        if (rutasRes.ok) {
          const rData: RutaItem[] = await rutasRes.json();
          setRutas(rData);
          if (rData.length > 0) setSelectedRouteSlug(rData[0].slug);
        }
      } catch (err) {
        console.error("Error cargando datos iniciales:", err);
      }
    }
    loadInitialExtras();
  }, []);

  // Sincronizar fechas del filtro hacia el formulario del modal
  const handleSyncFechaFiltro = (newDate: string) => {
    setFechaFiltro(newDate);
    setFormData((prev) => ({ ...prev, fechaInicio: newDate }));
  };

  const handleSyncModalidadFiltro = (newMod: "DIARIO" | "MEDIO_DIA") => {
    setModalidadFiltro(newMod);
    setFormData((prev) => ({
      ...prev,
      modalidad: newMod,
      dias: newMod === "MEDIO_DIA" ? 1 : prev.dias,
    }));
  };

  const handleSyncDiasFiltro = (newDays: number) => {
    const clean = Math.max(1, Math.min(30, newDays || 1));
    setDiasFiltro(clean);
    setFormData((prev) => ({ ...prev, dias: clean }));
  };

  const ajustarCantSel = (id: string, op: "sumar" | "restar") => {
    setBicicletas((prev) =>
      prev.map((b) => {
        if (b._id !== id) return b;
        const nueva = op === "sumar" ? Math.min(b.cantSel + 1, Math.max(1, b.stock)) : Math.max(1, b.cantSel - 1);
        return { ...b, cantSel: nueva };
      })
    );
  };

  const setTalleBici = (id: string, talle: string) => {
    setBicicletas((prev) => prev.map((b) => (b._id === id ? { ...b, talleSel: talle } : b)));
  };

  const agregarAlCarrito = (bici: Bicicleta) => {
    if (bici.stock <= 0) return;
    const medioPrice = Number(bici.medio || Math.round(bici.diario * 0.65));
    const existe = carrito.find((item) => item._id === bici._id && item.talle === bici.talleSel);
    if (existe) {
      setCarrito(
        carrito.map((item) =>
          item._id === bici._id && item.talle === bici.talleSel
            ? { ...item, cantidad: bici.cantSel }
            : item
        )
      );
    } else {
      setCarrito([
        ...carrito,
        {
          _id: bici._id,
          nombre: bici.nombre,
          diario: bici.diario,
          medio: medioPrice,
          cantidad: bici.cantSel,
          talle: bici.talleSel,
        },
      ]);
    }
    setReservaExitosa(false);
    setIsModalOpen(true);
  };

  const toggleExtra = (extraLabel: string) => {
    setFormData((prev) => ({
      ...prev,
      extras: prev.extras.includes(extraLabel)
        ? prev.extras.filter((x) => x !== extraLabel)
        : [...prev.extras, extraLabel],
    }));
  };

  const getItemUnitPrice = (item: ItemCarrito) => {
    return formData.modalidad === "MEDIO_DIA" ? item.medio : item.diario;
  };

  const calcularTotal = () => {
    const subtotal = carrito.reduce((acc, b) => acc + getItemUnitPrice(b) * b.cantidad, 0);
    return formData.modalidad === "MEDIO_DIA" ? subtotal : subtotal * Math.max(1, formData.dias);
  };

  const generarWhatsAppUrl = () => {
    const telefono = (whatsappNumero || "5492901655210").replace(/[^\d]/g, "");

    if (carrito.length === 0) {
      const msg = encodeURIComponent(
        isEn
          ? "Hi! I would like to ask about bike rentals in Ushuaia."
          : "¡Hola! Me gustaría consultar por el alquiler de una bicicleta en Ushuaia."
      );
      return `https://wa.me/${telefono}?text=${msg}`;
    }

    const equipoStr = carrito
      .map((b) => {
        const unit = getItemUnitPrice(b);
        const talleStr = b.talle ? ` (Talle ${b.talle})` : "";
        return `• ${b.cantidad}x ${b.nombre}${talleStr} ($${unit.toLocaleString("es-AR")})`;
      })
      .join("\n");

    const duracionStr =
      formData.modalidad === "MEDIO_DIA"
        ? isEn
          ? "Half Day (5hs)"
          : "Medio Día (5hs)"
        : `${formData.dias} ${isEn ? "day(s)" : "día(s)"}`;

    const extrasStr = formData.extras.length > 0 ? `\n🎒 Extras: ${formData.extras.join(", ")}` : "";
    const hotelStr = formData.alojamiento ? `\n🏨 Alojamiento: ${formData.alojamiento}` : "";

    const msg = encodeURIComponent(
      `¡Hola! Quiero confirmar la siguiente reserva en Ushuaia Bike Rental:\n\n` +
      `🚲 *Equipo seleccionado:*\n${equipoStr}\n\n` +
      `📅 Fecha de retiro: ${formData.fechaInicio || "a confirmar"}\n` +
      `⏱️ Modalidad: ${duracionStr}\n` +
      `💰 Total estimado: $${calcularTotal().toLocaleString("es-AR")}\n` +
      `👤 Nombre: ${formData.nombre || "a confirmar"}\n` +
      `📱 Teléfono: ${formData.telefono || "-"}\n` +
      `📧 Email: ${formData.email || "-"}` +
      extrasStr +
      hotelStr
    );
    return `https://wa.me/${telefono}?text=${msg}`;
  };

  const handleFinalizar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (carrito.length === 0) return;

    setLoading(true);
    const wspUrlSnapshot = generarWhatsAppUrl();

    try {
      const res = await fetch("/api/reservas/multi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: carrito.map((b) => ({
            bicicletaId: b._id,
            cantidad: b.cantidad,
            talle: b.talle,
            modalidad: formData.modalidad,
          })),
          nombreCliente: formData.nombre,
          email: formData.email,
          telefono: formData.telefono,
          alojamiento: formData.alojamiento,
          extras: formData.extras,
          notasCliente: formData.notasCliente,
          fechaInicio: formData.fechaInicio,
          dias: formData.modalidad === "MEDIO_DIA" ? 1 : formData.dias,
          modalidad: formData.modalidad,
          metodoPago: pagoInApp ? formData.metodoPago : "WHATSAPP",
          total: calcularTotal(),
          aceptoTerminos: formData.aceptoTerminos,
        }),
      });

      if (res.ok) {
        setLastWhatsappUrl(wspUrlSnapshot);
        setReservaExitosa(true);
        setCarrito([]);
        fetchDisponibilidad(fechaFiltro, diasFiltro, modalidadFiltro);

        if (!pagoInApp) {
          window.open(wspUrlSnapshot, "_blank", "noopener,noreferrer");
        }
      } else {
        const errorData = await res.json();
        alert("Error: " + (errorData.error || "No se pudo procesar la reserva"));
      }
    } catch {
      alert(isEn ? "Connection error with server" : "Error de conexión con el servidor");
    } finally {
      setLoading(false);
    }
  };

  const whatsappUrlGenerico = `https://wa.me/${(whatsappNumero || "5492901655210").replace(/[^\d]/g, "")}?text=${encodeURIComponent(
    isEn
      ? "Hi! I would like to ask about bike rentals in Ushuaia."
      : "¡Hola! Me gustaría consultar por el alquiler de una bicicleta en Ushuaia."
  )}`;

  const testimonios = [
    {
      texto: t("Testimonials.t1_text"),
      autor: "Martín G.",
      ciudad: t("Testimonials.t1_country"),
      stars: 5,
    },
    {
      texto: t("Testimonials.t2_text"),
      autor: "Sophie L.",
      ciudad: t("Testimonials.t2_country"),
      stars: 5,
    },
    {
      texto: t("Testimonials.t3_text"),
      autor: "Carlos y Ana M.",
      ciudad: t("Testimonials.t3_country"),
      stars: 5,
    },
  ];

  const getRutaEstadoUi = (estado: RutaItem["estado"]) => {
    if (estado === "ABIERTO") {
      return {
        label: t("Routes.status_open"),
        cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
        icon: <CheckCircle2 size={12} />,
      };
    }
    if (estado === "PRECAUCION") {
      return {
        label: t("Routes.status_caution"),
        cls: "bg-amber-500/15 text-amber-300 border-amber-500/30",
        icon: <AlertTriangle size={12} />,
      };
    }
    return {
      label: t("Routes.status_closed"),
      cls: "bg-rose-500/15 text-rose-300 border-rose-500/30",
      icon: <XCircle size={12} />,
    };
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 selection:bg-cyan-500/30">
      {/* ============ 1. NAVIGATION BAR ============ */}
      <nav className="fixed top-0 w-full z-50 bg-[#0f172a]/85 backdrop-blur-md border-b border-slate-800/60">
        <div className="container mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-3">
          <Link href={`/${locale}`} className="flex items-center gap-3 sm:gap-4 group">
            <div className="relative w-12 h-12 sm:w-14 sm:h-14 overflow-hidden rounded-full border-2 border-slate-700 bg-slate-900 group-hover:border-cyan-500 transition-all duration-300">
              <img
                src="/bikerental-logo.png"
                alt="Logo Ushuaia Bike Rental"
                className="w-full h-full object-cover invert"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-lg sm:text-xl font-black tracking-tighter text-white leading-none uppercase">
                USHUAIA
              </span>
              <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.25em] text-cyan-400 uppercase">
                Bike Rental
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href={`/${locale}/rutas`}
              className="hidden sm:inline-flex items-center gap-1.5 bg-slate-900 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/10 rounded-full px-4 h-10 text-xs font-bold uppercase tracking-wider transition"
            >
              <Navigation size={14} />
              {t("Nav.routes_map")}
            </Link>

            {carrito.length > 0 && (
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="relative bg-slate-900 border border-white/10 rounded-full px-4 sm:px-5 h-10 flex gap-2 items-center hover:border-cyan-500/50 transition-all"
              >
                <ShoppingCart size={16} className="text-cyan-400" />
                <span className="font-bold text-xs sm:text-sm">{t("Nav.reserve")}</span>
                <span className="absolute -top-1.5 -right-1.5 bg-cyan-500 text-slate-900 text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center">
                  {carrito.reduce((a, b) => a + b.cantidad, 0)}
                </span>
              </button>
            )}

            {/* Selector de idioma */}
            <div className="flex gap-2 items-center bg-slate-900 border border-white/10 rounded-full px-3 h-10">
              <Link
                href="/es"
                className={`text-xs font-bold hover:text-cyan-400 ${locale === "es" ? "text-cyan-400" : "text-slate-400"}`}
              >
                ES
              </Link>
              <span className="text-slate-700">|</span>
              <Link
                href="/en"
                className={`text-xs font-bold hover:text-cyan-400 ${locale === "en" ? "text-cyan-400" : "text-slate-400"}`}
              >
                EN
              </Link>
            </div>

            <a href={whatsappUrlGenerico} target="_blank" rel="noopener noreferrer">
              <Button className="bg-[#25D366] hover:bg-[#20ba5a] text-white border-none rounded-full px-4 w-10 h-10 md:w-auto md:px-5 flex gap-2 shadow-xl items-center justify-center transition-all">
                <MessageCircle size={18} className="fill-current" />
                <span className="font-bold hidden md:inline">{t("Nav.whatsapp")}</span>
              </Button>
            </a>
          </div>
        </div>
      </nav>

      {/* ============ 2. HERO SECTION ============ */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden pt-20">
        <video
          src="/ghero5.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0f172a]/55 via-[#0f172a]/40 to-[#0f172a]" />

        <div className="relative z-10 text-center px-4 max-w-4xl mx-auto py-12">
          <div className="inline-flex items-center gap-2 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[11px] font-black uppercase tracking-widest px-4 py-2 rounded-full mb-6">
            <MapPin size={12} />
            {t("Hero.badge")}
          </div>

          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 tracking-tight leading-tight">
            {t("Hero.title1")} <br />
            <span className="text-cyan-400 font-light italic">{t("Hero.title2")}</span>
          </h1>
          <p className="text-lg md:text-xl text-slate-300 max-w-2xl mx-auto font-light leading-relaxed mb-8">
            {t("Hero.subtitle")}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-8">
            <a
              href="#catalogo"
              className="group bg-cyan-500 text-slate-900 font-black uppercase px-8 py-4 rounded-full text-sm tracking-widest hover:bg-white transition-all duration-300 shadow-2xl shadow-cyan-500/30 flex items-center gap-2"
            >
              {t("Hero.cta1")}
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </a>
            <Link
              href={`/${locale}/rutas`}
              className="border border-cyan-400/40 bg-slate-900/50 text-cyan-300 font-bold uppercase px-7 py-4 rounded-full text-sm tracking-widest hover:bg-cyan-500/15 transition-all duration-300 flex items-center gap-2 backdrop-blur-sm"
            >
              <Navigation size={16} />
              {t("Hero.cta_map")}
            </Link>
          </div>

          {/* Widget Clima en vivo Ushuaia */}
          {clima && (
            <div className="inline-flex flex-wrap items-center justify-center gap-x-5 gap-y-2 bg-slate-950/75 backdrop-blur-md border border-white/10 rounded-2xl px-5 py-3 text-xs text-slate-200">
              <span className="font-bold uppercase tracking-wider text-cyan-400">
                {t("Weather.title")}:
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-white">
                <Thermometer size={14} className="text-cyan-400" />
                {clima.temperaturaC}°C ({t("Weather.feels_like")} {clima.sensacionC}°C)
              </span>
              <span className="inline-flex items-center gap-1 text-slate-300">
                <Wind size={14} className="text-cyan-400" />
                {t("Weather.wind")} {clima.vientoKmh} km/h
              </span>
              <span className="text-slate-300 italic">
                {isEn ? clima.condicionEn : clima.condicionEs} —{" "}
                {isEn ? clima.recomendacionEn : clima.recomendacionEs}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* ============ 3. SERVICIOS ============ */}
      <section className="py-12 -mt-14 relative z-20 container mx-auto px-6">
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {[
            { icon: <Zap />, title: t("Services.s1_title"), desc: t("Services.s1_desc") },
            { icon: <Shield />, title: t("Services.s2_title"), desc: t("Services.s2_desc") },
            { icon: <Compass />, title: t("Services.s3_title"), desc: t("Services.s3_desc") },
          ].map((item, i) => (
            <div
              key={i}
              className="bg-slate-900/90 backdrop-blur-xl p-8 rounded-3xl border border-slate-800 hover:border-cyan-500/50 transition-all group shadow-2xl hover:shadow-cyan-500/5 hover:-translate-y-1 duration-300"
            >
              <div className="text-cyan-400 mb-4 group-hover:scale-110 transition-transform">
                {item.icon}
              </div>
              <h3 className="text-white font-bold text-lg mb-2">{item.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============ 4. SOBRE NOSOTROS ============ */}
      <section id="sobre-nosotros" className="py-20 container mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div className="relative group">
            <div className="absolute -inset-4 bg-cyan-500/20 rounded-[3rem] blur-2xl opacity-50 group-hover:opacity-100 transition duration-1000" />
            <div className="relative rounded-[3rem] overflow-hidden border border-white/10 aspect-square">
              <img
                src="/home1.png"
                alt="Equipo de Ushuaia Bike Rental en los senderos patagónicos"
                className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700"
              />
            </div>
            <div className="absolute -bottom-6 -right-6 bg-slate-900 border border-cyan-500/50 p-6 rounded-3xl shadow-2xl">
              <p className="text-4xl font-black text-cyan-400 leading-none">{t("About.badge1")}</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                {t("About.badge2")}
              </p>
            </div>
          </div>

          <div className="space-y-8">
            <div>
              <h2 className="text-5xl font-black text-white uppercase tracking-tighter mb-4 leading-none">
                {t("About.title1")} <br />{" "}
                <span className="text-cyan-400 italic">{t("About.title2")}</span>
              </h2>
              <div className="w-20 h-1.5 bg-cyan-500 rounded-full" />
            </div>

            <div className="space-y-6 text-slate-400 text-lg leading-relaxed font-light">
              <p>{t("About.p1")}</p>
              <p>{t("About.p2")}</p>
            </div>

            <div className="grid grid-cols-2 gap-8 pt-4">
              <div>
                <h4 className="text-white font-bold uppercase text-xs tracking-widest mb-2 italic">
                  {t("About.m_title")}
                </h4>
                <p className="text-sm text-slate-500">{t("About.m_desc")}</p>
              </div>
              <div>
                <h4 className="text-white font-bold uppercase text-xs tracking-widest mb-2 italic">
                  {t("About.f_title")}
                </h4>
                <p className="text-sm text-slate-500">{t("About.f_desc")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ 5. CATÁLOGO DINÁMICO CON DISPONIBILIDAD POR FECHA ============ */}
      <section id="catalogo" className="py-20 container mx-auto px-6">
        <div className="text-center mb-10">
          <h2 className="text-4xl md:text-5xl font-black text-white uppercase tracking-tighter mb-4">
            {t("Catalog.title1")} <span className="text-cyan-400 italic">{t("Catalog.title2")}</span>
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto">{t("Catalog.subtitle")}</p>
          <p className="text-xs text-cyan-400/90 mt-2 font-medium">{t("Catalog.included")}</p>
        </div>

        {/* Buscador de fechas y modalidad */}
        <div className="max-w-3xl mx-auto mb-10 bg-slate-900/80 border border-white/10 rounded-3xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label
              htmlFor="fecha-salida-filtro"
              className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1 ml-1"
            >
              {t("Catalog.date_label")}
            </label>
            <input
              id="fecha-salida-filtro"
              name="fechaInicioFiltro"
              type="date"
              min={getTodayIsoDate()}
              value={fechaFiltro}
              onChange={(e) => handleSyncFechaFiltro(e.target.value)}
              className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-cyan-500"
            />
          </div>

          <div>
            <span className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1 ml-1">
              {t("Catalog.duration_label")}
            </span>
            <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => handleSyncModalidadFiltro("DIARIO")}
                className={`py-2 rounded-lg text-xs font-bold transition ${modalidadFiltro === "DIARIO"
                  ? "bg-cyan-500 text-slate-950"
                  : "text-slate-400 hover:text-white"
                  }`}
              >
                {t("Catalog.modality_day")}
              </button>
              <button
                type="button"
                onClick={() => handleSyncModalidadFiltro("MEDIO_DIA")}
                className={`py-2 rounded-lg text-xs font-bold transition ${modalidadFiltro === "MEDIO_DIA"
                  ? "bg-cyan-500 text-slate-950"
                  : "text-slate-400 hover:text-white"
                  }`}
              >
                {t("Catalog.modality_half")}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="dias-filtro"
              className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1 ml-1"
            >
              {t("Catalog.days_label")}
            </label>
            <input
              id="dias-filtro"
              name="diasFiltro"
              type="number"
              min="1"
              max="30"
              disabled={modalidadFiltro === "MEDIO_DIA"}
              value={modalidadFiltro === "MEDIO_DIA" ? 1 : diasFiltro}
              onChange={(e) => handleSyncDiasFiltro(parseInt(e.target.value) || 1)}
              className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm font-bold text-white disabled:opacity-40 outline-none focus:ring-1 focus:ring-cyan-500"
            />
          </div>
        </div>

        <Tabs defaultValue="TODOS" className="w-full">
          <TabsList className="flex flex-wrap justify-center bg-transparent gap-2 mb-10">
            {CATEGORIAS.map((cat) => (
              <TabsTrigger
                key={cat}
                value={cat}
                className="px-6 py-2 rounded-full border border-slate-800 data-[state=active]:bg-cyan-500 data-[state=active]:text-slate-900 data-[state=active]:font-black transition-all"
              >
                {cat === "TODOS"
                  ? t("Catalog.all_categories")
                  : cat === "PRO DOBLE" && isEn
                    ? "FULL SUSPENSION"
                    : cat}
              </TabsTrigger>
            ))}
          </TabsList>

          {loadingFleet ? (
            <div className="text-center py-16 text-slate-400 text-sm">{t("Catalog.checking")}</div>
          ) : (
            CATEGORIAS.map((cat) => {
              const filtered = bicicletas.filter(
                (b) => (cat === "TODOS" || b.categoria === cat) && b.stock > 0
              );

              return (
                <TabsContent
                  key={cat}
                  value={cat}
                  className="grid lg:grid-cols-3 md:grid-cols-2 gap-8"
                >
                  {filtered.map((bici) => {
                    const tallesList = parseTalles(bici.talles);
                    const activePrice =
                      modalidadFiltro === "MEDIO_DIA"
                        ? bici.medio || Math.round(bici.diario * 0.65)
                        : bici.diario;

                    return (
                      <div
                        key={bici._id}
                        className="group relative bg-slate-900/20 rounded-[3rem] border border-white/5 overflow-hidden transition-all duration-500 hover:bg-slate-900/40 hover:border-cyan-500/30 hover:-translate-y-1 flex flex-col"
                      >
                        <div className="relative aspect-[4/3] overflow-hidden bg-slate-950">
                          {bici.imagenUrl ? (
                            <img
                              src={bici.imagenUrl}
                              alt={`Alquiler de bicicleta ${bici.nombre} en Ushuaia`}
                              className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-700 font-bold text-xs uppercase tracking-widest">
                              Sin imagen
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-[#0f172a] to-transparent opacity-90" />

                          <div className="absolute top-6 left-6 flex flex-col gap-2">
                            <span className="bg-cyan-500 text-slate-900 text-[9px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest shadow-xl w-fit">
                              {bici.categoria}
                            </span>
                            {bici.stock <= 2 ? (
                              <span className="bg-red-500/20 text-red-400 border border-red-500/30 text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest animate-pulse w-fit">
                                {t("Catalog.last_units", { count: bici.stock })}
                              </span>
                            ) : (
                              <span className="bg-slate-900/80 backdrop-blur-md text-emerald-400 text-[9px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest border border-white/10 shadow-xl w-fit">
                                {t("Catalog.available")} ({bici.stock})
                              </span>
                            )}
                          </div>

                          <div className="absolute bottom-6 left-6 right-6">
                            <h3 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tighter leading-none mb-1">
                              {bici.nombre}
                            </h3>
                            <div className="flex items-end gap-3">
                              <p className="text-3xl font-light text-cyan-400">
                                ${activePrice?.toLocaleString("es-AR")}{" "}
                                <span className="text-xs text-slate-400 font-bold tracking-widest">
                                  {modalidadFiltro === "MEDIO_DIA"
                                    ? t("Catalog.half_day")
                                    : t("Catalog.day")}
                                </span>
                              </p>
                              {modalidadFiltro === "DIARIO" && bici.medio && (
                                <p className="text-sm text-slate-500 pb-1">
                                  ${bici.medio?.toLocaleString("es-AR")}{" "}
                                  <span className="text-[10px]">{t("Catalog.half_day")}</span>
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="p-6 pt-4 flex-grow flex flex-col gap-3">
                          {(bici.transmision || bici.horquilla || bici.rodado) && (
                            <p className="text-[11px] text-slate-400">
                              {[
                                bici.rodado ? `R${bici.rodado}` : "",
                                bici.transmision || "",
                                bici.horquilla || "",
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          )}

                          {/* Selector de talle */}
                          {tallesList.length > 0 && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold uppercase text-slate-400">
                                {t("Catalog.size_label")}:
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {tallesList.map((sz) => (
                                  <button
                                    key={sz}
                                    type="button"
                                    onClick={() => setTalleBici(bici._id, sz)}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition ${bici.talleSel === sz
                                      ? "bg-cyan-500 text-slate-950 border-cyan-400"
                                      : "bg-slate-950 text-slate-300 border-white/10 hover:border-cyan-500/40"
                                      }`}
                                  >
                                    {sz}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Selector de cantidad */}
                          <div className="flex items-center justify-between bg-black/40 p-2 rounded-2xl border border-white/5">
                            <button
                              type="button"
                              onClick={() => ajustarCantSel(bici._id, "restar")}
                              className="w-10 h-10 bg-slate-800 rounded-xl hover:bg-cyan-500 hover:text-black transition-colors flex items-center justify-center"
                            >
                              <Minus size={14} />
                            </button>
                            <span className="font-bold text-lg">{bici.cantSel}</span>
                            <button
                              type="button"
                              onClick={() => ajustarCantSel(bici._id, "sumar")}
                              className="w-10 h-10 bg-slate-800 rounded-xl hover:bg-cyan-500 hover:text-black transition-colors flex items-center justify-center"
                            >
                              <Plus size={14} />
                            </button>
                          </div>

                          <Button
                            type="button"
                            onClick={() => agregarAlCarrito(bici)}
                            className="w-full rounded-full py-5 bg-cyan-500 text-slate-900 font-black uppercase tracking-widest hover:bg-white hover:scale-[1.02] transition-all shadow-xl shadow-cyan-500/20"
                          >
                            {t("Catalog.reserve_btn")}
                          </Button>
                        </div>
                      </div>
                    );
                  })}

                  {filtered.length === 0 && (
                    <div className="col-span-full text-center py-20 text-slate-500">
                      <p className="text-4xl mb-4">🚲</p>
                      <p className="font-bold uppercase tracking-widest text-sm">
                        {t("Catalog.empty")}
                      </p>
                      <p className="text-xs mt-2">{t("Catalog.empty_sub")}</p>
                    </div>
                  )}
                </TabsContent>
              );
            })
          )}
        </Tabs>
      </section>

      {/* ============ 6. RUTAS RECOMENDADAS + MAPA GPS EN VIVO ============ */}
      <section id="rutas" className="py-24 bg-slate-950/50 border-y border-white/5">
        <div className="container mx-auto px-6 space-y-10">
          <div className="text-center">
            <h2 className="text-4xl md:text-5xl font-black text-white uppercase tracking-tighter mb-4">
              {t("Routes.title1")} <span className="text-cyan-400 italic">{t("Routes.title2")}</span>
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto">{t("Routes.subtitle")}</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {rutas.map((ruta) => {
              const estadoUi = getRutaEstadoUi(ruta.estado);
              const isSelected = selectedRouteSlug === ruta.slug;
              return (
                <div
                  key={ruta._id || ruta.slug}
                  onClick={() => setSelectedRouteSlug(ruta.slug)}
                  className={`cursor-pointer group relative rounded-[2rem] overflow-hidden border p-6 transition-all duration-300 space-y-4 ${isSelected
                    ? "bg-slate-900 border-cyan-500/70 shadow-2xl shadow-cyan-950/40"
                    : "bg-slate-900/50 border-slate-800 hover:border-cyan-500/30"
                    }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider border ${estadoUi.cls}`}
                    >
                      {estadoUi.icon}
                      {estadoUi.label}
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {ruta.dificultad}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: ruta.colorHex || "#22d3ee" }}
                      />
                      <h3 className="text-2xl font-bold text-white leading-tight">{ruta.nombre}</h3>
                    </div>
                    <p className="text-sm text-slate-400 mt-2 line-clamp-2">
                      {isEn && ruta.descripcionEn ? ruta.descripcionEn : ruta.descripcion}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-slate-300 text-xs">
                    <span className="flex items-center gap-1">
                      <Clock size={13} className="text-cyan-400" /> {ruta.duracion}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin size={13} className="text-cyan-400" /> {ruta.distanciaKm} km
                    </span>
                    <span className="flex items-center gap-1">
                      <Mountain size={13} className="text-cyan-400" /> +{ruta.desnivelM} m
                    </span>
                  </div>

                  <Link
                    href={`/${locale}/rutas/${ruta.slug}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-cyan-400 hover:text-cyan-300 pt-1"
                  >
                    <Navigation size={13} />
                    {t("Routes.follow_gps")}
                  </Link>
                </div>
              );
            })}
          </div>

          {/* Mapa GPS en vivo embebido */}
          {rutas.length > 0 && (
            <div className="space-y-4">
              <RouteLiveMap
                rutas={rutas}
                selectedSlug={selectedRouteSlug}
                onSelectSlug={setSelectedRouteSlug}
                whatsappNumero={whatsappNumero}
                locale={locale}
                heightClass="h-[440px] sm:h-[520px]"
              />
              <div className="text-center">
                <Link
                  href={`/${locale}/rutas`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-slate-900 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10 text-xs font-bold uppercase tracking-wider transition"
                >
                  <Navigation size={14} />
                  {t("Routes.view_all")}
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ============ 7. TESTIMONIOS ============ */}
      <section id="testimonios" className="py-24 container mx-auto px-6">
        <div className="text-center mb-14">
          <h2 className="text-4xl md:text-5xl font-black text-white uppercase tracking-tighter mb-4">
            {t("Testimonials.title1")}{" "}
            <span className="text-cyan-400 italic">{t("Testimonials.title2")}</span>
          </h2>
          <p className="text-slate-400">{t("Testimonials.subtitle")}</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {testimonios.map((item, i) => (
            <div
              key={i}
              className="bg-slate-900/50 border border-white/5 p-8 rounded-3xl hover:border-cyan-500/20 transition-all hover:-translate-y-1 duration-300"
            >
              <div className="flex gap-0.5 mb-5">
                {Array.from({ length: item.stars }).map((_, j) => (
                  <Star key={j} size={16} className="text-amber-400 fill-amber-400" />
                ))}
              </div>
              <p className="text-slate-300 italic leading-relaxed text-sm">"{item.texto}"</p>
              <div className="mt-6 pt-4 border-t border-white/5">
                <p className="font-bold text-white text-sm">{item.autor}</p>
                <p className="text-xs text-slate-500 mt-0.5">{item.ciudad}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ============ MODAL DE RESERVA ============ */}
      <Dialog
        open={isModalOpen}
        onOpenChange={(val) => {
          setIsModalOpen(val);
          if (!val) setReservaExitosa(false);
        }}
      >
        <DialogContent className="bg-slate-950 border-white/10 text-white rounded-[2rem] max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl p-0 border">
          {reservaExitosa ? (
            <div className="p-10 text-center flex flex-col items-center">
              <CheckCircle size={72} className="text-cyan-400 mb-5" />
              <h2 className="text-3xl font-black uppercase tracking-tighter">
                {t("Modal.success_title")}
              </h2>
              <p className="text-slate-400 mt-4 text-sm">
                {t("Modal.success_p1")}{" "}
                <span className="text-white font-bold">{formData.nombre}</span>,{" "}
                {t("Modal.success_p2")}{" "}
                <span className="text-cyan-400">{formData.email}</span>.
              </p>
              {lastWhatsappUrl && (
                <a
                  href={lastWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 w-full py-4 rounded-2xl bg-[#25D366] hover:bg-[#20ba5a] text-white font-black uppercase text-xs flex items-center justify-center gap-2 transition"
                >
                  <MessageCircle size={16} className="fill-current" />
                  {t("Modal.whatsapp_btn")}
                </a>
              )}
              <Button
                type="button"
                onClick={() => {
                  setIsModalOpen(false);
                  setReservaExitosa(false);
                }}
                className="mt-3 bg-white text-black w-full py-5 rounded-2xl font-bold uppercase tracking-widest hover:bg-cyan-400 transition-colors"
              >
                {t("Modal.success_btn")}
              </Button>
            </div>
          ) : (
            <div className="p-6 sm:p-8">
              <DialogHeader className="mb-4">
                <DialogTitle className="text-2xl sm:text-3xl font-black uppercase italic text-cyan-400 tracking-tighter">
                  {t("Modal.title")}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-2.5 mb-5 max-h-[160px] overflow-y-auto pr-1">
                {carrito.map((item) => (
                  <div
                    key={`${item._id}-${item.talle}`}
                    className="flex justify-between bg-white/5 p-3.5 rounded-2xl items-center border border-white/5"
                  >
                    <div>
                      <p className="font-bold uppercase text-sm">{item.nombre}</p>
                      <p className="text-[11px] text-slate-400">
                        {t("Modal.qty")}: {item.cantidad}
                        {item.talle ? ` · ${t("Modal.size_label")}: ${item.talle}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className="font-black text-cyan-400">
                        ${(getItemUnitPrice(item) * item.cantidad).toLocaleString("es-AR")}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setCarrito(
                            carrito.filter((c) => !(c._id === item._id && c.talle === item.talle))
                          )
                        }
                        className="text-red-500 p-2 hover:bg-red-500/10 rounded-full transition-colors"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {carrito.length === 0 ? (
                <p className="text-center text-slate-500 text-sm py-8">{t("Modal.empty")}</p>
              ) : (
                <form onSubmit={handleFinalizar} className="space-y-3.5 border-t border-white/5 pt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      placeholder={t("Modal.name")}
                      className="bg-slate-900 border border-white/10 p-3.5 rounded-2xl outline-none focus:ring-1 ring-cyan-500 text-sm"
                      value={formData.nombre}
                      onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    />
                    <input
                      required
                      type="email"
                      placeholder={t("Modal.email")}
                      className="bg-slate-900 border border-white/10 p-3.5 rounded-2xl outline-none focus:ring-1 ring-cyan-500 text-sm"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      type="tel"
                      placeholder={t("Modal.phone")}
                      className="bg-slate-900 border border-white/10 p-3.5 rounded-2xl outline-none focus:ring-1 ring-cyan-500 text-sm"
                      value={formData.telefono}
                      onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                    />
                    <input
                      placeholder={t("Modal.hotel")}
                      className="bg-slate-900 border border-white/10 p-3.5 rounded-2xl outline-none focus:ring-1 ring-cyan-500 text-sm"
                      value={formData.alojamiento}
                      onChange={(e) => setFormData({ ...formData, alojamiento: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 font-bold ml-1 uppercase">
                        {t("Modal.modality_label")}
                      </label>
                      <select
                        value={formData.modalidad}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            modalidad: e.target.value as "DIARIO" | "MEDIO_DIA",
                            dias: e.target.value === "MEDIO_DIA" ? 1 : formData.dias,
                          })
                        }
                        className="w-full bg-slate-900 border border-white/10 p-3.5 rounded-2xl text-xs font-bold text-white outline-none focus:ring-1 ring-cyan-500"
                      >
                        <option value="DIARIO">{t("Modal.modality_day")}</option>
                        <option value="MEDIO_DIA">{t("Modal.modality_half")}</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 font-bold ml-1 uppercase">
                        {t("Modal.date")}
                      </label>
                      <input
                        required
                        type="date"
                        min={getTodayIsoDate()}
                        value={formData.fechaInicio}
                        onChange={(e) =>
                          setFormData({ ...formData, fechaInicio: e.target.value })
                        }
                        className="w-full bg-slate-900 border border-white/10 p-3.5 rounded-2xl text-xs outline-none focus:ring-1 ring-cyan-500"
                      />
                    </div>
                  </div>

                  {formData.modalidad === "DIARIO" && (
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 font-bold ml-1 uppercase">
                        {t("Modal.days")}
                      </label>
                      <input
                        required
                        type="number"
                        min="1"
                        max="30"
                        className="w-full bg-slate-900 border border-white/10 p-3.5 rounded-2xl text-sm font-bold outline-none focus:ring-1 ring-cyan-500"
                        value={formData.dias}
                        onChange={(e) =>
                          setFormData({ ...formData, dias: parseInt(e.target.value) || 1 })
                        }
                      />
                    </div>
                  )}

                  {/* Extras opcionales */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-slate-400 font-bold ml-1 uppercase">
                      {t("Modal.extras_label")}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {[t("Modal.extra_seat"), t("Modal.extra_bags"), t("Modal.extra_rack")].map(
                        (ex) => {
                          const active = formData.extras.includes(ex);
                          return (
                            <button
                              key={ex}
                              type="button"
                              onClick={() => toggleExtra(ex)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${active
                                ? "bg-cyan-500/20 border-cyan-500 text-cyan-300"
                                : "bg-slate-900 border-white/10 text-slate-400 hover:text-white"
                                }`}
                            >
                              {active ? "✓ " : "+ "}
                              {ex}
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    placeholder={t("Modal.notes")}
                    value={formData.notasCliente}
                    onChange={(e) => setFormData({ ...formData, notasCliente: e.target.value })}
                    className="w-full bg-slate-900 border border-white/10 p-3 rounded-2xl text-xs text-white outline-none focus:ring-1 ring-cyan-500"
                  />

                  {pagoInApp && (
                    <div className="space-y-2 pt-1">
                      <label className="text-[10px] text-slate-400 font-bold ml-1 tracking-widest uppercase">
                        {t("Modal.payment")}
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, metodoPago: "EFECTIVO" })}
                          className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${formData.metodoPago === "EFECTIVO"
                            ? "bg-cyan-500/10 border-cyan-500 text-cyan-400"
                            : "bg-slate-900 border-white/5 text-slate-500 hover:border-white/20"
                            }`}
                        >
                          <Banknote size={18} />
                          <span className="text-[10px] font-bold uppercase">{t("Modal.cash")}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, metodoPago: "TARJETA" })}
                          className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${formData.metodoPago === "TARJETA"
                            ? "bg-cyan-500/10 border-cyan-500 text-cyan-400"
                            : "bg-slate-900 border-white/5 text-slate-500 hover:border-white/20"
                            }`}
                        >
                          <CreditCard size={18} />
                          <span className="text-[10px] font-bold uppercase">{t("Modal.card")}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Waiver / Términos reales */}
                  <div className="flex items-start gap-3 bg-slate-900/50 p-3.5 rounded-2xl border border-white/10">
                    <input
                      type="checkbox"
                      required
                      id="terminos"
                      className="mt-1 w-4 h-4 rounded border-slate-700 bg-slate-800 text-cyan-500 focus:ring-cyan-500"
                      checked={formData.aceptoTerminos}
                      onChange={(e) =>
                        setFormData({ ...formData, aceptoTerminos: e.target.checked })
                      }
                    />
                    <label
                      htmlFor="terminos"
                      className="text-xs text-slate-400 leading-relaxed select-none"
                    >
                      {t("Modal.accept_terms_prefix")}{" "}
                      <button
                        type="button"
                        onClick={() => setTermsOpen(true)}
                        className="text-cyan-400 hover:underline font-semibold"
                      >
                        {t("Modal.accept_terms_link")}
                      </button>
                      .
                    </label>
                  </div>

                  <div className="pt-3 border-t border-white/5 flex justify-between items-center gap-4">
                    <div>
                      <span className="text-slate-400 font-bold uppercase text-[10px] block">
                        {t("Modal.total")} (
                        {formData.modalidad === "MEDIO_DIA"
                          ? "5hs"
                          : `${formData.dias} ${isEn ? "d" : "día(s)"}`}
                        )
                      </span>
                      <span className="text-2xl sm:text-3xl font-black text-cyan-400 tracking-tighter">
                        ${calcularTotal().toLocaleString("es-AR")}
                      </span>
                    </div>

                    <Button
                      disabled={loading}
                      type="submit"
                      className={
                        pagoInApp
                          ? "bg-cyan-500 px-6 py-6 rounded-3xl text-black font-black uppercase text-xs shadow-xl hover:bg-white transition-all flex-shrink-0"
                          : "bg-[#25D366] hover:bg-[#20ba5a] px-5 py-6 rounded-3xl text-white font-black uppercase text-xs shadow-xl flex items-center gap-2 flex-shrink-0"
                      }
                    >
                      {loading ? (
                        t("Modal.saving")
                      ) : pagoInApp ? (
                        t("Modal.confirm")
                      ) : (
                        <>
                          <MessageCircle size={16} className="fill-current" />
                          {t("Modal.whatsapp_btn")}
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ============ MODAL DE TÉRMINOS Y WAIVER ============ */}
      <Dialog open={termsOpen} onOpenChange={setTermsOpen}>
        <DialogContent className="bg-slate-950 border border-white/10 text-slate-200 rounded-3xl max-w-md p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-cyan-400">
              {t("Modal.terms_title")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-xs text-slate-300 leading-relaxed pt-2">
            <p>{t("Modal.terms_p1")}</p>
            <p>{t("Modal.terms_p2")}</p>
            <p>{t("Modal.terms_p3")}</p>
            <p>{t("Modal.terms_p4")}</p>
          </div>
          <Button
            type="button"
            onClick={() => setTermsOpen(false)}
            className="mt-4 w-full rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold"
          >
            {t("Modal.terms_close")}
          </Button>
        </DialogContent>
      </Dialog>

      {/* ============ FOOTER ============ */}
      <footer id="contacto" className="py-20 border-t border-slate-900 bg-[#080d1a]">
        <div className="container mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-4 mb-6">
            <div className="w-12 h-12 overflow-hidden rounded-full border border-slate-800 bg-slate-900">
              <img
                src="/bikerental-logo.png"
                alt="Logo"
                className="w-full h-full object-cover invert opacity-50"
              />
            </div>
            <div className="text-left">
              <p className="font-black text-white text-sm uppercase tracking-tighter leading-none">
                USHUAIA
              </p>
              <p className="text-[10px] text-cyan-500/60 font-bold tracking-widest uppercase">
                Bike Rental
              </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-6 text-xs text-slate-500 uppercase tracking-widest mb-8">
            <a href="#catalogo" className="hover:text-slate-300 transition-colors">
              {t("Footer.catalog")}
            </a>
            <Link href={`/${locale}/rutas`} className="hover:text-slate-300 transition-colors">
              {t("Footer.routes")}
            </Link>
            <a href="#sobre-nosotros" className="hover:text-slate-300 transition-colors">
              {t("Footer.about")}
            </a>
            <a
              href={whatsappUrlGenerico}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-300 transition-colors"
            >
              WhatsApp
            </a>
          </div>

          <p className="text-slate-600 text-xs uppercase tracking-widest">{t("Footer.rights")}</p>
        </div>
      </footer>
    </div>
  );
}
