import { NextResponse } from "next/server";
import { MercadoPagoConfig, Payment } from "mercadopago";
import { dbConnect } from "@/lib/mongodb";
import Reserva from "@/models/Reserva";
import { enviarEmailConfirmacion } from "@/lib/email";

const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN || "",
});

export async function POST(req: Request) {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get("data.id") || url.searchParams.get("id");

    if (id) {
      const payment = new Payment(client);
      const paymentData = await payment.get({ id });

      if (paymentData.status === "approved" && paymentData.external_reference) {
        await dbConnect();

        const reserva = await Reserva.findById(paymentData.external_reference);
        if (reserva && reserva.estado !== "CONFIRMADA") {
          reserva.estado = "CONFIRMADA";
          reserva.mpPaymentId = id;
          reserva.mpStatus = "approved";
          await reserva.save();

          // Enviar email transaccional (Prioridad 5)
          const reservaPopulated = await Reserva.findById(paymentData.external_reference).populate('bicicletaId');
          if (reservaPopulated && reservaPopulated.bicicletaId) {
             await enviarEmailConfirmacion({
               email: reservaPopulated.email,
               nombreCliente: reservaPopulated.nombreCliente,
               listaBicisMail: [`${reservaPopulated.cantidad}x ${reservaPopulated.bicicletaId.nombre}`],
               inicio: reservaPopulated.fechaInicio,
               dias: reservaPopulated.dias,
               metodoPago: "MERCADO PAGO",
               total: reservaPopulated.total
             });
          }
        }
      } else if (paymentData.external_reference) {
        await dbConnect();
        await Reserva.findByIdAndUpdate(paymentData.external_reference, {
          mpPaymentId: id,
          mpStatus: paymentData.status,
        });
      }
    }

    return new NextResponse("OK", { status: 200 });
  } catch (error: any) {
    console.error("❌ Error en webhook MP:", error);
    return new NextResponse("Error webhook", { status: 500 });
  }
}
