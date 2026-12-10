import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";
import Bicicleta from "@/models/Bicicleta";
import Reserva from "@/models/Reserva";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const fechaInicio = searchParams.get("fechaInicio");
    const fechaFin = searchParams.get("fechaFin");

    if (!fechaInicio || !fechaFin) {
      return NextResponse.json(
        { error: "Faltan parámetros fechaInicio y fechaFin" },
        { status: 400 }
      );
    }

    const start = new Date(fechaInicio);
    const end = new Date(fechaFin);

    await dbConnect();

    // 1. Obtener todas las bicicletas
    const bicicletas = await Bicicleta.find({}).lean();

    // 2. Obtener todas las reservas concurrentes en ese rango de fechas
    const reservasConcurrentes = await Reserva.find({
      estado: { $in: ['PENDIENTE', 'CONFIRMADA', 'ACTIVA'] },
      $and: [
        { fechaInicio: { $lt: end } },
        { fechaFin: { $gt: start } }
      ]
    }).lean();

    // 3. Calcular stock disponible para cada bicicleta
    const bicicletasConDisponibilidad = (bicicletas as any[]).map(bici => {
      // Filtrar reservas que corresponden a esta bici
      const reservasDeEstaBici = reservasConcurrentes.filter(
        r => r.bicicletaId.toString() === bici._id.toString()
      );
      
      // Sumar la cantidad ocupada
      const ocupadas = reservasDeEstaBici.reduce((acc, curr) => acc + (curr.cantidad || 1), 0);
      
      // Calcular stock real (físico total - ocupadas)
      const stockReal = Math.max(0, (bici.stock || 0) - ocupadas);

      return {
        ...bici,
        diario: bici.diario != null ? Number(bici.diario) : 0,
        medio: bici.medio != null ? Number(bici.medio) : null,
        stockTotalFisico: bici.stock,
        stock: stockReal // Sobreescribimos 'stock' para que el frontend reciba el stock disponible en esas fechas
      };
    });

    return NextResponse.json(bicicletasConDisponibilidad);
  } catch (error: any) {
    console.error("❌ Error en GET /api/bicicletas/disponibilidad:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
