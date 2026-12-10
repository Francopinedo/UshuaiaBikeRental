import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { dbConnect } from "@/lib/mongodb";
import Ruta from "@/models/Ruta";
import { calculateRouteDistanceKm, slugifyRouteName } from "@/lib/geo";

function buildDefaultRoutes() {
  const martialPts = [
    { lat: -54.8058, lng: -68.3082 },
    { lat: -54.8035, lng: -68.3168 },
    { lat: -54.7998, lng: -68.3264 },
    { lat: -54.7946, lng: -68.3372 },
    { lat: -54.7892, lng: -68.3484 },
    { lat: -54.7848, lng: -68.3568 },
  ];

  const playaLargaPts = [
    { lat: -54.8068, lng: -68.3005 },
    { lat: -54.8049, lng: -68.2825 },
    { lat: -54.8065, lng: -68.2630 },
    { lat: -54.8091, lng: -68.2435 },
    { lat: -54.8122, lng: -68.2248 },
    { lat: -54.8148, lng: -68.2080 },
  ];

  const lapataiaPts = [
    { lat: -54.8312, lng: -68.4745 },
    { lat: -54.8375, lng: -68.4960 },
    { lat: -54.8438, lng: -68.5210 },
    { lat: -54.8485, lng: -68.5450 },
    { lat: -54.8532, lng: -68.5675 },
  ];

  return [
    {
      slug: "glaciar-martial",
      nombre: "Glaciar Martial",
      dificultad: "DIFICIL",
      estado: "ABIERTO",
      duracion: "2-3 hs",
      distanciaKm: calculateRouteDistanceKm(martialPts) || 7.2,
      desnivelM: 420,
      descripcion:
        "Subida escénica desde el centro hasta la base del glaciar. Vistas panorámicas de toda la bahía de Ushuaia y Canal Beagle.",
      descripcionEn:
        "Scenic climb from downtown to the glacier base with panoramic views of Ushuaia Bay and the Beagle Channel.",
      imagenUrl: "/glaciar.jpg",
      colorHex: "#22d3ee",
      puntos: martialPts,
      waypoints: [
        {
          nombre: "Inicio · Local Ushuaia Bike",
          tipo: "inicio",
          lat: -54.8058,
          lng: -68.3082,
          nota: "Salida por San Martín y subida por Av. Alem / Luis F. Martial.",
        },
        {
          nombre: "Mirador del Beagle",
          tipo: "mirador",
          lat: -54.7946,
          lng: -68.3372,
          nota: "Curva panorámica ideal para fotos y descanso.",
        },
        {
          nombre: "Base Glaciar Martial",
          tipo: "fin",
          lat: -54.7848,
          lng: -68.3568,
          nota: "Casa de té y acceso al sendero peatonal de montaña.",
        },
      ],
      activa: true,
    },
    {
      slug: "playa-larga",
      nombre: "Playa Larga",
      dificultad: "FACIL",
      estado: "ABIERTO",
      duracion: "1.5 hs",
      distanciaKm: calculateRouteDistanceKm(playaLargaPts) || 8.5,
      desnivelM: 45,
      descripcion:
        "Pedaleo relajado bordeando las costas del Canal Beagle hacia el este. Ideal para disfrutar en familia y avistar aves marinas.",
      descripcionEn:
        "Relaxed coastal ride eastwards along the Beagle Channel. Ideal for families and seabird spotting.",
      imagenUrl: "/playa.jpg",
      colorHex: "#34d399",
      puntos: playaLargaPts,
      waypoints: [
        {
          nombre: "Puerto de Ushuaia",
          tipo: "inicio",
          lat: -54.8068,
          lng: -68.3005,
          nota: "Tomar Av. Prefectura Naval hacia el este.",
        },
        {
          nombre: "Mirador Costa Este",
          tipo: "mirador",
          lat: -54.8091,
          lng: -68.2435,
          nota: "Sector ventoso en días de ráfagas; excelente vista de la ciudad.",
        },
        {
          nombre: "Reserva Playa Larga",
          tipo: "fin",
          lat: -54.8148,
          lng: -68.2080,
          nota: "Playa de canto rodado y sendero costero.",
        },
      ],
      activa: true,
    },
    {
      slug: "bahia-lapataia",
      nombre: "Bahía Lapataia",
      dificultad: "MODERADO",
      estado: "ABIERTO",
      duracion: "4-5 hs",
      distanciaKm: calculateRouteDistanceKm(lapataiaPts) || 14.0,
      desnivelM: 185,
      descripcion:
        "Recorrido emblemático por el Parque Nacional Tierra del Fuego hasta el fin de la Ruta Nacional N° 3 entre bosques de lengas y castoreras.",
      descripcionEn:
        "Iconic ride through Tierra del Fuego National Park to the end of National Route 3 across lenga forests and beaver dams.",
      imagenUrl: "/parque.jpg",
      colorHex: "#f59e0b",
      puntos: lapataiaPts,
      waypoints: [
        {
          nombre: "Acceso Parque Nacional",
          tipo: "inicio",
          lat: -54.8312,
          lng: -68.4745,
          nota: "Entrada por RN3 (requiere ticket del Parque Nacional).",
        },
        {
          nombre: "Mirador Laguna Verde",
          tipo: "agua",
          lat: -54.8438,
          lng: -68.5210,
          nota: "Zona de descanso, sanitarios y agua.",
        },
        {
          nombre: "Fin de la Ruta N° 3 · Lapataia",
          tipo: "fin",
          lat: -54.8532,
          lng: -68.5675,
          nota: "Cartel emblemático del Fin del Mundo.",
        },
      ],
      activa: true,
    },
  ];
}

async function ensureSeededRoutes() {
  const count = await Ruta.countDocuments();
  if (count === 0) {
    await Ruta.insertMany(buildDefaultRoutes());
  }
}

/** GET /api/rutas — Público (solo activas, o ?all=1 para admin). Si la DB no responde, devuelve las rutas base. */
export async function GET(req: Request) {
  try {
    await dbConnect();
    await ensureSeededRoutes();

    const { searchParams } = new URL(req.url);
    const includeAll = searchParams.get("all") === "1";

    let filter: Record<string, unknown> = { activa: true };
    if (includeAll) {
      const session = await getServerSession(authOptions);
      if (session?.user?.role === "admin") {
        filter = {};
      }
    }

    const rutas = await Ruta.find(filter).sort({ createdAt: 1 }).lean();
    return NextResponse.json(rutas);
  } catch (error: unknown) {
    console.warn("⚠️ Fallback rutas locales (DB no disponible):", error);
    const defaults = buildDefaultRoutes().map((r) => ({
      ...r,
      _id: `default-${r.slug}`,
    }));
    return NextResponse.json(defaults);
  }
}

/** POST /api/rutas — Solo Admin: crea una nueva ruta con su trazado GPS */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    await dbConnect();
    const body = await req.json();
    const nombre = String(body.nombre || "").trim();
    if (!nombre) {
      return NextResponse.json({ error: "El nombre de la ruta es obligatorio" }, { status: 400 });
    }

    const puntos = Array.isArray(body.puntos)
      ? body.puntos
          .map((p: { lat: number; lng: number }) => ({
            lat: Number(p.lat),
            lng: Number(p.lng),
          }))
          .filter((p: { lat: number; lng: number }) => !isNaN(p.lat) && !isNaN(p.lng))
      : [];

    if (puntos.length < 2) {
      return NextResponse.json(
        { error: "La ruta debe tener al menos 2 puntos en el mapa" },
        { status: 400 }
      );
    }

    const baseSlug = slugifyRouteName(body.slug || nombre) || `ruta-${Date.now()}`;
    const existing = await Ruta.findOne({ slug: baseSlug }).lean();
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const computedKm = calculateRouteDistanceKm(puntos);
    const distanciaKm = Number(body.distanciaKm) > 0 ? Number(body.distanciaKm) : computedKm;

    const ruta = await Ruta.create({
      slug,
      nombre,
      dificultad: body.dificultad || "MODERADO",
      estado: body.estado || "ABIERTO",
      duracion: body.duracion || "2 hs",
      distanciaKm,
      desnivelM: Number(body.desnivelM) || 0,
      descripcion: body.descripcion || "",
      descripcionEn: body.descripcionEn || "",
      imagenUrl: body.imagenUrl || "/glaciar.jpg",
      colorHex: body.colorHex || "#22d3ee",
      puntos,
      waypoints: Array.isArray(body.waypoints) ? body.waypoints : [],
      activa: body.activa !== false,
    });

    return NextResponse.json(ruta, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error creando ruta";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
