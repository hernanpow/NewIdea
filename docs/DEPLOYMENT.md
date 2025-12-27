# Guía de Deployment

Esta guía te ayudará a desplegar Review Analysis SaaS en producción.

## Opciones de Deployment

1. **Vercel** (Recomendado) - Fácil y rápido
2. **Railway** - Alternativa con PostgreSQL incluido
3. **AWS / DigitalOcean** - Mayor control
4. **Docker** - Cualquier plataforma

---

## Opción 1: Vercel (Recomendado)

Vercel es la plataforma oficial de Next.js y ofrece deployment sencillo.

### Requisitos Previos

- Cuenta en [Vercel](https://vercel.com)
- Repositorio en GitHub/GitLab/Bitbucket
- Base de datos PostgreSQL (puedes usar Vercel Postgres, Supabase, o Neon)

### Paso 1: Preparar la Base de Datos

#### Opción A: Vercel Postgres

1. En tu proyecto de Vercel, ve a "Storage"
2. Crea una nueva base de datos Postgres
3. Copia la `DATABASE_URL` proporcionada

#### Opción B: Supabase (Gratis)

1. Ve a [Supabase](https://supabase.com)
2. Crea un nuevo proyecto
3. Ve a "Settings" > "Database"
4. Copia la "Connection String" (URI mode)
5. Asegúrate de usar el modo de conexión directa

#### Opción C: Neon (Gratis)

1. Ve a [Neon](https://neon.tech)
2. Crea un nuevo proyecto
3. Copia la connection string

### Paso 2: Push a GitHub

```bash
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/tu-usuario/tu-repo.git
git push -u origin main
```

### Paso 3: Importar en Vercel

1. Ve a [Vercel](https://vercel.com/new)
2. Selecciona "Import Git Repository"
3. Conecta tu cuenta de GitHub
4. Selecciona el repositorio
5. Haz clic en "Import"

### Paso 4: Configurar Variables de Entorno

En Vercel, configura estas variables:

```env
DATABASE_URL=postgresql://...
NEXTAUTH_URL=https://tu-app.vercel.app
NEXTAUTH_SECRET=genera-nuevo-secret-aqui
GOOGLE_CLIENT_ID=tu-google-client-id
GOOGLE_CLIENT_SECRET=tu-google-client-secret
GOOGLE_API_KEY=tu-google-api-key
OPENAI_API_KEY=tu-openai-api-key
NODE_ENV=production
```

**Importante**: Para `NEXTAUTH_URL`, usa el dominio que Vercel te asigne (ej: `https://review-analysis-xyz.vercel.app`)

### Paso 5: Actualizar Google OAuth

1. Ve a [Google Cloud Console](https://console.cloud.google.com)
2. En "Credentials", edita tu OAuth 2.0 Client ID
3. Añade a "Authorized redirect URIs":
   ```
   https://tu-app.vercel.app/api/auth/callback/google
   ```
4. Añade a "Authorized JavaScript origins":
   ```
   https://tu-app.vercel.app
   ```

### Paso 6: Deploy

1. Haz clic en "Deploy" en Vercel
2. Espera a que termine el build
3. Vercel ejecutará automáticamente `prisma generate` gracias al script `postinstall`

### Paso 7: Configurar la Base de Datos

Después del primer deploy:

```bash
# Instala Vercel CLI
npm i -g vercel

# Login
vercel login

# Link al proyecto
vercel link

# Ejecuta Prisma push
vercel env pull .env.local
npx prisma db push
```

O manualmente desde Vercel CLI:

```bash
vercel env pull
npx prisma db push
```

### Paso 8: Verificar

1. Visita tu URL de Vercel
2. Intenta iniciar sesión
3. Sincroniza negocios y reviews
4. Verifica que todo funcione correctamente

---

## Opción 2: Railway

Railway ofrece PostgreSQL integrado y es muy fácil de usar.

### Paso 1: Crear Cuenta

1. Ve a [Railway](https://railway.app)
2. Crea una cuenta con GitHub

### Paso 2: Nuevo Proyecto

1. Haz clic en "New Project"
2. Selecciona "Deploy from GitHub repo"
3. Conecta tu repositorio

### Paso 3: Añadir PostgreSQL

1. Haz clic en "+ New"
2. Selecciona "Database" > "PostgreSQL"
3. Railway creará una base de datos automáticamente

### Paso 4: Configurar Variables

1. Haz clic en tu servicio Next.js
2. Ve a "Variables"
3. Añade todas las variables de entorno:

```env
DATABASE_URL=${{Postgres.DATABASE_URL}}  # Railway lo vincula automáticamente
NEXTAUTH_URL=${{RAILWAY_PUBLIC_DOMAIN}}
NEXTAUTH_SECRET=tu-secret
GOOGLE_CLIENT_ID=tu-client-id
GOOGLE_CLIENT_SECRET=tu-client-secret
GOOGLE_API_KEY=tu-api-key
OPENAI_API_KEY=tu-openai-key
NODE_ENV=production
```

### Paso 5: Deploy

Railway deployará automáticamente. Luego:

1. Copia el dominio público que Railway te asigna
2. Actualiza `NEXTAUTH_URL` con ese dominio
3. Actualiza Google OAuth redirect URIs
4. Re-deploya si es necesario

---

## Opción 3: Docker

### Dockerfile

Crea un `Dockerfile`:

```dockerfile
FROM node:18-alpine AS base

# Dependencies
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package*.json ./
RUN npm ci

# Builder
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Generate Prisma Client
RUN npx prisma generate

# Build Next.js
ENV NEXT_TELEMETRY_DISABLED 1
RUN npm run build

# Runner
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/prisma ./prisma

USER nextjs

EXPOSE 3000

ENV PORT 3000

CMD ["node", "server.js"]
```

### docker-compose.yml

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://postgres:password@db:5432/review_analysis
      - NEXTAUTH_URL=http://localhost:3000
      - NEXTAUTH_SECRET=${NEXTAUTH_SECRET}
      - GOOGLE_CLIENT_ID=${GOOGLE_CLIENT_ID}
      - GOOGLE_CLIENT_SECRET=${GOOGLE_CLIENT_SECRET}
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    depends_on:
      - db

  db:
    image: postgres:14
    environment:
      - POSTGRES_PASSWORD=password
      - POSTGRES_DB=review_analysis
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

volumes:
  postgres_data:
```

### Deploy con Docker

```bash
# Build y run
docker-compose up -d

# Ver logs
docker-compose logs -f

# Ejecutar migraciones
docker-compose exec app npx prisma db push
```

---

## Opción 4: DigitalOcean / AWS / VPS

### Requisitos

- Servidor con Ubuntu 22.04+
- Node.js 18+ instalado
- PostgreSQL instalado
- Nginx (para proxy reverso)
- PM2 (para process management)

### Paso 1: Preparar el Servidor

```bash
# Actualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Instalar PostgreSQL
sudo apt install postgresql postgresql-contrib

# Instalar PM2
sudo npm install -g pm2

# Instalar Nginx
sudo apt install nginx
```

### Paso 2: Configurar PostgreSQL

```bash
sudo -u postgres psql

CREATE DATABASE review_analysis_db;
CREATE USER review_user WITH PASSWORD 'tu-password-seguro';
GRANT ALL PRIVILEGES ON DATABASE review_analysis_db TO review_user;
\q
```

### Paso 3: Clonar y Configurar la App

```bash
# Clonar
cd /var/www
sudo git clone <tu-repo> review-analysis
cd review-analysis
sudo chown -R $USER:$USER /var/www/review-analysis

# Instalar dependencias
npm install

# Configurar .env
nano .env
# (Pega tus variables de entorno)

# Generar Prisma
npx prisma generate

# Push schema
npx prisma db push

# Build
npm run build
```

### Paso 4: Configurar PM2

```bash
# Crear archivo ecosystem
nano ecosystem.config.js
```

```javascript
module.exports = {
  apps: [{
    name: 'review-analysis',
    script: 'npm',
    args: 'start',
    cwd: '/var/www/review-analysis',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    }
  }]
}
```

```bash
# Iniciar con PM2
pm2 start ecosystem.config.js

# Guardar configuración
pm2 save

# Auto-start en boot
pm2 startup
```

### Paso 5: Configurar Nginx

```bash
sudo nano /etc/nginx/sites-available/review-analysis
```

```nginx
server {
    listen 80;
    server_name tu-dominio.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Habilitar sitio
sudo ln -s /etc/nginx/sites-available/review-analysis /etc/nginx/sites-enabled/

# Test config
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

### Paso 6: SSL con Let's Encrypt

```bash
# Instalar Certbot
sudo apt install certbot python3-certbot-nginx

# Obtener certificado
sudo certbot --nginx -d tu-dominio.com

# Auto-renovación
sudo certbot renew --dry-run
```

---

## Checklist Post-Deployment

- [ ] La app carga correctamente
- [ ] El login con Google funciona
- [ ] Se pueden sincronizar negocios
- [ ] Se pueden sincronizar reviews
- [ ] El análisis con IA funciona
- [ ] Las notificaciones se crean
- [ ] Las variables de entorno están configuradas
- [ ] La base de datos está accesible
- [ ] SSL está configurado (HTTPS)
- [ ] Los logs se están monitoreando

## Monitoreo y Mantenimiento

### Logs en Vercel

- Ve a tu proyecto > "Deployments"
- Haz clic en un deployment > "Logs"

### Logs en Railway

- Haz clic en tu servicio
- Ve a "Deployments" > "View Logs"

### Logs con PM2

```bash
pm2 logs review-analysis
pm2 monit
```

### Actualizar la Aplicación

#### Vercel/Railway
Solo haz push a tu repositorio:
```bash
git push origin main
```

#### VPS con PM2
```bash
cd /var/www/review-analysis
git pull
npm install
npx prisma generate
npm run build
pm2 restart review-analysis
```

## Troubleshooting

### Error: Prisma Client not generated

```bash
npx prisma generate
```

### Error: Database connection failed

Verifica:
- `DATABASE_URL` es correcta
- La base de datos está corriendo
- Las credenciales son correctas
- El servidor permite conexiones externas (si es remoto)

### Error 500 en producción

1. Revisa los logs
2. Verifica todas las variables de entorno
3. Asegúrate que `NEXTAUTH_URL` sea la URL correcta
4. Verifica que Google OAuth redirect URIs incluyan tu dominio de producción

---

¿Problemas? Revisa los logs y la documentación de Next.js: https://nextjs.org/docs/deployment
