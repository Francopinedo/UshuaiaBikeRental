import mongoose, { Schema, model, models } from "mongoose";

const PuntoSchema = new Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  { _id: false }
);

const WaypointSchema = new Schema(
  {
    nombre: { type: String, required: true, trim: true },
    tipo: {
      type: String,
      enum: ["inicio", "mirador", "agua", "peligro", "fin"],
      default: "mirador",
    },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    nota: { type: String, default: "" },
  },
  { _id: false }
);

const RutaSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, index: true, trim: true },
    nombre: { type: String, required: true, trim: true },
    dificultad: {
      type: String,
      enum: ["FACIL", "MODERADO", "DIFICIL"],
      default: "MODERADO",
    },
    estado: {
      type: String,
      enum: ["ABIERTO", "PRECAUCION", "CERRADO"],
      default: "ABIERTO",
    },
    duracion: { type: String, default: "2-3 hs" },
    distanciaKm: { type: Number, default: 0 },
    desnivelM: { type: Number, default: 0 },
    descripcion: { type: String, default: "" },
    descripcionEn: { type: String, default: "" },
    imagenUrl: { type: String, default: "" },
    colorHex: { type: String, default: "#22d3ee" },
    puntos: { type: [PuntoSchema], default: [] },
    waypoints: { type: [WaypointSchema], default: [] },
    activa: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Ruta = models.Ruta || model("Ruta", RutaSchema);
export default Ruta;
