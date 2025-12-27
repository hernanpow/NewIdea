# Configuración de Google Cloud Platform y Google My Business API

Esta guía detalla paso a paso cómo configurar Google Cloud Platform para usar la aplicación.

## Paso 1: Crear Proyecto en Google Cloud

1. Ve a [Google Cloud Console](https://console.cloud.google.com/)
2. Haz clic en el menú desplegable del proyecto (arriba)
3. Haz clic en "New Project"
4. Nombre del proyecto: "Review Analysis SaaS" (o el que prefieras)
5. Haz clic en "Create"

## Paso 2: Habilitar las APIs Necesarias

### Google Business Profile API

1. En la consola, ve a "APIs & Services" > "Library"
2. Busca "Google Business Profile API"
3. Haz clic en la API
4. Haz clic en "Enable"

### Google My Business API

1. En "APIs & Services" > "Library"
2. Busca "My Business Account Management API"
3. Haz clic en "Enable"
4. Repite el proceso para:
   - "My Business Business Information API"
   - "My Business Verifications API"

## Paso 3: Configurar OAuth Consent Screen

1. Ve a "APIs & Services" > "OAuth consent screen"
2. Selecciona "External" (a menos que uses Google Workspace)
3. Haz clic en "Create"

### Información de la Aplicación

- **App name**: Review Analysis SaaS
- **User support email**: tu-email@gmail.com
- **App logo**: (opcional)
- **Application home page**: http://localhost:3000
- **Application privacy policy**: (puedes dejarlo vacío en desarrollo)
- **Application terms of service**: (puedes dejarlo vacío en desarrollo)
- **Authorized domains**: localhost (en desarrollo)
- **Developer contact email**: tu-email@gmail.com

4. Haz clic en "Save and Continue"

### Scopes (Alcances)

1. Haz clic en "Add or Remove Scopes"
2. Filtra y selecciona:
   - `../auth/userinfo.email`
   - `../auth/userinfo.profile`
   - `openid`
3. Además, añade manualmente estos scopes:
   - `https://www.googleapis.com/auth/business.manage`

4. Haz clic en "Update" y luego "Save and Continue"

### Test Users (Usuarios de Prueba)

Si tu app está en modo "Testing":

1. Haz clic en "Add Users"
2. Añade tu email de Google My Business
3. Haz clic en "Save and Continue"

## Paso 4: Crear Credenciales OAuth 2.0

1. Ve a "APIs & Services" > "Credentials"
2. Haz clic en "Create Credentials" > "OAuth client ID"

### Configuración del Cliente OAuth

- **Application type**: Web application
- **Name**: Review Analysis SaaS Web Client

#### Authorized JavaScript origins

Para **desarrollo**:
```
http://localhost:3000
```

Para **producción**:
```
https://tu-dominio.com
```

#### Authorized redirect URIs

Para **desarrollo**:
```
http://localhost:3000/api/auth/callback/google
```

Para **producción**:
```
https://tu-dominio.com/api/auth/callback/google
```

3. Haz clic en "Create"

### Guardar las Credenciales

Aparecerá un modal con:
- **Client ID**: Algo como `123456789-abc123.apps.googleusercontent.com`
- **Client Secret**: Algo como `GOCSPX-abc123def456`

**¡IMPORTANTE!** Guarda estos valores en tu archivo `.env`:

```env
GOOGLE_CLIENT_ID="tu-client-id-aqui"
GOOGLE_CLIENT_SECRET="tu-client-secret-aqui"
```

## Paso 5: Crear API Key (Opcional)

Para algunas operaciones puede ser útil tener una API key:

1. Ve a "APIs & Services" > "Credentials"
2. Haz clic en "Create Credentials" > "API key"
3. Copia la API key
4. (Opcional pero recomendado) Haz clic en "Restrict Key":
   - Application restrictions: None (o HTTP referrers si prefieres)
   - API restrictions: Selecciona solo las APIs de Google My Business

5. Guarda en `.env`:
```env
GOOGLE_API_KEY="tu-api-key-aqui"
```

## Paso 6: Verificar Acceso a Google My Business

### Requisitos

1. Debes tener una cuenta de Google My Business activa
2. Debes ser propietario o administrador de al menos un negocio
3. El negocio debe estar verificado en Google

### Verificar Acceso

1. Ve a [Google Business Profile](https://business.google.com/)
2. Verifica que puedas ver tus negocios
3. Asegúrate de estar usando la misma cuenta que usarás para autenticarte en la app

## Paso 7: Probar la Configuración

1. Inicia la aplicación:
   ```bash
   npm run dev
   ```

2. Ve a `http://localhost:3000`
3. Haz clic en "Iniciar Sesión"
4. Autoriza la aplicación con tu cuenta de Google
5. Deberías ver una pantalla pidiendo permisos para:
   - Ver tu información básica
   - Gestionar tu cuenta de Google My Business

6. Acepta los permisos
7. Deberías ser redirigido al dashboard

## Solución de Problemas Comunes

### Error: "redirect_uri_mismatch"

**Causa**: La URL de redirección no coincide con las configuradas en Google Cloud.

**Solución**:
- Verifica que la URL en "Authorized redirect URIs" sea exactamente: `http://localhost:3000/api/auth/callback/google`
- No debe tener espacios ni caracteres extra
- Debe incluir el protocolo `http://`

### Error: "Access blocked: Authorization Error"

**Causa**: La app está en modo "Testing" y el usuario no está en la lista de test users.

**Solución**:
1. Ve a "OAuth consent screen"
2. Añade tu email en "Test users"
3. O publica la app (no recomendado en desarrollo)

### Error: "This app isn't verified"

**Causa**: Google no ha verificado tu aplicación.

**Solución**: En desarrollo, puedes hacer clic en "Advanced" > "Go to [app name] (unsafe)". Para producción, deberás pasar el proceso de verificación de Google.

### Error: "insufficient_permissions"

**Causa**: No se solicitaron los scopes correctos.

**Solución**:
1. Verifica que en OAuth consent screen hayas añadido el scope:
   `https://www.googleapis.com/auth/business.manage`
2. Cierra sesión en la app y vuelve a autenticarte
3. Verifica que en `src/lib/auth.ts` los scopes estén configurados correctamente

### No se obtienen los negocios

**Causa posible 1**: No tienes negocios en Google My Business
**Solución**: Crea un negocio en business.google.com

**Causa posible 2**: El access token expiró
**Solución**: La app debería refrescar el token automáticamente. Si no, cierra sesión y vuelve a iniciar.

**Causa posible 3**: La API de Google My Business no está habilitada
**Solución**: Vuelve a verificar que todas las APIs estén habilitadas (Paso 2)

## Publicar la Aplicación (Producción)

Cuando estés listo para producción:

### 1. Verificación de la App

Para obtener acceso completo sin restricciones:

1. Ve a "OAuth consent screen"
2. Haz clic en "Publish App"
3. Si usas scopes sensibles (como `business.manage`), necesitarás pasar por un proceso de verificación:
   - Completa el cuestionario de seguridad
   - Proporciona un video demo de tu app
   - Espera la revisión de Google (puede tomar semanas)

### 2. Actualizar URLs

1. Añade tu dominio de producción a "Authorized domains"
2. Añade las URLs de producción a:
   - Authorized JavaScript origins: `https://tu-dominio.com`
   - Authorized redirect URIs: `https://tu-dominio.com/api/auth/callback/google`

### 3. Actualizar Variables de Entorno

En tu servidor de producción (Vercel, etc.):

```env
NEXTAUTH_URL="https://tu-dominio.com"
GOOGLE_CLIENT_ID="tu-client-id"
GOOGLE_CLIENT_SECRET="tu-client-secret"
```

## Referencias

- [Google Cloud Console](https://console.cloud.google.com/)
- [Google My Business API Docs](https://developers.google.com/my-business)
- [OAuth 2.0 for Web Server Apps](https://developers.google.com/identity/protocols/oauth2/web-server)
- [NextAuth.js Google Provider](https://next-auth.js.org/providers/google)

## Recursos Adicionales

### Límites de Cuota

Google My Business API tiene límites de cuota:
- Requests por día: 1,000 (puede incrementarse solicitando a Google)
- Requests por usuario por segundo: 10

Para monitorear tu uso:
1. Ve a "APIs & Services" > "Dashboard"
2. Selecciona la API de Google My Business
3. Ve la sección "Quotas"

### Monitoreo

Para ver logs y errores:
1. Ve a "Logging" > "Logs Explorer" en Google Cloud
2. Filtra por tu proyecto
3. Busca errores relacionados con las APIs

---

¿Necesitas ayuda? Revisa la [documentación oficial de Google](https://developers.google.com/my-business) o contacta al soporte del proyecto.
