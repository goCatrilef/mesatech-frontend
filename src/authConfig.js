// Configuracion de MSAL. Todos los valores vienen del archivo .env (variables VITE_*), nunca del codigo.
const tenantId = import.meta.env.VITE_TENANT_ID;
const apiClientId = import.meta.env.VITE_API_CLIENT_ID;

export const msalConfig = {
  auth: {
    clientId: import.meta.env.VITE_SPA_CLIENT_ID, // registro de la SPA
    authority: `https://login.microsoftonline.com/${tenantId}`, // tenant (Authority)
    redirectUri: window.location.origin, // debe estar registrado como "Single-page application" en Entra ID
    postLogoutRedirectUri: window.location.origin,
  },
  cache: {
    cacheLocation: "sessionStorage", // el token no queda guardado al cerrar la pestana
  },
};

// Scope que expone el registro del API ("Expose an API"). Es el permiso delegado que pide la SPA.
export const apiScopes = [`api://${apiClientId}/access_as_user`];

// loginRequest: se pide el scope del API desde el login, asi el Access Token queda emitido para el API (no para Microsoft Graph).
export const loginRequest = { scopes: apiScopes };

// Unico punto de entrada al backend: AWS API Gateway (HTTP API). React nunca llama al BFF ni a los microservicios directamente.
export const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
