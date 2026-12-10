import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { dbConnect } from "@/lib/mongodb";
import Ruta from "@/models/Ruta";
import { calculateRouteDistanceKm } from "@/lib/geo";

/** PUT /api/rutas/[id] — Solo Admin */
export async function PUT(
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

    const updateData: Record<string, unknown> = { ...body };
    if (Array.isArray(body.puntos) && body.puntos.length >= 2) {
      const cleanPts = body.puntos
        .map((p: { lat: number; lng: number }) => ({
          lat: Number(p.lat),
          lng: Number(p.lng),
        }))
        .filter((p: { lat: number; lng: number }) => !isNaN(p.lat) && !isNaN(p.lng));
      updateData.puntos = cleanPts;
      if (!body.distanciaKm || Number(body.distanciaKm) <= 0) {
        updateData.distanciaKm = calculateRouteDistanceKm(cleanPts);
      }
    }

    const updated = await Ruta.findByIdAndUpdate(id, updateData, { new: true });
    if (!updated) {
      return NextResponse.json({ error: "Ruta no encontrada" }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error actualizando ruta";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/** DELETE /api/rutas/[id] — Solo Admin */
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

    const deleted = await Ruta.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Ruta no encontrada" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, id });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error eliminando ruta";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
