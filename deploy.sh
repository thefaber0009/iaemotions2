#!/bin/bash
set -e

echo "🚀 Iniciando despliegue de EmoLearn..."

# Verificar variables de entorno necesarias
if [ -z "$DATABASE_URL" ]; then
    echo "❌ Error: DATABASE_URL no está configurada"
    exit 1
fi

if [ -z "$OPENAI_API_KEY" ]; then
    echo "❌ Error: OPENAI_API_KEY no está configurada"
    exit 1
fi

# Instalar dependencias de producción
echo "📦 Instalando dependencias..."
npm ci --only=production

# Ejecutar migraciones de base de datos
echo "🗄️ Ejecutando migraciones de base de datos..."
npm run db:push

# Construir aplicación
echo "🏗️ Construyendo aplicación..."
npm run build

# Crear directorios de logs si no existen
echo "📁 Configurando directorios de logs..."
sudo mkdir -p /var/log/emolearn
sudo chown $(whoami):$(whoami) /var/log/emolearn

# Subir archivos estáticos a S3 (opcional)
if [ ! -z "$S3_BUCKET" ]; then
    echo "📤 Subiendo archivos estáticos a S3..."
    aws s3 sync dist/client/assets/ s3://$S3_BUCKET/assets/ --delete --cache-control max-age=31536000
fi

# Reiniciar aplicación con PM2
echo "🔄 Reiniciando aplicación..."
if pm2 list | grep -q "emolearn"; then
    pm2 reload ecosystem.config.js --env production
else
    pm2 start ecosystem.config.js --env production
fi

# Guardar configuración PM2
pm2 save

# Invalidar cache de CloudFront (opcional)
if [ ! -z "$CLOUDFRONT_DISTRIBUTION_ID" ]; then
    echo "🌐 Invalidando cache de CloudFront..."
    aws cloudfront create-invalidation --distribution-id $CLOUDFRONT_DISTRIBUTION_ID --paths "/*"
fi

echo "✅ Despliegue completado exitosamente!"
echo "🌐 La aplicación está ejecutándose en el puerto 3000"
echo "📊 Monitorea la aplicación con: pm2 monit"