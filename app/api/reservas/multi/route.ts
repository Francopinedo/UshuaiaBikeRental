import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";
import Reserva from "@/models/Reserva";
import Bicicleta from "@/models/Bicicleta";
import { Resend } from 'resend';
import mongoose from "mongoose";
import { randomUUID } from "crypto";

import { enviarEmailConfirmacion } from "@/lib/email";

export async function POST(req: Request) {
  await dbConnect();

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const body = await req.json();
    const {
      items,
      nombreCliente,
      email,
      telefono,
      alojamiento,
      extras,
      notasCliente,
      fechaInicio,
      dias,
      modalidad,
      metodoPago,
      aceptoTerminos,
    } = body;

    // Validaciones básicas
    if (!items || !Array.isArray(items) || items.length === 0) {
      await session.abortTransaction();
      return NextResponse.json({ error: "El carrito está vacío" }, { status: 400 });
    }
    if (!nombreCliente || !email || !fechaInicio) {
      await session.abortTransaction();
      return NextResponse.json({ error: "Faltan datos del cliente" }, { status: 400 });
    }
    if (aceptoTerminos !== true) {
      await session.abortTransaction();
      return NextResponse.json({ error: "Debes aceptar los términos y condiciones" }, { status: 400 });
    }

    const modalidadGlobal = modalidad === "MEDIO_DIA" ? "MEDIO_DIA" : "DIARIO";
    const diasFinales = modalidadGlobal === "MEDIO_DIA" ? 1 : Math.max(1, Number(dias) || 1);

    // Cálculos de fecha
    const inicio = new Date(fechaInicio);
    if (isNaN(inicio.getTime())) {
      await session.abortTransaction();
      return NextResponse.json({ error: "Fecha de inicio inválida" }, { status: 400 });
    }
    const fin = new Date(inicio);
    fin.setDate(inicio.getDate() + diasFinales);

    const reservaGrupoId = randomUUID();
    const reservasCreadas = [];
    const listaBicisMail: string[] = [];
    const extrasLimpios = Array.isArray(extras) ? extras.map(String) : [];
    let totalCalculado = 0;

    for (const item of items) {
      const { bicicletaId, cantidad, talle, modalidad: itemModalidad } = item;
      const qty = Math.max(1, Number(cantidad) || 1);
      const bici = await Bicicleta.findById(bicicletaId).session(session);

      if (!bici) {
        await session.abortTransaction();
        return NextResponse.json({ error: "Bicicleta no encontrada" }, { status: 404 });
      }

      // Validar disponibilidad por fecha
      const reservasConcurrentes = await Reserva.find({
        bicicletaId,
        estado: { $in: ['PENDIENTE', 'CONFIRMADA', 'ACTIVA'] },
        $and: [
          { fechaInicio: { $lt: fin } },
          { fechaFin: { $gt: inicio } }
        ]
      }).session(session);

      const ocupadas = reservasConcurrentes.reduce((acc, curr) => acc + curr.cantidad, 0);

      if ((bici.stock - ocupadas) < qty) {
        await session.abortTransaction();
        return NextResponse.json(
          { error: `Stock insuficiente para las fechas seleccionadas para: ${bici.nombre}` },
          { status: 409 }
        );
      }

      const modItem = itemModalidad === "MEDIO_DIA" || modalidadGlobal === "MEDIO_DIA"
        ? "MEDIO_DIA"
        : "DIARIO";
      const precioUnitario = modItem === "MEDIO_DIA"
        ? Number(bici.medio || Math.round(bici.diario * 0.65))
        : Number(bici.diario || 0);
      const itemTotal = precioUnitario * qty * (modItem === "MEDIO_DIA" ? 1 : diasFinales);
      totalCalculado += itemTotal;

      // Crear el registro de reserva
      const [nuevaReserva] = await Reserva.create(
        [{
          reservaGrupoId,
          bicicletaId,
          cantidad: qty,
          talle: typeof talle === "string" ? talle : "",
          modalidad: modItem,
          nombreCliente,
          email,
          telefono: typeof telefono === "string" ? telefono : "",
          alojamiento: typeof alojamiento === "string" ? alojamiento : "",
          extras: extrasLimpios,
          notasCliente: typeof notasCliente === "string" ? notasCliente : "",
          fechaInicio: inicio,
          fechaFin: fin,
          dias: diasFinales,
          metodoPago: metodoPago || 'WHATSAPP',
          total: itemTotal,
          estado: 'PENDIENTE',
          aceptoTerminos
        }],
        { session }
      );

      reservasCreadas.push(nuevaReserva);
      const talleLabel = talle ? ` (Talle ${talle})` : "";
      const modLabel = modItem === "MEDIO_DIA" ? " [5hs]" : ` [${diasFinales}d]`;
      listaBicisMail.push(`${qty}x ${bici.nombre}${talleLabel}${modLabel}`);
    }

    await session.commitTransaction();

    try {
      await enviarEmailConfirmacion({
        email,
        nombreCliente,
        listaBicisMail,
        inicio,
        dias: diasFinales,
        metodoPago: metodoPago || 'WHATSAPP',
        total: totalCalculado,
      });
    } catch (mailErr) {
      console.warn("⚠️ No se pudo enviar el email de confirmación:", mailErr);
    }

    return NextResponse.json(
      {
        message: "Reserva registrada correctamente",
        reservas: reservasCreadas,
        grupoId: reservaGrupoId,
        total: totalCalculado,
      },
      { status: 201 }
    );

  } catch (error: any) {
    await session.abortTransaction();
    console.error("❌ Error en Reserva Multi:", error);
    return NextResponse.json({ error: error.message || "Error interno del servidor" }, { status: 500 });
  } finally {
    session.endSession();
  }
}