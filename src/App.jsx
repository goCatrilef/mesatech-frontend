import { useEffect, useMemo, useState } from "react";
import { InteractionStatus } from "@azure/msal-browser";
import { AuthenticatedTemplate, UnauthenticatedTemplate, useMsal } from "@azure/msal-react";
import { loginRequest } from "./authConfig.js";
import { decodificarJwt, llamarApi, obtenerAccessToken } from "./api.js";
import { Boton, Panel } from "./ui.jsx";
import { Catalogo, Solicitudes } from "./Paneles.jsx";
import Pruebas from "./Pruebas.jsx";

export default function App() {
  const { instance, accounts, inProgress } = useMsal();
  const cuenta = accounts[0];
  const [claims, setClaims] = useState(null);
  const [error, setError] = useState(null);
  const [verClaims, setVerClaims] = useState(false);

  // Inicio de sesion: redirige a Microsoft Entra ID (flujo Authorization Code + PKCE).
  const iniciarSesion = () => instance.loginRedirect(loginRequest);
  // Cierre de sesion: cierra la sesion en Entra ID y vuelve a la aplicacion.
  const cerrarSesion = () => instance.logoutRedirect({ account: cuenta });

  // Con la sesion lista se pide el Access Token del API. Los roles (App Roles) vienen en ESE token (claim "roles"),
  // porque los roles estan definidos en el registro del API, no en el de la SPA.
  useEffect(() => {
    if (cuenta && inProgress === InteractionStatus.None) {
      obtenerAccessToken(instance, cuenta)
        .then((t) => t && setClaims(decodificarJwt(t)))
        .catch((e) => setError(e.message));
    }
  }, [cuenta, inProgress, instance]);

  const roles = claims?.roles ?? [];
  const esAdmin = roles.includes("Administrador");
  const esOperador = esAdmin || roles.includes("Operador");

  const llamar = useMemo(() => (opciones) => llamarApi({ instance, account: cuenta, ...opciones }), [instance, cuenta]);

  return (
    <div className="app">
      <header>
        <h1>MesaTech Cloud</h1>
        <p>Plataforma de gestión de solicitudes de soporte tecnológico</p>
        <AuthenticatedTemplate>
          <Boton onClick={cerrarSesion}>Cerrar sesión</Boton>
        </AuthenticatedTemplate>
      </header>

      <UnauthenticatedTemplate>
        <Panel titulo="No has iniciado sesión" nota="Para usar la aplicación debes autenticarte con Microsoft Entra ID.">
          <Boton onClick={iniciarSesion}>Iniciar sesión con Microsoft</Boton>
        </Panel>
      </UnauthenticatedTemplate>

      <AuthenticatedTemplate>
        {error && <p className="error">Error: {error}</p>}

        <Panel titulo="Sesión autenticada">
          <p>
            <strong>Nombre:</strong> {cuenta?.name} <br />
            <strong>Usuario:</strong> {cuenta?.username} <br />
            <strong>Roles:</strong> {roles.length ? roles.join(", ") : "sin rol asignado (asígnalo en Enterprise applications)"}
          </p>
          <Boton onClick={() => setVerClaims(!verClaims)}>{verClaims ? "Ocultar claims" : "Ver claims del Access Token"}</Boton>
          {verClaims && claims && (
            <pre>
              {JSON.stringify(
                {
                  aud: claims.aud,
                  iss: claims.iss,
                  scp: claims.scp,
                  roles: claims.roles,
                  preferred_username: claims.preferred_username,
                  exp: claims.exp && new Date(claims.exp * 1000).toLocaleString(),
                },
                null,
                2
              )}
            </pre>
          )}
        </Panel>

        <Catalogo llamar={llamar} esAdmin={esAdmin} />
        <Solicitudes llamar={llamar} esOperador={esOperador} />
        <Pruebas llamar={llamar} roles={roles} esOperador={esOperador} />
      </AuthenticatedTemplate>
    </div>
  );
}
