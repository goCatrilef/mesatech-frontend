# MesaTech Cloud – Frontend React + MSAL (EP1, DSY1107)

SPA en React (Vite) que inicia sesión con **Microsoft Entra ID** (MSAL), obtiene un **Access Token** para el API y consume el backend **solo a través de AWS API Gateway**.

```
React (MSAL) ─► Entra ID (login, tokens) ─► API Gateway (JWT Authorizer + CORS) ─► BFF (Spring Security) ─► microservicios ─► RDS
```

## Ejecutar

```bash
npm install
cp .env.example .env      # en Windows: copy .env.example .env  (y completar los 4 valores)
npm run dev               # http://localhost:3000
```

El puerto 3000 es fijo: el Redirect URI de Entra ID debe ser exactamente `http://localhost:3000`.

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/authConfig.js` | Configuración de MSAL (tenant, client id, redirect URI) y scope del API. Todo viene del `.env`. |
| `src/main.jsx` | Crea el `PublicClientApplication`, lo inicializa y envuelve la app en `MsalProvider`. |
| `src/App.jsx` | Login/logout, datos del usuario (nombre y correo), claims del Access Token, roles y paneles. |
| `src/api.js` | Obtiene el Access Token (`acquireTokenSilent`) y llama a API Gateway con `Authorization: Bearer`. |
| `src/Paneles.jsx` | Catálogo (v1 y v2) y Solicitudes, con acciones distintas según el rol. |
| `src/Pruebas.jsx` | Las pruebas mínimas de la sección 11 del enunciado, con esperado vs. obtenido. |

## Por qué los roles se leen del Access Token

Los *App Roles* (`Cliente`, `Operador`, `Administrador`) están definidos en el registro del **API**, por eso viajan en el claim `roles` del **Access Token** (el que valida el BFF) y no en el ID Token de la SPA. La pantalla solo usa esos roles para mostrar u ocultar botones; la seguridad real la aplican API Gateway y el BFF.

## Sin secretos

El `.env` real no se sube (está en `.gitignore`). Los valores de `VITE_*` son identificadores públicos de Entra ID; la SPA no usa client secret.
