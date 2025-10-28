# Guía de Despliegue en AWS - EmoLearn

Esta guía te ayudará a desplegar la aplicación EmoLearn en una instancia de AWS con MySQL como base de datos.

## Arquitectura Recomendada

### Servicios AWS Necesarios:
- **EC2**: Servidor para la aplicación (t3.medium o superior)
- **RDS MySQL**: Base de datos
- **S3** (Opcional): Almacenamiento de archivos estáticos
- **CloudFront** (Opcional): CDN para mejor rendimiento
- **Route 53** (Opcional): Gestión de dominios
- **Certificate Manager**: Certificados SSL
- **Application Load Balancer** (Opcional): Balanceador de carga

## Paso 1: Crear Base de Datos MySQL en RDS

### Opción 1: Usando la Consola de AWS

1. Ve a **RDS** en la consola de AWS
2. Clic en **Create database**
3. Selecciona **MySQL** como motor
4. Elige la versión **MySQL 8.0** o superior
5. Selecciona la plantilla **Free tier** (para pruebas) o **Production**
6. Configura:
   - **DB instance identifier**: `emolearn-db`
   - **Master username**: `emolearn_admin`
   - **Master password**: [Tu contraseña segura]
   - **DB instance class**: `db.t3.micro` (para desarrollo) o `db.t3.small` (producción)
   - **Storage**: 20 GB SSD (gp3)
7. En **Connectivity**:
   - Marca **Public access**: Yes (si necesitas acceso directo)
   - **VPC security group**: Crea uno nuevo llamado `emolearn-db-sg`
8. **Database name**: `emolearn`
9. Clic en **Create database**

### Opción 2: Usando AWS CLI

```bash
aws rds create-db-instance \
    --db-instance-identifier emolearn-db \
    --db-instance-class db.t3.micro \
    --engine mysql \
    --engine-version 8.0.35 \
    --master-username emolearn_admin \
    --master-user-password TU_PASSWORD_SEGURA \
    --allocated-storage 20 \
    --storage-type gp3 \
    --vpc-security-group-ids sg-xxxxxxxxx \
    --publicly-accessible \
    --backup-retention-period 7 \
    --db-name emolearn
```

### Configurar Security Group de la Base de Datos

Permite conexiones MySQL (puerto 3306) desde:
- El security group de tu instancia EC2
- Tu IP local (solo para pruebas)

```bash
aws ec2 authorize-security-group-ingress \
    --group-id sg-xxxxxxxxx \
    --protocol tcp \
    --port 3306 \
    --source-group sg-yyyyyyyyyy
```

## Paso 2: Crear y Configurar Instancia EC2

### Crear la Instancia

1. Ve a **EC2** en la consola de AWS
2. Clic en **Launch Instance**
3. Configura:
   - **Name**: `emolearn-server`
   - **AMI**: Amazon Linux 2023 (64-bit ARM o x86)
   - **Instance type**: `t3.medium` (2 vCPU, 4 GB RAM)
   - **Key pair**: Crea o selecciona una key pair
   - **Network settings**: 
     - VPC: El mismo que RDS
     - Security group: Crea uno nuevo llamado `emolearn-server-sg`
       - Permite SSH (22) desde tu IP
       - Permite HTTP (80) desde anywhere
       - Permite HTTPS (443) desde anywhere
   - **Storage**: 20 GB gp3

### Script de Instalación Inicial

Conéctate a tu instancia EC2:

```bash
ssh -i tu-key.pem ec2-user@tu-ip-publica
```

Ejecuta el siguiente script:

```bash
#!/bin/bash

# Actualizar sistema
sudo yum update -y

# Instalar Node.js 20
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo yum install -y nodejs

# Instalar Git
sudo yum install -y git

# Instalar PM2 para gestión de procesos
sudo npm install -g pm2

# Instalar Nginx
sudo yum install -y nginx

# Crear directorio para la aplicación
sudo mkdir -p /var/www/emolearn
sudo chown ec2-user:ec2-user /var/www/emolearn

# Crear directorios para logs
sudo mkdir -p /var/log/emolearn
sudo chown ec2-user:ec2-user /var/log/emolearn

# Iniciar y habilitar Nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

## Paso 3: Desplegar la Aplicación

### Clonar el Repositorio

```bash
cd /var/www/emolearn
git clone https://github.com/tu-usuario/emolearn.git .
```

### Configurar Variables de Entorno

Crea el archivo `.env` en `/var/www/emolearn`:

```bash
nano .env
```

Contenido:

```env
# Base de datos MySQL (obtén el endpoint de RDS)
DATABASE_URL=mysql://emolearn_admin:TU_PASSWORD@emolearn-db.xxxxxxxxx.us-east-1.rds.amazonaws.com:3306/emolearn

# Configuración de sesión (genera un string aleatorio seguro)
SESSION_SECRET=tu-secreto-super-seguro-cambiar-por-uno-real

# OpenAI API (opcional, para el chatbot)
OPENAI_API_KEY=sk-tu-api-key-aqui

# Configuración del servidor
NODE_ENV=production
PORT=5000
```

### Instalar Dependencias y Construir

```bash
cd /var/www/emolearn

# Instalar dependencias
npm install

# Crear las tablas en la base de datos
npm run db:push

# Construir la aplicación
npm run build
```

### Iniciar con PM2

```bash
# Iniciar la aplicación
pm2 start ecosystem.config.js --env production

# Guardar configuración de PM2
pm2 save

# Configurar PM2 para iniciar al arrancar el sistema
pm2 startup systemd
# Ejecuta el comando que PM2 te muestra
```

## Paso 4: Configurar Nginx como Reverse Proxy

Crea el archivo de configuración de Nginx:

```bash
sudo nano /etc/nginx/conf.d/emolearn.conf
```

Contenido:

```nginx
# Redirigir HTTP a HTTPS
server {
    listen 80;
    server_name tu-dominio.com www.tu-dominio.com;
    
    # Si no tienes dominio, usa la IP pública:
    # server_name tu-ip-publica;
    
    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Tamaños de buffer
        proxy_buffer_size 128k;
        proxy_buffers 4 256k;
        proxy_busy_buffers_size 256k;
    }
    
    # WebSocket para alertas en tiempo real
    location /ws {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Reinicia Nginx:

```bash
sudo nginx -t  # Verificar configuración
sudo systemctl restart nginx
```

## Paso 5: Configurar SSL/HTTPS (Recomendado)

### Opción 1: Certificado Gratis con Let's Encrypt

```bash
# Instalar Certbot
sudo yum install -y certbot python3-certbot-nginx

# Obtener certificado (reemplaza tu-dominio.com)
sudo certbot --nginx -d tu-dominio.com -d www.tu-dominio.com

# Renovación automática
sudo certbot renew --dry-run
```

### Opción 2: Usar AWS Certificate Manager + Application Load Balancer

1. Ve a **Certificate Manager** y solicita un certificado para tu dominio
2. Crea un **Application Load Balancer**
3. Configura el balanceador para:
   - Escuchar en el puerto 443 (HTTPS) con el certificado
   - Redirigir el puerto 80 (HTTP) al 443
   - Target group apuntando a tu instancia EC2 en el puerto 80

## Paso 6: Verificar el Despliegue

### Verificar que la aplicación esté corriendo

```bash
# Ver estado de PM2
pm2 status

# Ver logs
pm2 logs emolearn

# Ver logs de Nginx
sudo tail -f /var/log/nginx/error.log
```

### Probar la aplicación

Abre tu navegador y ve a:
- `http://tu-ip-publica` (sin SSL)
- `https://tu-dominio.com` (con SSL)

## Paso 7: Configuración de Dominio (Opcional)

Si tienes un dominio:

1. Ve a **Route 53**
2. Crea una zona hospedada para tu dominio
3. Crea un registro **A** apuntando a la IP pública de tu EC2
4. O si usas ALB, crea un registro **A alias** apuntando al balanceador

## Mantenimiento

### Actualizar la Aplicación

```bash
cd /var/www/emolearn

# Descargar cambios
git pull origin main

# Instalar nuevas dependencias
npm install

# Reconstruir
npm run build

# Actualizar base de datos si hay cambios
npm run db:push

# Reiniciar aplicación
pm2 restart emolearn
```

### Monitoreo

```bash
# Ver estado de PM2
pm2 status

# Ver logs en tiempo real
pm2 logs emolearn

# Ver métricas
pm2 monit

# Ver logs de Nginx
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### Respaldos de Base de Datos

AWS RDS crea respaldos automáticos, pero puedes crear uno manual:

```bash
aws rds create-db-snapshot \
    --db-instance-identifier emolearn-db \
    --db-snapshot-identifier emolearn-backup-$(date +%Y%m%d)
```

## Solución de Problemas

### La aplicación no inicia

```bash
# Ver logs de PM2
pm2 logs emolearn --lines 100

# Verificar variables de entorno
pm2 env 0

# Reiniciar PM2
pm2 restart emolearn
```

### Error de conexión a la base de datos

```bash
# Verificar que RDS esté disponible
aws rds describe-db-instances --db-instance-identifier emolearn-db

# Probar conexión desde EC2
mysql -h emolearn-db.xxxxxxxxx.us-east-1.rds.amazonaws.com -u emolearn_admin -p
```

### Nginx muestra error 502

```bash
# Verificar que la aplicación esté corriendo
pm2 status

# Verificar puertos
sudo netstat -tlnp | grep 5000

# Reiniciar Nginx
sudo systemctl restart nginx
```

## Costos Estimados (AWS)

Para una aplicación pequeña/mediana:
- **EC2 t3.medium**: ~$30-35/mes
- **RDS db.t3.micro**: ~$15-20/mes
- **Data transfer**: ~$10-20/mes
- **Total estimado**: ~$55-75/mes

**Nota**: Usa la calculadora de precios de AWS para estimaciones precisas según tu región y uso.

## Seguridad

### Checklist de Seguridad

- [ ] Cambiar la contraseña de la base de datos regularmente
- [ ] Usar secretos fuertes para SESSION_SECRET
- [ ] Configurar security groups correctamente (solo puertos necesarios)
- [ ] Habilitar HTTPS con certificados válidos
- [ ] Mantener el sistema actualizado (`sudo yum update -y`)
- [ ] Configurar CloudWatch para monitoreo
- [ ] Habilitar logs de auditoría en RDS
- [ ] Usar IAM roles en lugar de credenciales hardcodeadas
- [ ] Configurar respaldos automáticos
- [ ] Implementar rate limiting en Nginx si es necesario

## Siguientes Pasos

1. Configurar CloudWatch para alertas
2. Implementar CI/CD con GitHub Actions
3. Configurar autoscaling para alta disponibilidad
4. Implementar CDN (CloudFront) para assets estáticos
5. Configurar logs centralizados con CloudWatch Logs
