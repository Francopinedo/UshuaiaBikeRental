import mongoose, { Schema, models, model } from "mongoose";

const ReservaSchema = new Schema({
  // Identificador de grupo para agrupar items del mismo checkout
  reservaGrupoId: { type: String, index: true },
  bicicletaId: { type: Schema.Types.ObjectId, ref: 'Bicicleta_v2', required: true },
  cantidad: { type: Number, required: true, min: 1, default: 1 },
  talle: { type: String, default: "" },
  modalidad: {
    type: String,
    enum: ['DIARIO', 'MEDIO_DIA'],
    default: 'DIARIO'
  },
  nombreCliente: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  telefono: { type: String, default: "" },
  alojamiento: { type: String, default: "" },
  extras: { type: [String], default: [] },
  notasCliente: { type: String, default: "" },
  fechaInicio: { type: Date, required: true },
  fechaFin: { type: Date, required: true },
  dias: { type: Number, required: true, min: 1, default: 1 },
  metodoPago: {
    type: String,
    enum: ['EFECTIVO', 'TARJETA', 'WHATSAPP', 'ONLINE'],
    default: 'WHATSAPP'
  },
  total: { type: Number, required: true },
  estado: {
    type: String,
    enum: ['PENDIENTE', 'CONFIRMADA', 'ACTIVA', 'FINALIZADA', 'CANCELADA'],
    default: 'PENDIENTE',
    index: true
  },
  notasAdmin: { type: String },
  mpPaymentId: { type: String }, // ID de pago en Mercado Pago
  mpStatus: { type: String },    // Estado en Mercado Pago (approved, pending, rejected)
  aceptoTerminos: { type: Boolean, required: true, default: false }, // Waiver digital
}, { timestamps: true });

// Índice compuesto para consultas de disponibilidad por fecha
ReservaSchema.index({ bicicletaId: 1, fechaInicio: 1, fechaFin: 1, estado: 1 });

const Reserva = models.Reserva_v2 || model("Reserva_v2", ReservaSchema);
export default Reserva;
