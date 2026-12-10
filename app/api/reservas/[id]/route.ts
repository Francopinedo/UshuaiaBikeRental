import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { dbConnect } from "@/lib/mongodb";
import Reserva from "@/models/Reserva";

const ESTADOS_VALIDOS = ["PENDIENTE", "CONFIRMADA", "ACTIVA", "FINALIZADA", "CANCELADA"];

/** PATCH /api/reservas/[id] — Solo Admin: actualiza estado o notas */
export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await req.json();
    await dbConnect();

    const updateData: Record<string, unknown> = {};
    if (body.estado) {
      if (!ESTADOS_VALIDOS.includes(body.estado)) {
        return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
      }
      updateData.estado = body.estado;
    }
    if (typeof body.notasAdmin === "string") {
      updateData.notasAdmin = body.notasAdmin;
    }

    const updated = await Reserva.findByIdAndUpdate(id, updateData, { new: true })
      .populate("bicicletaId")
      .lean();

    if (!updated) {
      return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error actualizando reserva";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/** DELETE /api/reservas/[id] — Solo Admin */
export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const { id } = await context.params;
    await dbConnect();

    const deleted = await Reserva.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, id });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error eliminando reserva";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
