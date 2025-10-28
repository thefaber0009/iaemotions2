# Guía de Migración a MySQL

Esta guía explica cómo cambiar la aplicación de PostgreSQL (usado en Replit) a MySQL (para AWS o desarrollo local).

## ¿Por qué dos bases de datos?

- **Replit**: Usa PostgreSQL porque es la base de datos que Replit provee de forma nativa y gratuita
- **AWS/Local**: Usa MySQL según tu preferencia, ampliamente soportado y económico en AWS RDS

## Pasos para Migrar a MySQL

### 1. Instalar MySQL2

```bash
npm install mysql2
npm uninstall @neondatabase/serverless
```

### 2. Reemplazar el Esquema

Copia el archivo de esquema MySQL sobre el actual:

```bash
cp shared/schema.mysql.ts shared/schema.ts
```

### 3. Actualizar server/db.ts

Reemplaza el contenido de `server/db.ts` con:

```typescript
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const connection = mysql.createPool(process.env.DATABASE_URL);

export const db = drizzle(connection, { schema, mode: 'default' });
```

### 4. Actualizar drizzle.config.ts

Cambia el dialect a MySQL:

```typescript
import { defineConfig } from "drizzle-kit";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL, ensure the database is provisioned");
}

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "mysql",  // <- Cambiar de "postgresql" a "mysql"
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
```

### 5. Actualizar DATABASE_URL

En tu archivo `.env`, cambia el DATABASE_URL para apuntar a MySQL:

```env
# Formato MySQL
DATABASE_URL=mysql://usuario:password@localhost:3306/emolearn

# O para AWS RDS:
DATABASE_URL=mysql://usuario:password@tu-rds.us-east-1.rds.amazonaws.com:3306/emolearn
```

### 6. Crear las Tablas en MySQL

```bash
npm run db:push
```

## Diferencias Principales entre los Esquemas

| Característica | PostgreSQL | MySQL |
|---------------|------------|-------|
| Auto-increment | `serial("id")` | `int("id").autoincrement()` |
| JSON | `jsonb("data")` | `json("data")` |
| Decimal | `doublePrecision("value")` | `double("value")` |
| Timestamp | `timestamp("created_at")` | `timestamp("created_at", { mode: "date" })` |
| String length | `varchar("name")` | `varchar("name", { length: 255 })` |

## Verificar la Migración

Después de migrar, verifica que:

1. El servidor inicie sin errores: `npm run dev`
2. Puedas registrar un usuario
3. Puedas crear un perfil de estudiante
4. Las emociones se guarden correctamente
5. Las alertas se generen

## Rollback a PostgreSQL

Si necesitas volver a PostgreSQL (para Replit):

```bash
# Restaurar el esquema original
git checkout shared/schema.ts server/db.ts drizzle.config.ts

# Reinstalar dependencias de PostgreSQL
npm install @neondatabase/serverless
npm uninstall mysql2

# Aplicar el esquema
npm run db:push
```

## Notas Importantes

- **No mezcles bases de datos**: Usa PostgreSQL en Replit y MySQL en AWS/local, pero no ambas al mismo tiempo en el mismo ambiente
- **Respaldo antes de migrar**: Siempre haz un respaldo de tu base de datos antes de cambiar esquemas
- **Variables de entorno**: Asegúrate de actualizar DATABASE_URL en cada ambiente
- **Session store**: El código actual usa memorystore (en RAM) que funciona con ambas bases de datos, pero pierde sesiones al reiniciar el servidor

## Soporte

Si encuentras problemas durante la migración:
1. Verifica que MySQL esté corriendo: `mysql --version`
2. Prueba la conexión: `mysql -h localhost -u usuario -p`
3. Revisa los logs del servidor para errores específicos
4. Asegúrate de que todas las dependencias estén instaladas: `npm install`
