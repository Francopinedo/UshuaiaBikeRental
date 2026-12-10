"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import {
  Bike,
  Trash2,
  PlusCircle,
  RefreshCw,
  Image as ImageIcon,
  Pencil,
  MessageCircle,
  CreditCard,
  ToggleLeft,
  ToggleRight,
  Settings,
  MapPin,
  ClipboardList,
  Save,
  Phone,
} from "lucide-react";
import {
  RutaDificultad,
  RutaEstado,
  RutaItem,
  RutaPoint,
  RutaWaypoint,
} from "@/types/ruta";

const AdminRouteEditor = dynamic(() => import("@/components/AdminRouteEditor"), {
  ssr: false,
  loading: () => (
    <div className="h-[380px] rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-xs text-zinc-400">
      Cargando editor de mapas...
    </div>
  ),
});

type AdminTab = "flota" | "reservas" | "rutas";

interface ReservaAdminItem {
  _id: string;
  reservaGrupoId?: string;
  bicicletaId?: { _id: string; nombre: string; categoria?: string } | null;
  cantidad: number;
  talle?: string;
  modalidad?: "DIARIO" | "MEDIO_DIA";
  nombreCliente: string;
  email: string;
  telefono?: string;
  alojamiento?: string;
  extras?: string[];
  notasCliente?: string;
  fechaInicio: string;
  fechaFin: string;
  dias: number;
  metodoPago: string;
  total: number;
  estado: "PENDIENTE" | "CONFIRMADA" | "ACTIVA" | "FINALIZADA" | "CANCELADA";
  notasAdmin?: string;
}

export default function AdminForm({ userName }: { userName: string }) {
  const [activeTab, setActiveTab] = useState<AdminTab>("flota");
  const [loading, setLoading] = useState(false);

  // Configuración general
  const [pagoInApp, setPagoInApp] = useState(false);
  const [whatsappNumero, setWhatsappNumero] = useState("5492901655210");
  const [toggleLoading, setToggleLoading] = useState(false);
  const [savingWsp, setSavingWsp] = useState(false);

  // Flota
  const [bicicletas, setBicicletas] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    nombre: "",
    categoria: "STANDARD",
    diario: "",
    medio: "",
    talles: "",
    rodado: 29,
    transmision: "",
    horquilla: "",
    uso: "",
    imagenUrl: "",
    stock: 1,
    disponible: true,
  });

  // Reservas
  const [reservas, setReservas] = useState<ReservaAdminItem[]>([]);
  const [filtroEstadoReserva, setFiltroEstadoReserva] = useState<string>("TODAS");

  // Rutas
  const [rutas, setRutas] = useState<RutaItem[]>([]);
  const [editingRutaId, setEditingRutaId] = useState<string | null>(null);
  const [rutaLoading, setRutaLoading] = useState(false);
  const [rutaForm, setRutaForm] = useState<{
    nombre: string;
    dificultad: RutaDificultad;
    estado: RutaEstado;
    duracion: string;
    distanciaKm: number;
    desnivelM: number;
    colorHex: string;
    imagenUrl: string;
    descripcion: string;
    descripcionEn: string;
    activa: boolean;
    puntos: RutaPoint[];
    waypoints: RutaWaypoint[];
  }>({
    nombre: "",
    dificultad: "MODERADO",
    estado: "ABIERTO",
    duracion: "2-3 hs",
    distanciaKm: 0,
    desnivelM: 120,
    colorHex: "#22d3ee",
    imagenUrl: "/glaciar.jpg",
    descripcion: "",
    descripcionEn: "",
    activa: true,
    puntos: [],
    waypoints: [],
  });

  useEffect(() => {
    fetchBicicletas();
    fetchConfig();
    fetchReservas();
    fetchRutas();
  }, []);

  const fetchBicicletas = async () => {
    const res = await fetch("/api/bicicletas");
    if (res.ok) setBicicletas(await res.json());
  };

  const fetchConfig = async () => {
    try {
      const res = await fetch("/api/admin/config");
      const data = await res.json();
      setPagoInApp(Boolean(data.habilitado));
      if (data.whatsappNumero) setWhatsappNumero(data.whatsappNumero);
    } catch (error) {
      console.error("Error cargando configuración:", error);
    }
  };

  const fetchReservas = async () => {
    try {
      const res = await fetch("/api/reservas");
      if (res.ok) setReservas(await res.json());
    } catch (error) {
      console.error("Error cargando reservas:", error);
    }
  };

  const fetchRutas = async () => {
    try {
      const res = await fetch("/api/rutas?all=1");
      if (res.ok) setRutas(await res.json());
    } catch (error) {
      console.error("Error cargando rutas:", error);
    }
  };

  const handleTogglePago = async () => {
    setToggleLoading(true);
    const nuevoEstado = !pagoInApp;
    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ habilitado: nuevoEstado }),
      });
      if (res.ok) {
        setPagoInApp(nuevoEstado);
      } else {
        alert("Error al actualizar la configuración");
      }
    } catch {
      alert("Error de conexión");
    } finally {
      setToggleLoading(false);
    }
  };

  const handleSaveWhatsapp = async () => {
    setSavingWsp(true);
    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whatsappNumero }),
      });
      if (res.ok) {
        const data = await res.json();
        setWhatsappNumero(data.whatsappNumero);
        alert("Número de WhatsApp actualizado");
      } else {
        alert("No se pudo guardar el número");
      }
    } catch {
      alert("Error de conexión");
    } finally {
      setSavingWsp(false);
    }
  };

  // === Handlers Flota ===
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setForm({ ...form, imagenUrl: reader.result as string });
      reader.readAsDataURL(file);
    }
  };

  const handleSubmitBici = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/bicicletas", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { ...form, _id: editingId } : form),
      });

      if (res.ok) {
        fetchBicicletas();
        alert(editingId ? "¡Actualizado con éxito!" : "¡Bicicleta agregada!");
        setEditingId(null);
        resetForm();
      } else {
        const errorData = await res.json();
        alert("Error: " + errorData.error);
      }
    } catch (err) {
      console.error("Error en la petición:", err);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({
      nombre: "",
      categoria: "STANDARD",
      diario: "",
      medio: "",
      talles: "",
      rodado: 29,
      transmision: "",
      horquilla: "",
      uso: "",
      stock: 1,
      imagenUrl: "",
      disponible: true,
    });
  };

  const deleteBici = async (id: string) => {
    if (!confirm("¿Eliminar bicicleta?")) return;
    await fetch(`/api/bicicletas/${id}`, { method: "DELETE" });
    fetchBicicletas();
  };

  const handleEditBici = (b: any) => {
    setEditingId(b._id);
    setForm({
      nombre: b.nombre,
      categoria: b.categoria,
      diario: b.diario,
      medio: b.medio,
      talles: b.talles,
      rodado: b.rodado,
      transmision: b.transmision,
      horquilla: b.horquilla,
      uso: b.uso || "",
      imagenUrl: b.imagenUrl,
      stock: b.stock,
      disponible: b.disponible,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // === Handlers Reservas ===
  const handleUpdateReservaEstado = async (id: string, estado: string) => {
    const res = await fetch(`/api/reservas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado }),
    });
    if (res.ok) {
      fetchReservas();
    } else {
      alert("No se pudo actualizar el estado de la reserva");
    }
  };

  const handleDeleteReserva = async (id: string) => {
    if (!confirm("¿Eliminar esta reserva?")) return;
    const res = await fetch(`/api/reservas/${id}`, { method: "DELETE" });
    if (res.ok) fetchReservas();
  };

  // === Handlers Rutas ===
  const resetRutaForm = () => {
    setEditingRutaId(null);
    setRutaForm({
      nombre: "",
      dificultad: "MODERADO",
      estado: "ABIERTO",
      duracion: "2-3 hs",
      distanciaKm: 0,
      desnivelM: 120,
      colorHex: "#22d3ee",
      imagenUrl: "/glaciar.jpg",
      descripcion: "",
      descripcionEn: "",
      activa: true,
      puntos: [],
      waypoints: [],
    });
  };

  const handleSubmitRuta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rutaForm.puntos.length < 2) {
      alert("Marcá al menos 2 puntos en el mapa o importá un archivo GPX/KML.");
      return;
    }
    setRutaLoading(true);
    try {
      const url = editingRutaId ? `/api/rutas/${editingRutaId}` : "/api/rutas";
      const method = editingRutaId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rutaForm),
      });
      if (res.ok) {
        await fetchRutas();
        alert(editingRutaId ? "Ruta actualizada" : "Ruta creada en el mapa");
        resetRutaForm();
      } else {
        const err = await res.json();
        alert("Error: " + (err.error || "No se pudo guardar la ruta"));
      }
    } finally {
      setRutaLoading(false);
    }
  };

  const handleEditRuta = (r: RutaItem) => {
    setEditingRutaId(r._id);
    setRutaForm({
      nombre: r.nombre,
      dificultad: r.dificultad,
      estado: r.estado,
      duracion: r.duracion,
      distanciaKm: r.distanciaKm,
      desnivelM: r.desnivelM,
      colorHex: r.colorHex || "#22d3ee",
      imagenUrl: r.imagenUrl || "/glaciar.jpg",
      descripcion: r.descripcion,
      descripcionEn: r.descripcionEn || "",
      activa: r.activa,
      puntos: r.puntos || [],
      waypoints: r.waypoints || [],
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleQuickEstadoRuta = async (id: string, estado: RutaEstado) => {
    const res = await fetch(`/api/rutas/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado }),
    });
    if (res.ok) fetchRutas();
  };

  const handleDeleteRuta = async (id: string) => {
    if (!confirm("¿Eliminar esta ruta del mapa?")) return;
    const res = await fetch(`/api/rutas/${id}`, { method: "DELETE" });
    if (res.ok) fetchRutas();
  };

  const reservasFiltradas =
    filtroEstadoReserva === "TODAS"
      ? reservas
      : reservas.filter((r) => r.estado === filtroEstadoReserva);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 p-4 sm:p-6 md:p-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ======== PANEL DE CONFIGURACIÓN ======== */}
        <div className="bg-slate-900/50 border border-white/5 p-6 rounded-[2rem] shadow-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <Settings size={18} className="text-slate-400" />
              <h2 className="text-sm font-black uppercase tracking-widest text-slate-400">
                Configuración del Sistema · Hola, {userName}
              </h2>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {/* Toggle Pago In-App */}
            <div className="flex items-center justify-between p-4 bg-slate-950/80 rounded-2xl border border-white/5">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2.5 rounded-xl transition-colors ${
                    pagoInApp ? "bg-cyan-500/10 text-cyan-400" : "bg-slate-800 text-slate-500"
                  }`}
                >
                  {pagoInApp ? <CreditCard size={20} /> : <MessageCircle size={20} />}
                </div>
                <div>
                  <p className="font-bold text-sm text-white">
                    {pagoInApp ? "Pago Online Habilitado" : "Coordinar por WhatsApp"}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 max-w-xs">
                    {pagoInApp
                      ? "Los clientes ven opción de pago online al confirmar."
                      : "Las reservas quedan registradas y el cliente coordina por WhatsApp."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleTogglePago}
                disabled={toggleLoading}
                className="relative flex-shrink-0 ml-3"
                title={pagoInApp ? "Desactivar pago in-app" : "Activar pago in-app"}
              >
                {pagoInApp ? (
                  <ToggleRight size={44} className="text-cyan-400 hover:text-cyan-300" />
                ) : (
                  <ToggleLeft size={44} className="text-slate-600 hover:text-slate-400" />
                )}
              </button>
            </div>

            {/* Teléfono WhatsApp configurable */}
            <div className="flex items-center justify-between gap-3 p-4 bg-slate-950/80 rounded-2xl border border-white/5">
              <div className="flex items-center gap-3 flex-grow">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400">
                  <Phone size={20} />
                </div>
                <div className="flex-grow">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    WhatsApp Oficial (código país sin +)
                  </label>
                  <input
                    type="text"
                    value={whatsappNumero}
                    onChange={(e) => setWhatsappNumero(e.target.value)}
                    placeholder="5492901655210"
                    className="mt-1 w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
              </div>
              <Button
                type="button"
                onClick={handleSaveWhatsapp}
                disabled={savingWsp}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs px-4 py-2 rounded-xl"
              >
                <Save size={14} className="mr-1.5" />
                {savingWsp ? "..." : "Guardar"}
              </Button>
            </div>
          </div>
        </div>

        {/* ======== TABS DE GESTIÓN ======== */}
        <div className="flex flex-wrap gap-2 bg-slate-900/60 border border-white/5 p-2 rounded-2xl w-fit">
          <button
            type="button"
            onClick={() => setActiveTab("flota")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition ${
              activeTab === "flota"
                ? "bg-cyan-500 text-slate-950"
                : "text-slate-400 hover:text-white hover:bg-slate-800/60"
            }`}
          >
            <Bike size={16} /> Flota ({bicicletas.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("reservas")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition ${
              activeTab === "reservas"
                ? "bg-cyan-500 text-slate-950"
                : "text-slate-400 hover:text-white hover:bg-slate-800/60"
            }`}
          >
            <ClipboardList size={16} /> Reservas ({reservas.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("rutas")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition ${
              activeTab === "rutas"
                ? "bg-cyan-500 text-slate-950"
                : "text-slate-400 hover:text-white hover:bg-slate-800/60"
            }`}
          >
            <MapPin size={16} /> Rutas en Mapa ({rutas.length})
          </button>
        </div>

        {/* ======== TAB 1: FLOTA ======== */}
        {activeTab === "flota" && (
          <div className="grid lg:grid-cols-2 gap-8">
            <div className="bg-slate-900/50 border border-white/5 p-8 rounded-[2.5rem] h-fit shadow-2xl">
              <div className="flex items-center gap-3 mb-8">
                {editingId ? <Pencil className="text-amber-500" /> : <PlusCircle className="text-cyan-500" />}
                <h1 className="text-2xl font-black text-white uppercase tracking-tighter">
                  {editingId ? "Editar Unidad" : "Nueva Unidad"}
                </h1>
              </div>

              <form onSubmit={handleSubmitBici} className="space-y-4">
                <div className="relative border-2 border-dashed border-white/10 rounded-2xl p-4 bg-slate-950/50">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="flex flex-col items-center gap-2">
                    {form.imagenUrl ? (
                      <img src={form.imagenUrl} className="h-32 object-contain" alt="Preview" />
                    ) : (
                      <>
                        <ImageIcon size={32} />
                        <span className="text-xs text-slate-500 uppercase font-bold tracking-widest">
                          Subir Foto
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <input
                  required
                  className="w-full bg-slate-950 border border-white/10 rounded-xl px-5 py-3 focus:ring-1 focus:ring-cyan-500 outline-none"
                  placeholder="Nombre"
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                />

                <div className="grid grid-cols-2 gap-4">
                  <select
                    className="bg-slate-950 border border-white/10 rounded-xl px-4 py-3 outline-none focus:ring-1 focus:ring-cyan-500"
                    value={form.categoria}
                    onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                  >
                    <option value="STANDARD">Standard</option>
                    <option value="PREMIUM">Premium</option>
                    <option value="PRO">Pro</option>
                    <option value="PRO DOBLE">Pro Doble</option>
                  </select>
                  <input
                    placeholder="Talles (ej: S, M, L)"
                    className="bg-slate-950 border border-white/10 rounded-xl px-5 py-3 outline-none focus:ring-1 focus:ring-cyan-500"
                    value={form.talles}
                    onChange={(e) => setForm({ ...form, talles: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-slate-500 ml-2">
                      Precio por Día ($)
                    </label>
                    <input
                      required
                      type="number"
                      min="0"
                      placeholder="3500"
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-5 py-3 outline-none focus:ring-1 focus:ring-cyan-500"
                      value={form.diario}
                      onChange={(e) => setForm({ ...form, diario: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-slate-500 ml-2">
                      Precio 5hs ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="2000"
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-5 py-3 outline-none focus:ring-1 focus:ring-cyan-500"
                      value={form.medio}
                      onChange={(e) => setForm({ ...form, medio: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-slate-500 ml-2">
                      Stock Total
                    </label>
                    <input
                      type="number"
                      min="1"
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-5 py-3 outline-none focus:ring-1 focus:ring-cyan-500"
                      value={form.stock}
                      onChange={(e) => setForm({ ...form, stock: parseInt(e.target.value) || 1 })}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-slate-500 ml-2">
                      Rodado
                    </label>
                    <input
                      type="number"
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-5 py-3 outline-none focus:ring-1 focus:ring-cyan-500"
                      value={form.rodado}
                      onChange={(e) => setForm({ ...form, rodado: parseInt(e.target.value) || 29 })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <input
                    placeholder="Transmisión"
                    className="bg-slate-950 border border-white/10 rounded-xl px-5 py-3 outline-none focus:ring-1 focus:ring-cyan-500"
                    value={form.transmision}
                    onChange={(e) => setForm({ ...form, transmision: e.target.value })}
                  />
                  <input
                    placeholder="Horquilla"
                    className="bg-slate-950 border border-white/10 rounded-xl px-5 py-3 outline-none focus:ring-1 focus:ring-cyan-500"
                    value={form.horquilla}
                    onChange={(e) => setForm({ ...form, horquilla: e.target.value })}
                  />
                </div>

                <div className="pt-4 space-y-3">
                  <Button
                    disabled={loading}
                    className={`w-full py-7 font-black uppercase tracking-widest transition-all shadow-lg ${
                      editingId
                        ? "bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-amber-500/20"
                        : "bg-cyan-500 hover:bg-cyan-600 text-slate-950 shadow-cyan-500/20"
                    }`}
                  >
                    {loading ? "Procesando..." : editingId ? "Actualizar Unidad" : "Guardar en Flota"}
                  </Button>

                  {editingId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        resetForm();
                      }}
                      className="w-full text-slate-500 hover:text-white text-[10px] uppercase font-black tracking-widest transition-colors"
                    >
                      Cancelar Edición
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold flex items-center gap-2 italic">
                  <Bike className="text-cyan-500" /> Flota Actual ({bicicletas.length})
                </h2>
                <button
                  type="button"
                  onClick={fetchBicicletas}
                  className="hover:rotate-180 transition-transform duration-500"
                >
                  <RefreshCw size={18} className="text-slate-500" />
                </button>
              </div>

              <div className="grid gap-3 overflow-y-auto max-h-[700px] pr-2">
                {bicicletas.map((b) => (
                  <div
                    key={b._id}
                    className={`bg-slate-900/80 border p-4 rounded-2xl flex items-center gap-4 group transition-all ${
                      editingId === b._id
                        ? "border-amber-500 shadow-lg shadow-amber-500/10"
                        : "border-white/5 hover:border-cyan-500/30"
                    }`}
                  >
                    <div className="w-16 h-12 bg-slate-950 rounded-lg overflow-hidden flex-shrink-0">
                      {b.imagenUrl ? (
                        <img src={b.imagenUrl} className="object-cover w-full h-full" alt={b.nombre} />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[8px] text-slate-700 font-bold">
                          SIN FOTO
                        </div>
                      )}
                    </div>

                    <div className="flex-grow">
                      <h3 className="font-bold text-white text-sm leading-tight">{b.nombre}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] uppercase text-cyan-500 font-black tracking-widest">
                          {b.categoria}
                        </span>
                        <span className="text-slate-700">|</span>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider ${
                            b.stock > 0 ? "text-slate-400" : "text-red-500"
                          }`}
                        >
                          Stock: {b.stock || 0}
                        </span>
                        {b.diario && (
                          <>
                            <span className="text-slate-700">|</span>
                            <span className="text-[10px] text-cyan-400 font-bold">${b.diario}/día</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => handleEditBici(b)}
                        className="p-2 text-cyan-500 hover:bg-cyan-500/10 rounded-lg transition-colors"
                      >
                        <Pencil size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBici(b._id)}
                        className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ======== TAB 2: RESERVAS ======== */}
        {activeTab === "reservas" && (
          <div className="bg-slate-900/50 border border-white/5 p-6 rounded-[2rem] space-y-5 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <ClipboardList className="text-cyan-400" /> Gestión de Reservas ({reservasFiltradas.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {["TODAS", "PENDIENTE", "CONFIRMADA", "ACTIVA", "FINALIZADA", "CANCELADA"].map((est) => (
                  <button
                    key={est}
                    type="button"
                    onClick={() => setFiltroEstadoReserva(est)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase transition ${
                      filtroEstadoReserva === est
                        ? "bg-cyan-500 text-slate-950"
                        : "bg-slate-950 text-slate-400 hover:text-white border border-white/5"
                    }`}
                  >
                    {est}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={fetchReservas}
                  className="p-2 rounded-xl bg-slate-950 border border-white/5 text-slate-400 hover:text-white"
                  title="Recargar reservas"
                >
                  <RefreshCw size={15} />
                </button>
              </div>
            </div>

            {reservasFiltradas.length === 0 ? (
              <p className="text-sm text-slate-400 py-8 text-center">
                No hay reservas registradas en esta vista.
              </p>
            ) : (
              <div className="grid gap-3">
                {reservasFiltradas.map((r) => (
                  <div
                    key={r._id}
                    className="bg-slate-950/80 border border-white/5 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-white text-sm">{r.nombreCliente}</span>
                        <span className="text-xs text-slate-400">({r.email})</span>
                        {r.telefono && (
                          <a
                            href={`https://wa.me/${r.telefono.replace(/[^\d]/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline"
                          >
                            <MessageCircle size={12} /> {r.telefono}
                          </a>
                        )}
                      </div>
                      <p className="text-xs text-cyan-300 font-semibold">
                        {r.cantidad}x {r.bicicletaId?.nombre || "Bicicleta"}{" "}
                        {r.talle ? `· Talle ${r.talle}` : ""}{" "}
                        · {r.modalidad === "MEDIO_DIA" ? "5hs (Medio día)" : `${r.dias} día(s)`} ·{" "}
                        <strong className="text-white">${r.total}</strong>
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Retiro:{" "}
                        {new Date(r.fechaInicio).toLocaleDateString("es-AR")} al{" "}
                        {new Date(r.fechaFin).toLocaleDateString("es-AR")} · Pago: {r.metodoPago}
                        {r.alojamiento ? ` · Hotel: ${r.alojamiento}` : ""}
                      </p>
                      {r.extras && r.extras.length > 0 && (
                        <p className="text-[11px] text-amber-300">Extras: {r.extras.join(", ")}</p>
                      )}
                      {r.notasCliente && (
                        <p className="text-[11px] text-slate-500 italic">Nota: {r.notasCliente}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 self-end md:self-center">
                      <select
                        value={r.estado}
                        onChange={(e) => handleUpdateReservaEstado(r._id, e.target.value)}
                        className="bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none focus:ring-1 focus:ring-cyan-500"
                      >
                        <option value="PENDIENTE">PENDIENTE</option>
                        <option value="CONFIRMADA">CONFIRMADA</option>
                        <option value="ACTIVA">ACTIVA</option>
                        <option value="FINALIZADA">FINALIZADA</option>
                        <option value="CANCELADA">CANCELADA</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleDeleteReserva(r._id)}
                        className="p-2 text-rose-400 hover:bg-rose-500/10 rounded-xl transition"
                        title="Eliminar reserva"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ======== TAB 3: RUTAS EN MAPA ======== */}
        {activeTab === "rutas" && (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-slate-900/50 border border-white/5 p-6 rounded-[2rem] space-y-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-black text-white uppercase tracking-tight flex items-center gap-2">
                  <MapPin className="text-cyan-400" />
                  {editingRutaId ? "Editar Ruta GPS" : "Nueva Ruta en Mapa"}
                </h2>
                {editingRutaId && (
                  <button
                    type="button"
                    onClick={resetRutaForm}
                    className="text-xs text-slate-400 hover:text-white underline"
                  >
                    Cancelar edición
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmitRuta} className="space-y-4">
                <div className="grid sm:grid-cols-3 gap-3">
                  <input
                    required
                    placeholder="Nombre de la ruta (ej. Laguna Esmeralda)"
                    value={rutaForm.nombre}
                    onChange={(e) => setRutaForm({ ...rutaForm, nombre: e.target.value })}
                    className="sm:col-span-2 bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                  <select
                    value={rutaForm.dificultad}
                    onChange={(e) =>
                      setRutaForm({ ...rutaForm, dificultad: e.target.value as RutaDificultad })
                    }
                    className="bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white"
                  >
                    <option value="FACIL">Fácil</option>
                    <option value="MODERADO">Moderado</option>
                    <option value="DIFICIL">Difícil</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <select
                    value={rutaForm.estado}
                    onChange={(e) =>
                      setRutaForm({ ...rutaForm, estado: e.target.value as RutaEstado })
                    }
                    className="bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="ABIERTO">Abierto</option>
                    <option value="PRECAUCION">Precaución</option>
                    <option value="CERRADO">Cerrado</option>
                  </select>
                  <input
                    placeholder="Duración (ej. 2-3 hs)"
                    value={rutaForm.duracion}
                    onChange={(e) => setRutaForm({ ...rutaForm, duracion: e.target.value })}
                    className="bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Km"
                    value={rutaForm.distanciaKm}
                    onChange={(e) =>
                      setRutaForm({ ...rutaForm, distanciaKm: parseFloat(e.target.value) || 0 })
                    }
                    className="bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <div className="flex items-center gap-2 bg-slate-950 border border-white/10 rounded-xl px-3 py-1.5">
                    <span className="text-[10px] text-slate-400">Color</span>
                    <input
                      type="color"
                      value={rutaForm.colorHex}
                      onChange={(e) => setRutaForm({ ...rutaForm, colorHex: e.target.value })}
                      className="w-7 h-6 bg-transparent cursor-pointer"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <textarea
                    rows={2}
                    placeholder="Descripción en Español"
                    value={rutaForm.descripcion}
                    onChange={(e) => setRutaForm({ ...rutaForm, descripcion: e.target.value })}
                    className="bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white"
                  />
                  <textarea
                    rows={2}
                    placeholder="Description in English (optional)"
                    value={rutaForm.descripcionEn}
                    onChange={(e) => setRutaForm({ ...rutaForm, descripcionEn: e.target.value })}
                    className="bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white"
                  />
                </div>

                <AdminRouteEditor
                  puntos={rutaForm.puntos}
                  waypoints={rutaForm.waypoints}
                  colorHex={rutaForm.colorHex}
                  onChangePuntos={(pts, km) =>
                    setRutaForm((prev) => ({
                      ...prev,
                      puntos: pts,
                      distanciaKm: km || prev.distanciaKm,
                    }))
                  }
                  onChangeWaypoints={(wps) => setRutaForm((prev) => ({ ...prev, waypoints: wps }))}
                />

                <Button
                  type="submit"
                  disabled={rutaLoading}
                  className="w-full py-6 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black uppercase tracking-wider rounded-xl"
                >
                  {rutaLoading
                    ? "Guardando..."
                    : editingRutaId
                    ? "Actualizar Ruta en Mapa"
                    : "Publicar Ruta GPS"}
                </Button>
              </form>
            </div>

            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white">Rutas Publicadas</h3>
                <button type="button" onClick={fetchRutas} className="text-slate-400 hover:text-white">
                  <RefreshCw size={16} />
                </button>
              </div>
              <div className="space-y-3">
                {rutas.map((r) => (
                  <div
                    key={r._id}
                    className="bg-slate-900/80 border border-white/10 rounded-2xl p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: r.colorHex || "#22d3ee" }}
                        />
                        <h4 className="font-bold text-sm text-white">{r.nombre}</h4>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEditRuta(r)}
                          className="p-1.5 text-cyan-400 hover:bg-cyan-500/10 rounded-lg"
                          title="Editar trazado"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRuta(r._id)}
                          className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg"
                          title="Eliminar ruta"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-400">
                      {r.distanciaKm} km · {r.duracion} · {r.puntos?.length || 0} pts ·{" "}
                      {r.waypoints?.length || 0} waypoints
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[10px] text-slate-500 uppercase font-bold">
                        Estado del sendero:
                      </span>
                      <select
                        value={r.estado}
                        onChange={(e) => handleQuickEstadoRuta(r._id, e.target.value as RutaEstado)}
                        className="bg-slate-950 border border-white/10 rounded-lg px-2 py-1 text-xs font-bold text-white"
                      >
                        <option value="ABIERTO">ABIERTO</option>
                        <option value="PRECAUCION">PRECAUCIÓN</option>
                        <option value="CERRADO">CERRADO</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
