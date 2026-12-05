import React from "react";
import { createRoot } from "react-dom/client";
import { EventType, PublicClientApplication } from "@azure/msal-browser";
import { MsalProvider } from "@azure/msal-react";
import { msalConfig } from "./authConfig.js";
import App from "./App.jsx";
import "./styles.css";

async function iniciar() {
  const msalInstance = new PublicClientApplication(msalConfig);
  // MSAL v3+ exige initialize() antes de usar cualquier otra funcion.
  await msalInstance.initialize();

  // Si ya hay una sesion en el navegador, queda como cuenta activa.
  const cuentas = msalInstance.getAllAccounts();
  if (cuentas.length > 0) {
    msalInstance.setActiveAccount(cuentas[0]);
  }
  // Al terminar un login, la cuenta nueva pasa a ser la activa.
  msalInstance.addEventCallback((evento) => {
    if (evento.eventType === EventType.LOGIN_SUCCESS && evento.payload?.account) {
      msalInstance.setActiveAccount(evento.payload.account);
    }
  });

  createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <MsalProvider instance={msalInstance}>
        <App />
      </MsalProvider>
    </React.StrictMode>
  );
}

iniciar();
