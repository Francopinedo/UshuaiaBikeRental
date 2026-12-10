import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("❌ MONGODB_URI no está definida en .env.local");
}

// Opciones de conexión con timeouts razonables
const mongooseOptions: mongoose.ConnectOptions = {
  serverSelectionTimeoutMS: 5000,  // Tiempo máximo para seleccionar servidor
  socketTimeoutMS: 45000,          // Tiempo máximo para operaciones
  connectTimeoutMS: 10000,         // Tiempo máximo para establecer conexión
};

export const dbConnect = async () => {
  // Si ya hay conexión activa, reutilizarla
  if (mongoose.connection.readyState >= 1) return;

  try {
    await mongoose.connect(MONGODB_URI!, mongooseOptions);
    console.log("🚀 Conexión exitosa a MongoDB Atlas");
  } catch (error: any) {
    // Mensajes de error más descriptivos según el tipo de fallo
    if (error?.code === "ENOTFOUND") {
      console.error(
        "❌ DNS no puede resolver el cluster de Atlas.\n" +
        "   Verificá que:\n" +
        "   1. El cluster NO esté pausado en MongoDB Atlas (atlas.mongodb.com)\n" +
        "   2. Tu IP esté en la whitelist (Network Access → Add IP Address → Allow from Anywhere: 0.0.0.0/0)\n" +
        "   3. Tenés conexión a internet activa"
      );
    } else {
      console.error("❌ Error de conexión a MongoDB:", error?.message || error);
    }
    throw new Error("No se pudo conectar a la base de datos");
  }
};