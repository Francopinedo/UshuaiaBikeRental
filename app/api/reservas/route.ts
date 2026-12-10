import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";
import Reserva from "@/models/Reserva";
import Bicicleta from "@/models/Bicicleta";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

// DEBE ser POST en mayúsculas para que Vercel lo reconozca
export async function POST(req: Request) {
  try {
    await dbConnect();
    const body = await req.json();
    
    // Extraemos los datos que coinciden con tu esquema de Reserva
    const { bicicletaId, cantidad, nombreCliente, email, fechaInicio, fechaFin, metodoPago, total } = body;

    // 1. Validar existencia y stock real por fechas
    const bici = await Bicicleta.findById(bicicletaId);
    if (!bici) {
      return NextResponse.json({ error: "Bicicleta no encontrada" }, { status: 404 });
    }

    const start = new Date(fechaInicio);
    const end = new Date(fechaFin);

    const reservasConcurrentes = await Reserva.find({
      bicicletaId,
      estado: { $in: ['PENDIENTE', 'CONFIRMADA', 'ACTIVA'] },
      $and: [
        { fechaInicio: { $lt: end } },
        { fechaFin: { $gt: start } }
      ]
    });

    const ocupadas = reservasConcurrentes.reduce((acc, curr) => acc + curr.cantidad, 0);

    if ((bici.stock - ocupadas) < cantidad) {
      return NextResponse.json({ error: "Stock insuficiente para las fechas seleccionadas" }, { status: 400 });
    }

    // 2. Crear la reserva usando tu esquema actual
    const nuevaReserva = await Reserva.create({
      bicicletaId,
      cantidad,
      nombreCliente,
      email,
      fechaInicio,
      fechaFin,
      metodoPago,
      total,
      estado: 'ACTIVA'
    });

    // Nota: Ya no descontamos stock directo de la bici (Paso 3 eliminado).
    // El stock se calcula dinámicamente según reservas concurrentes.

    return NextResponse.json(nuevaReserva, { status: 201 });
  } catch (error: any) {
    console.error("Error en POST reservas:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Opcional: Agregar GET para que el archivo no esté "vacío" de métodos
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    await dbConnect();
    const reservas = await Reserva.find().populate('bicicletaId');
    return NextResponse.json(reservas);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}