import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";
import Config from "@/models/Config";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

const CLAVE_PAGO = "pago_inapp_habilitado";
const CLAVE_WHATSAPP = "whatsapp_numero";
const DEFAULT_WHATSAPP = "5492901655210";

/** GET /api/admin/config — Público (lo lee el frontend del cliente) */
export async function GET() {
  try {
    await dbConnect();
    const [configPago, configWsp] = await Promise.all([
      Config.findOne({ clave: CLAVE_PAGO }).lean(),
      Config.findOne({ clave: CLAVE_WHATSAPP }).lean(),
    ]);
    return NextResponse.json({
      habilitado: (configPago as { valor?: boolean } | null)?.valor ?? false,
      whatsappNumero:
        (configWsp as { valor?: string } | null)?.valor || DEFAULT_WHATSAPP,
    });
  } catch (error: unknown) {
    console.warn("⚠️ Fallback config local (DB no disponible):", error);
    return NextResponse.json({
      habilitado: false,
      whatsappNumero: DEFAULT_WHATSAPP,
      fallback: true,
    });
  }
}

/** POST /api/admin/config — Protegido (solo admins autenticados) */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();
    const { habilitado, whatsappNumero } = body;

    if (habilitado !== undefined && typeof habilitado !== "boolean") {
      return NextResponse.json(
        { error: "El campo 'habilitado' debe ser un booleano" },
        { status: 400 }
      );
    }

    if (typeof habilitado === "boolean") {
      await Config.findOneAndUpdate(
        { clave: CLAVE_PAGO },
        {
          clave: CLAVE_PAGO,
          valor: habilitado,
          descripcion:
            "Habilita el pago online in-app. Si está deshabilitado, el usuario es redirigido a WhatsApp.",
        },
        { upsert: true, new: true }
      );
    }

    let wspFinal = DEFAULT_WHATSAPP;
    if (typeof whatsappNumero === "string" && whatsappNumero.trim()) {
      wspFinal = whatsappNumero.replace(/[^\d]/g, "") || DEFAULT_WHATSAPP;
      await Config.findOneAndUpdate(
        { clave: CLAVE_WHATSAPP },
        {
          clave: CLAVE_WHATSAPP,
          valor: wspFinal,
          descripcion: "Número oficial de WhatsApp para reservas y soporte en ruta.",
        },
        { upsert: true, new: true }
      );
    } else {
      const existingWsp = await Config.findOne({ clave: CLAVE_WHATSAPP }).lean();
      wspFinal = (existingWsp as { valor?: string } | null)?.valor || DEFAULT_WHATSAPP;
    }

    const currentPago = await Config.findOne({ clave: CLAVE_PAGO }).lean();
    return NextResponse.json({
      ok: true,
      habilitado:
        typeof habilitado === "boolean"
          ? habilitado
          : ((currentPago as { valor?: boolean } | null)?.valor ?? false),
      whatsappNumero: wspFinal,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error guardando configuración";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
