import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";
import Bicicleta from "@/models/Bicicleta";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

export async function GET() {
  try {
    await dbConnect();
    const bicicletas = await Bicicleta.find({}).sort({ createdAt: -1 }).lean();

    // Normalizar diario/medio a Number para compatibilidad con datos legacy (eran String)
    const normalizadas = (bicicletas as any[]).map((b) => ({
      ...b,
      diario: b.diario != null ? Number(b.diario) : 0,
      medio: b.medio != null ? Number(b.medio) : null,
      stock: b.stock ?? 0,
    }));

    return NextResponse.json(normalizadas);
  } catch (error: any) {
    console.error("❌ Error en GET /api/bicicletas:", error);
    // Siempre devolvemos un array vacío al frontend — nunca un objeto de error
    // para evitar que data.map() falle en el cliente
    return NextResponse.json([], { status: 200 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();
    const nuevaBici = await Bicicleta.create({
      ...body,
      stock: Number(body.stock) || 1,
      rodado: Number(body.rodado) || 29
    });
    return NextResponse.json(nuevaBici, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    await dbConnect();
    const { _id, ...data } = await req.json();
    
    // Forzamos que stock y rodado sean números antes de actualizar
    const datosActualizados = {
      ...data,
      stock: Number(data.stock),
      rodado: Number(data.rodado)
    };

    const actualizada = await Bicicleta.findByIdAndUpdate(
      _id,
      datosActualizados,
      { new: true }
    );
    
    if (!actualizada) return NextResponse.json({ error: "No se encontró la bici" }, { status: 404 });
    return NextResponse.json(actualizada);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}