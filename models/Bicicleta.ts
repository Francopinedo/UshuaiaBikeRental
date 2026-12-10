import mongoose, { Schema, model, models } from "mongoose";

const BicicletaSchema = new Schema({
  nombre: { type: String, required: true, trim: true },  // Ej: "Volta Razz"
  categoria: { type: String, required: true, enum: ['STANDARD', 'PREMIUM', 'PRO', 'PRO DOBLE'] },
  disponible: { type: Boolean, default: true },
  talles: String,         // Ej: "S, M, L"
  rodado: Number,         // Ej: 29
  transmision: String,
  horquilla: String,
  diario: { type: mongoose.Schema.Types.Mixed },  // Acepta Number o String (compatibilidad con datos legacy)
  medio: { type: mongoose.Schema.Types.Mixed },    // Valor Medio Día (5hs)
  uso: String,
  stockTotal: { type: Number, default: 1 },  // Stock permanente (referencia admin)
  stock: { type: Number, default: 1 },       // Stock dinámico actual
  imagenUrl: String,
  activo: { type: Boolean, default: true },  // Para soft-delete
}, { timestamps: true });

// Exportamos el modelo; si ya existe lo reutiliza para evitar errores en Next.js
const Bicicleta = models.Bicicleta_v2 || model("Bicicleta_v2", BicicletaSchema);
export default Bicicleta;