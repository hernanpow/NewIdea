# Review Analysis SaaS

Una aplicación SaaS completa para analizar reviews de Google My Business, generar recomendaciones inteligentes con IA, y automatizar respuestas a clientes.

## Características Principales

### ✅ Implementadas

- **Autenticación con Google OAuth**: Inicio de sesión seguro y conexión con Google My Business
- **Sincronización de Reviews**: Importa automáticamente todas las reviews de tus negocios
- **Análisis de Sentimientos con IA**: Usa OpenAI para analizar el sentimiento de cada review
- **Generación de Recomendaciones**: Obtén sugerencias accionables para mejorar tu negocio
- **Respuestas Automáticas**: Genera respuestas personalizadas con IA para cada review
- **Dashboard Interactivo**: Visualiza estadísticas y métricas de tus reviews
- **Sistema de Notificaciones**: Recibe alertas sobre nuevas reviews y análisis

### 🚀 Próximas Características

- Gráficos y visualizaciones avanzadas
- Análisis de tendencias temporales
- Exportación de reportes en PDF
- Webhooks para notificaciones en tiempo real
- Integración con más plataformas (Yelp, TripAdvisor, etc.)

## Stack Tecnológico

- **Frontend**: Next.js 14 (App Router), React, TypeScript, TailwindCSS
- **Backend**: Next.js API Routes
- **Base de Datos**: PostgreSQL con Prisma ORM
- **Autenticación**: NextAuth.js con Google OAuth
- **IA**: OpenAI GPT-4 para análisis y generación de contenido
- **APIs Externas**: Google Business Profile API

## Requisitos Previos

- Node.js 18+ instalado
- PostgreSQL 14+ instalado y corriendo
- Cuenta de Google Cloud Platform
- API Key de OpenAI

## Configuración Inicial

### 1. Clonar el Repositorio

```bash
git clone <repository-url>
cd NewIdea
npm install
```

### 2. Configurar Google Cloud Platform

#### a) Crear un Proyecto en Google Cloud

1. Ve a [Google Cloud Console](https://console.cloud.google.com/)
2. Crea un nuevo proyecto
3. Habilita las siguientes APIs:
   - Google My Business API
   - Google Business Profile API
   - Google+ API

#### b) Configurar OAuth 2.0

1. Ve a "APIs & Services" > "Credentials"
2. Crea credenciales OAuth 2.0:
   - Tipo de aplicación: Web application
   - Authorized JavaScript origins: `http://localhost:3000`
   - Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google`
3. Guarda el **Client ID** y **Client Secret**

### 3. Obtener API Key de OpenAI

1. Ve a [OpenAI Platform](https://platform.openai.com/)
2. Crea una cuenta o inicia sesión
3. Ve a "API Keys" y crea una nueva key
4. Guarda la API key

### 4. Configurar Base de Datos PostgreSQL

```bash
# Crear base de datos
createdb review_analysis_db

# O usando psql
psql -U postgres
CREATE DATABASE review_analysis_db;
\q
```

### 5. Configurar Variables de Entorno

Copia el archivo `.env.example` a `.env`:

```bash
cp .env.example .env
```

Edita `.env` y completa las variables:

```env
# Database
DATABASE_URL="postgresql://usuario:contraseña@localhost:5432/review_analysis_db?schema=public"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="genera-un-secret-con-openssl-rand-base64-32"

# Google OAuth
GOOGLE_CLIENT_ID="tu-client-id-de-google"
GOOGLE_CLIENT_SECRET="tu-client-secret-de-google"

# Google Business Profile API
GOOGLE_API_KEY="tu-api-key-de-google"

# OpenAI
OPENAI_API_KEY="tu-api-key-de-openai"

# App Settings
NODE_ENV="development"
```

Para generar `NEXTAUTH_SECRET`:
```bash
openssl rand -base64 32
```

### 6. Configurar la Base de Datos con Prisma

```bash
# Generar el cliente de Prisma
npx prisma generate

# Crear las tablas en la base de datos
npx prisma db push

# (Opcional) Abrir Prisma Studio para ver la base de datos
npm run db:studio
```

## Ejecución

### Modo Desarrollo

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:3000`

### Modo Producción

```bash
npm run build
npm start
```

## Uso de la Aplicación

### 1. Iniciar Sesión

1. Ve a `http://localhost:3000`
2. Haz clic en "Iniciar Sesión"
3. Autoriza la aplicación con tu cuenta de Google que tenga acceso a Google My Business

### 2. Sincronizar Negocios

1. Una vez autenticado, ve al Dashboard
2. Haz clic en "Sincronizar Negocios"
3. Esto importará todos tus negocios de Google My Business

### 3. Sincronizar Reviews

1. Selecciona un negocio del listado
2. Haz clic en "Sincronizar Reviews"
3. La aplicación importará todas las reviews y las analizará automáticamente

### 4. Generar Análisis

1. Con las reviews sincronizadas, haz clic en "Generar Análisis"
2. La IA procesará todas las reviews del último mes
3. Recibirás:
   - Estadísticas detalladas
   - Análisis de sentimientos
   - Temas más mencionados
   - Recomendaciones accionables

### 5. Respuestas Automáticas

Las respuestas automáticas se pueden generar a través de la API:

```bash
curl -X POST http://localhost:3000/api/reviews/auto-respond \
  -H "Content-Type: application/json" \
  -d '{
    "reviewId": "review-id",
    "autoSend": false
  }'
```

## Estructura del Proyecto

```
├── prisma/
│   └── schema.prisma          # Esquema de base de datos
├── src/
│   ├── app/
│   │   ├── api/               # API Routes
│   │   │   ├── auth/          # Autenticación
│   │   │   ├── businesses/    # Gestión de negocios
│   │   │   ├── reviews/       # Gestión de reviews
│   │   │   ├── analysis/      # Análisis y recomendaciones
│   │   │   └── notifications/ # Notificaciones
│   │   ├── auth/              # Páginas de autenticación
│   │   ├── dashboard/         # Dashboard principal
│   │   ├── layout.tsx         # Layout principal
│   │   └── page.tsx           # Página de inicio
│   ├── components/
│   │   ├── ui/                # Componentes de UI reutilizables
│   │   ├── dashboard/         # Componentes del dashboard
│   │   └── providers/         # Providers (NextAuth, etc.)
│   ├── lib/
│   │   ├── auth.ts            # Configuración de NextAuth
│   │   ├── prisma.ts          # Cliente de Prisma
│   │   └── utils.ts           # Utilidades
│   ├── services/
│   │   ├── google-business.service.ts  # Servicio de Google Business API
│   │   └── ai-analysis.service.ts      # Servicio de análisis con IA
│   └── types/
│       ├── index.ts           # Tipos TypeScript
│       └── next-auth.d.ts     # Tipos de NextAuth
├── .env.example               # Ejemplo de variables de entorno
├── package.json
└── README.md
```

## API Endpoints

### Autenticación

- `GET /api/auth/signin` - Página de inicio de sesión
- `GET /api/auth/signout` - Cerrar sesión
- `GET/POST /api/auth/[...nextauth]` - Endpoints de NextAuth

### Negocios

- `GET /api/businesses` - Obtener negocios del usuario
- `POST /api/businesses/sync` - Sincronizar negocios desde Google

### Reviews

- `POST /api/reviews/sync` - Sincronizar reviews de un negocio
- `POST /api/reviews/auto-respond` - Generar respuesta automática
- `PATCH /api/reviews/auto-respond` - Aprobar/enviar respuesta

### Análisis

- `POST /api/analysis/generate` - Generar análisis completo

## Modelos de Base de Datos

### User
Usuario de la aplicación (dueño del negocio)

### Business
Negocio vinculado desde Google My Business

### Review
Review individual de un cliente

### Analysis
Análisis periódico generado por IA

### AutoResponse
Respuestas automáticas generadas para reviews

### Notification
Notificaciones del sistema

Ver `prisma/schema.prisma` para detalles completos.

## Solución de Problemas

### Error: "No Google account connected"

**Solución**: Asegúrate de haber autorizado la aplicación con los permisos correctos. Cierra sesión y vuelve a iniciar sesión.

### Error al sincronizar reviews

**Solución**: Verifica que:
- Tu cuenta de Google tenga acceso al Google My Business
- Las APIs estén habilitadas en Google Cloud
- El access token no haya expirado

### Error de Prisma

**Solución**:
```bash
# Regenerar el cliente
npx prisma generate

# Resetear la base de datos (cuidado: borra todos los datos)
npx prisma db push --force-reset
```

### Errores de OpenAI

**Solución**: Verifica que:
- Tu API key sea válida
- Tengas créditos disponibles en tu cuenta
- La API key tenga permisos para GPT-4

## Deployment

### Vercel (Recomendado)

1. Haz push del código a GitHub
2. Importa el proyecto en [Vercel](https://vercel.com)
3. Configura las variables de entorno en Vercel
4. Agrega la URL de producción a Google Cloud Console (Authorized redirect URIs)
5. Deploy

### Docker

```bash
# Construir imagen
docker build -t review-analysis-saas .

# Ejecutar
docker run -p 3000:3000 --env-file .env review-analysis-saas
```

## Contribuir

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## Licencia

Este proyecto es privado y propietario.

## Soporte

Para preguntas o soporte, contacta a [tu-email@ejemplo.com]

---

Desarrollado con ❤️ usando Next.js, OpenAI, y Google Business Profile API
