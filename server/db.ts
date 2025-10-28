import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "../shared/schema.mysql.js"; // o sin extensión si usas tsx

// Conexión a MySQL local
const connection = await mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "", // agrega tu contraseña si tu MySQL la tiene
  database: "emolearn",
});

// Exportamos la instancia de drizzle
export const db = drizzle(connection, {
  schema,
  mode: "default", // 👈 ESTA LÍNEA ES CLAVE
});
