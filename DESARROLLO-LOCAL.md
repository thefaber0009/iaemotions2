# Guía de Desarrollo Local - EmoLearn

Esta guía te ayudará a configurar y ejecutar EmoLearn en tu computadora local usando Visual Studio Code.

## Requisitos Previos

Antes de comenzar, asegúrate de tener instalado:

1. **Node.js** (versión 18 o superior)
   - Descarga desde: https://nodejs.org/
   - Verifica la instalación: `node --version`

2. **Visual Studio Code**
   - Descarga desde: https://code.visualstudio.com/

3. **MySQL** (versión 8.0 o superior)
   - **Windows**: Descarga MySQL Installer desde https://dev.mysql.com/downloads/installer/
   - **macOS**: `brew install mysql`
   - **Linux**: `sudo apt-get install mysql-server` (Ubuntu/Debian)

4. **Git**
   - Descarga desde: https://git-scm.com/

## Paso 1: Configurar MySQL Local

### Windows

1. Abre MySQL Workbench o el Command Line Client
2. Conéctate con tu usuario root
3. Crea la base de datos:

```sql
CREATE DATABASE emolearn CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

4. Crea un usuario para la aplicación (opcional pero recomendado):

```sql
CREATE USER 'emolearn_user'@'localhost' IDENTIFIED BY 'tu_password_aqui';
GRANT ALL PRIVILEGES ON emolearn.* TO 'emolearn_user'@'localhost';
FLUSH PRIVILEGES;
```

### macOS / Linux

```bash
# Iniciar MySQL
# macOS: brew services start mysql
# Linux: sudo systemctl start mysql

# Conectarse a MySQL
mysql -u root -p

# En el prompt de MySQL, ejecuta:
CREATE DATABASE emolearn CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'emolearn_user'@'localhost' IDENTIFIED BY 'tu_password_aqui';
GRANT ALL PRIVILEGES ON emolearn.* TO 'emolearn_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

## Paso 2: Clonar el Repositorio

Abre tu terminal o Git Bash:

```bash
# Navega a la carpeta donde quieres el proyecto
cd ~/Documents  # o la carpeta que prefieras

# Clona el repositorio
git clone https://github.com/tu-usuario/emolearn.git

# Entra al directorio
cd emolearn
```

## Paso 3: Configurar Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto:

```bash
# Windows (PowerShell)
New-Item .env

# macOS/Linux
touch .env
```

Abre el archivo `.env` y agrega:

```env
# Base de datos MySQL local
DATABASE_URL=mysql://emolearn_user:tu_password_aqui@localhost:3306/emolearn

# Si usaste el usuario root de MySQL:
# DATABASE_URL=mysql://root:tu_password_root@localhost:3306/emolearn

# Configuración de sesión (puedes usar cualquier string aleatorio)
SESSION_SECRET=mi-secreto-super-seguro-para-desarrollo-local

# OpenAI API (opcional, solo si quieres usar el chatbot)
# OPENAI_API_KEY=sk-tu-api-key-aqui

# Configuración del servidor
NODE_ENV=development
PORT=5000
```

**Importante**: Reemplaza `tu_password_aqui` con la contraseña que usaste al crear el usuario de MySQL.

## Paso 4: Instalar Dependencias

En la terminal, dentro de la carpeta del proyecto:

```bash
npm install
```

Este comando instalará todas las dependencias necesarias. Puede tomar unos minutos.

## Paso 5: Crear las Tablas en la Base de Datos

Una vez instaladas las dependencias, ejecuta:

```bash
npm run db:push
```

Este comando creará automáticamente todas las tablas necesarias en tu base de datos MySQL.

## Paso 6: Abrir el Proyecto en Visual Studio Code

```bash
code .
```

O abre Visual Studio Code manualmente y selecciona **File > Open Folder** y elige la carpeta `emolearn`.

### Extensiones Recomendadas para VS Code

Instala estas extensiones para una mejor experiencia:

1. **ESLint** - Para linting de JavaScript/TypeScript
2. **Prettier** - Para formateo de código
3. **Tailwind CSS IntelliSense** - Para autocompletado de Tailwind
4. **MySQL** - Para gestionar la base de datos desde VS Code
5. **Thunder Client** o **REST Client** - Para probar APIs

## Paso 7: Ejecutar la Aplicación en Modo Desarrollo

En la terminal de VS Code (Terminal > New Terminal), ejecuta:

```bash
npm run dev
```

Deberías ver algo como:

```
> rest-express@1.0.0 dev
> NODE_ENV=development tsx server/index.ts

[express] serving on port 5000
```

## Paso 8: Acceder a la Aplicación

Abre tu navegador y ve a:

```
http://localhost:5000
```

¡Deberías ver la aplicación EmoLearn funcionando! 🎉

## Comandos Útiles

### Desarrollo

```bash
# Iniciar servidor de desarrollo (con hot reload)
npm run dev

# Verificar tipos de TypeScript
npm run check

# Actualizar esquema de base de datos
npm run db:push
```

### Producción (para probar localmente)

```bash
# Construir la aplicación
npm run build

# Iniciar en modo producción
npm start
```

## Estructura del Proyecto

```
emolearn/
├── client/                 # Frontend React
│   ├── src/
│   │   ├── components/    # Componentes React
│   │   ├── pages/        # Páginas de la aplicación
│   │   ├── hooks/        # React hooks personalizados
│   │   └── lib/          # Utilidades
│   └── index.html
├── server/                # Backend Express
│   ├── index.ts          # Punto de entrada del servidor
│   ├── routes.ts         # Rutas de la API
│   ├── db.ts             # Configuración de base de datos
│   └── ...
├── shared/                # Código compartido
│   └── schema.ts         # Esquema de base de datos (Drizzle)
├── .env                   # Variables de entorno (NO subir a Git)
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## Desarrollo de Funcionalidades

### Modificar el Frontend

1. Los archivos de React están en `client/src/`
2. Los componentes de UI están en `client/src/components/ui/`
3. Las páginas están en `client/src/pages/`
4. Los cambios se recargan automáticamente (hot reload)

### Modificar el Backend

1. Los archivos del servidor están en `server/`
2. Las rutas de API están en `server/routes.ts`
3. Guarda los archivos y el servidor se reiniciará automáticamente

### Modificar la Base de Datos

1. Edita el esquema en `shared/schema.ts`
2. Ejecuta `npm run db:push` para aplicar los cambios

## Solución de Problemas

### Error: "Cannot connect to MySQL server"

**Problema**: La aplicación no puede conectarse a MySQL.

**Soluciones**:
1. Verifica que MySQL esté corriendo:
   - Windows: Abre Services y busca MySQL
   - macOS: `brew services list`
   - Linux: `sudo systemctl status mysql`

2. Verifica que el `DATABASE_URL` en `.env` sea correcto
3. Prueba la conexión manualmente:
   ```bash
   mysql -u emolearn_user -p -h localhost
   ```

### Error: "Port 5000 is already in use"

**Problema**: El puerto 5000 ya está siendo usado.

**Soluciones**:
1. Cierra la aplicación que está usando el puerto
2. O cambia el puerto en el archivo `.env`:
   ```env
   PORT=3000
   ```

### Error: "Cannot find module"

**Problema**: Faltan dependencias.

**Solución**:
```bash
# Elimina node_modules y reinstala
rm -rf node_modules package-lock.json
npm install
```

### La cámara no funciona

**Problema**: El navegador no permite acceso a la cámara.

**Soluciones**:
1. Usa HTTPS o `localhost` (no `127.0.0.1`)
2. Permite el acceso a la cámara en la configuración del navegador
3. En Chrome: Settings > Privacy and Security > Site Settings > Camera

### Errores de TypeScript

**Problema**: Errores de tipos en VS Code.

**Solución**:
```bash
# Verifica los tipos
npm run check

# Reinicia el servidor de TypeScript en VS Code
# Presiona: Ctrl+Shift+P (o Cmd+Shift+P en Mac)
# Busca: "TypeScript: Restart TS Server"
```

## Depuración con VS Code

### Configuración de Debug

Crea un archivo `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug Server",
      "runtimeExecutable": "npm",
      "runtimeArgs": ["run", "dev"],
      "console": "integratedTerminal",
      "env": {
        "NODE_ENV": "development"
      }
    }
  ]
}
```

Ahora puedes:
1. Poner breakpoints en tu código
2. Presionar F5 para iniciar la depuración
3. Inspeccionar variables y seguir la ejecución paso a paso

## Base de Datos: Explorar con MySQL Workbench

1. Abre MySQL Workbench
2. Conéctate a `localhost:3306`
3. Usuario: `emolearn_user` (o `root`)
4. Verás la base de datos `emolearn` con las tablas:
   - `users` - Usuarios de la aplicación
   - `students` - Perfiles de estudiantes
   - `emotion_records` - Registros de emociones detectadas
   - `alerts` - Alertas para administradores
   - `sessions` - Sesiones de usuario

## Pruebas de API

### Usando Thunder Client (extensión de VS Code)

1. Instala la extensión "Thunder Client"
2. Crea una nueva request
3. Ejemplos:

**Obtener usuario actual**:
```
GET http://localhost:5000/api/user
```

**Registrar una emoción**:
```
POST http://localhost:5000/api/emotions
Content-Type: application/json

{
  "studentId": 1,
  "emotion": "happy",
  "confidence": 95
}
```

## Consejos de Desarrollo

1. **Usa el modo oscuro**: VS Code > File > Preferences > Color Theme
2. **Formatea código automáticamente**: Instala Prettier y configura format on save
3. **Usa Git desde VS Code**: El panel de Source Control (Ctrl+Shift+G)
4. **Terminal integrada**: View > Terminal (Ctrl+`)
5. **Atajos útiles**:
   - `Ctrl+P`: Buscar archivos
   - `Ctrl+Shift+F`: Buscar en todos los archivos
   - `F12`: Ir a definición
   - `Alt+↑/↓`: Mover línea
   - `Ctrl+/`: Comentar/descomentar

## Siguientes Pasos

Una vez que tengas la aplicación corriendo localmente:

1. Explora las diferentes páginas y funcionalidades
2. Prueba el detector de emociones (permite acceso a la cámara)
3. Revisa las alertas administrativas
4. Modifica el código y observa los cambios en tiempo real
5. Experimenta con la base de datos y las APIs

## Recursos Adicionales

- **Documentación de React**: https://react.dev/
- **Documentación de Express**: https://expressjs.com/
- **Documentación de Drizzle ORM**: https://orm.drizzle.team/
- **Documentación de Tailwind CSS**: https://tailwindcss.com/
- **Documentación de MySQL**: https://dev.mysql.com/doc/

¿Necesitas ayuda? Revisa los logs en la terminal o consulta la sección de solución de problemas.
