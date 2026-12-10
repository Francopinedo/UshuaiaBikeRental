export interface RutaPoint {
  lat: number;
  lng: number;
}

export type WaypointTipo = "inicio" | "mirador" | "agua" | "peligro" | "fin";

export interface RutaWaypoint {
  nombre: string;
  tipo: WaypointTipo;
  lat: number;
  lng: number;
  nota?: string;
}

export type RutaDificultad = "FACIL" | "MODERADO" | "DIFICIL";
export type RutaEstado = "ABIERTO" | "PRECAUCION" | "CERRADO";

export interface RutaItem {
  _id: string;
  slug: string;
  nombre: string;
  dificultad: RutaDificultad;
  estado: RutaEstado;
  duracion: string;
  distanciaKm: number;
  desnivelM: number;
  descripcion: string;
  descripcionEn?: string;
  imagenUrl?: string;
  colorHex?: string;
  puntos: RutaPoint[];
  waypoints: RutaWaypoint[];
  activa: boolean;
}
