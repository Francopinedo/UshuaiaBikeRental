import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";
import Reserva from "@/models/Reserva";

export async function GET(req: Request) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret) {
      const authHeader = req.headers.get("authorization");
      if (authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: "No autorizado" }, { status: 401 });
      }
    }

    await dbConnect();
    const hoy = new Date();

    // Finalizar reservas confirmadas/activas cuya fechaFin ya expiró.
    // Nota: la disponibilidad se calcula dinámicamente en /api/bicicletas/disponibilidad,
    // por lo que no se debe incrementar manualmente Bicicleta.stock al finalizar.
    const result = await Reserva.updateMany(
      {
        fechaFin: { $lt: hoy },
        estado: { $in: ["ACTIVA", "CONFIRMADA"] },
      },
      {
        $set: { estado: "FINALIZADA" },
      }
    );

    return NextResponse.json({
      ok: true,
      finalizadas: result.modifiedCount,
      timestamp: hoy.toISOString(),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error en cron";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}