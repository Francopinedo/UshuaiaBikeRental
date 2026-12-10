import { NextResponse } from "next/server";
import { MercadoPagoConfig, Preference } from "mercadopago";
import { dbConnect } from "@/lib/mongodb";
import Reserva from "@/models/Reserva";
import Bicicleta from "@/models/Bicicleta";

// Inicializa Mercado Pago
// Requerirás configurar MP_ACCESS_TOKEN en tu .env.local
const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN || "",
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { reservaId } = body;

    if (!reservaId) {
      return NextResponse.json({ error: "Falta reservaId" }, { status: 400 });
    }

    await dbConnect();
    const reserva = await Reserva.findById(reservaId).populate('bicicletaId');

    if (!reserva) {
      return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });
    }

    const preference = new Preference(client);

    // TODO: Preparado para Stripe
    // if (reserva.moneda === 'USD') { // lógica de Stripe aquí }

    const response = await preference.create({
      body: {
        items: [
          {
            id: reserva._id.toString(),
            title: `Alquiler Bici - ${reserva.bicicletaId?.nombre || 'Ushuaia Bike'}`,
            quantity: reserva.cantidad,
            unit_price: reserva.total / reserva.cantidad,
            currency_id: "ARS",
          },
        ],
        payer: {
          email: reserva.email,
          name: reserva.nombreCliente,
        },
        back_urls: {
          success: `${process.env.NEXTAUTH_URL}/pago-exitoso`,
          failure: `${process.env.NEXTAUTH_URL}/pago-fallido`,
          pending: `${process.env.NEXTAUTH_URL}/pago-pendiente`,
        },
        auto_return: "approved",
        notification_url: `${process.env.NEXTAUTH_URL}/api/pagos/webhook`, // Endpoint webhook
        external_reference: reserva._id.toString(), // Relación con nuestra BD
      },
    });

    return NextResponse.json({ url: response.init_point });
  } catch (error: any) {
    console.error("❌ Error en crear-preferencia:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
