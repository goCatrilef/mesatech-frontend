import { InteractionRequiredAuthError } from "@azure/msal-browser";
import { API_URL, loginRequest } from "./authConfig.js";

/** Decodifica el payload de un JWT (solo para mostrar claims; la validacion real la hacen API Gateway y el BFF). */
export function decodificarJwt(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(payload)
        .split("")
        .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/** Obtiene el Access Token del API sin molestar al usuario; si hace falta, vuelve a pedir login. */
export async function obtenerAccessToken(instance, account) {
  try {
    const r = await instance.acquireTokenSilent({ ...loginRequest, account });
    return r.accessToken;
  } catch (e) {
    if (e instanceof InteractionRequiredAuthError) {
      await instance.acquireTokenRedirect({ ...loginRequest, account });
      return null;
    }
    throw e;
  }
}

/**
 * Llama al API a traves de AWS API Gateway.
 *  - Por defecto envia "Authorization: Bearer <access_token>".
 *  - sinToken: no envia Authorization (prueba "solicitud sin token").
 *  - tokenManual: envia ese token en vez del real (pruebas de JWT invalido o expirado).
 */
export async function llamarApi({ instance, account, metodo = "GET", ruta, cuerpo, sinToken = false, tokenManual }) {
  const headers = {};
  if (cuerpo !== undefined) headers["Content-Type"] = "application/json";

  if (!sinToken) {
    const token = tokenManual ?? (await obtenerAccessToken(instance, account));
    if (!token) return { status: 0, ok: false, data: "Redirigiendo a Microsoft para renovar la sesion..." };
    headers["Authorization"] = `Bearer ${token}`;
  }

  const inicio = performance.now();
  try {
    const res = await fetch(API_URL + ruta, {
      method: metodo,
      headers,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
    const texto = await res.text();
    let data = texto;
    try {
      data = texto ? JSON.parse(texto) : null;
    } catch {
      /* respuesta que no es JSON: se muestra como texto */
    }
    return {
      status: res.status,
      ok: res.ok,
      data,
      eventId: res.headers.get("X-Event-Id"), // visible solo si API Gateway lo expone en CORS (Expose headers)
      ms: Math.round(performance.now() - inicio),
    };
  } catch (e) {
    // Error de red o bloqueo de CORS: el navegador no deja leer la respuesta
    return {
      status: 0,
      ok: false,
      data: `Error de red o CORS: ${e.message}. Revisa la URL de API Gateway y la configuracion de CORS.`,
    };
  }
}
