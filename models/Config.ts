import mongoose, { Schema, models, model } from "mongoose";

/**
 * Modelo genérico de configuración del sistema.
 * Cada entrada es un par clave/valor. Ejemplo:
 *   { clave: "pago_inapp_habilitado", valor: false }
 */
const ConfigSchema = new Schema({
  clave: { type: String, required: true, unique: true, index: true },
  valor: { type: mongoose.Schema.Types.Mixed, required: true },
  descripcion: { type: String }, // Para el admin sepa qué hace cada setting
}, { timestamps: true });

const Config = models.Config || model("Config", ConfigSchema);
export default Config;
