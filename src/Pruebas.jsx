import { useState } from "react";
import { Boton, Panel } from "./ui.jsx";

const TOKEN_FALSO = "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3VhcmlvLWZhbHNvIn0.firma-invalida";

/**
 * Panel con las "Pruebas minimas obligatorias" del enunciado (seccion 11).
 * Cada prueba muestra el codigo esperado y el obtenido, para tomar la captura de evidencia.
 */
export default function Pruebas({ llamar, roles, esOperador }) {
  const [resultados, setResultados] = useState({});
  const [cargando, setCargando] = useState(null);
  const [tokenVencido, setTokenVencido] = useState("");

  const pruebas = [
    {
      id: "sin-token",
      titulo: "Solicitud a API Gateway sin token",
      esperado: [401],
      detalle: "API Gateway debe rechazarla antes de llegar al BFF.",
      correr: () => llamar({ ruta: "/v1/catalogo", sinToken: true }),
    },
    {
      id: "jwt-invalido",
      titulo: "JWT inválido (firma falsa)",
      esperado: [401],
      detalle: "El JWT Authorizer valida firma, issuer y audience.",
      correr: () => llamar({ ruta: "/v1/catalogo", tokenManual: TOKEN_FALSO }),
    },
    {
      id: "jwt-expirado",
      titulo: "JWT expirado (pega abajo un token vencido)",
      esperado: [401],
      detalle: "Guarda un Access Token, espera a que venza (≈1 h) y pégalo en el recuadro.",
      correr: async () =>
        tokenVencido.trim()
          ? llamar({ ruta: "/v1/catalogo", tokenManual: tokenVencido.trim() })
          : { status: 0, ok: false, data: "Pega primero un token vencido en el recuadro." },
    },
    {
      id: "jwt-valido",
      titulo: "JWT válido y permisos suficientes (demuestra también CORS desde el navegador)",
      esperado: [200],
      detalle: "Lectura del catálogo con el Access Token real.",
      correr: () => llamar({ ruta: "/v1/catalogo" }),
    },
    {
      id: "rol",
      titulo: "Acción no permitida por rol",
      esperado: esOperador ? [404] : [403],
      detalle: esOperador
        ? "Con rol Operador/Administrador el BFF autoriza y la solicitud 999999 no existe (404). Repite con un usuario Cliente para ver el 403."
        : "Un Cliente intenta cambiar el estado de una solicitud: el BFF responde 403 por autorización.",
      correr: () => llamar({ metodo: "PATCH", ruta: "/v1/solicitudes/999999/estado", cuerpo: { estado: "CANCELADA" } }),
    },
    {
      id: "estado",
      titulo: "Regla de estado inválida (resolver sin estar EN_PROCESO)",
      esperado: [409],
      detalle: "Requiere Operador o Administrador y al menos una categoría en Solicitudes.",
      correr: async () => {
        const cats = await llamar({ ruta: "/v1/solicitudes/categorias" });
        if (!cats.ok || !Array.isArray(cats.data) || cats.data.length === 0) {
          return { status: 0, ok: false, data: "No hay categorías en Solicitudes: crea una en Catálogo (Administrador) y espera unos segundos." };
        }
        const nueva = await llamar({
          metodo: "POST",
          ruta: "/v1/solicitudes",
          cuerpo: { titulo: "Prueba regla de estado", descripcion: "Se intenta resolver sin pasar por EN_PROCESO", categoriaId: cats.data[0].categoriaId, prioridad: "BAJA" },
        });
        if (!nueva.ok) return nueva;
        return llamar({ metodo: "PATCH", ruta: `/v1/solicitudes/${nueva.data.id}/estado`, cuerpo: { estado: "RESUELTA" } });
      },
    },
    {
      id: "versiones",
      titulo: "v1 y v2 conviven",
      esperado: [200],
      detalle: "Ambas versiones del catálogo responden según su contrato.",
      correr: async () => {
        const a = await llamar({ ruta: "/v1/catalogo" });
        const b = await llamar({ ruta: "/v2/catalogo" });
        const ok = a.status === 200 && b.status === 200;
        return { status: ok ? 200 : a.status || b.status, ok, data: { v1: a.status, v2: b.status } };
      },
    },
    {
      id: "persistencia",
      titulo: "Persistencia",
      esperado: [200],
      detalle: "Los datos siguen después de nuevas consultas. Recarga la página y repite para comprobarlo.",
      correr: async () => {
        const r = await llamar({ ruta: "/v1/solicitudes/mias" });
        return r.ok ? { ...r, data: { solicitudesGuardadas: Array.isArray(r.data) ? r.data.length : r.data } } : r;
      },
    },
  ];

  const ejecutar = async (p) => {
    setCargando(p.id);
    try {
      const r = await p.correr();
      setResultados((prev) => ({ ...prev, [p.id]: r }));
    } finally {
      setCargando(null);
    }
  };

  const correrTodas = async () => {
    for (const p of pruebas) {
      if (p.id === "jwt-expirado" && !tokenVencido.trim()) continue;
      // eslint-disable-next-line no-await-in-loop
      await ejecutar(p);
    }
  };

  return (
    <Panel
      titulo="Pruebas mínimas obligatorias (sección 11 del enunciado)"
      nota={`Sesión actual con rol: ${roles.length ? roles.join(", ") : "sin rol asignado"}. Cada fila compara el código esperado con el obtenido.`}
    >
      <div className="fila">
        <Boton onClick={correrTodas} cargando={cargando !== null}>Ejecutar todas</Boton>
      </div>
      <textarea
        rows={2}
        placeholder="Pega aquí un Access Token vencido (solo para la prueba de JWT expirado)"
        value={tokenVencido}
        onChange={(e) => setTokenVencido(e.target.value)}
      />
      <table className="tabla">
        <thead>
          <tr>
            <th>Prueba</th>
            <th>Esperado</th>
            <th>Obtenido</th>
            <th>Resultado</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {pruebas.map((p) => {
            const r = resultados[p.id];
            const paso = r ? p.esperado.includes(r.status) : null;
            return (
              <tr key={p.id}>
                <td>
                  <strong>{p.titulo}</strong>
                  <br />
                  <small>{p.detalle}</small>
                </td>
                <td>{p.esperado.join(" / ")}</td>
                <td>
                  {r ? r.status || "ERROR" : "-"}
                  {r && typeof r.data === "string" && r.status === 0 && <small> {r.data}</small>}
                </td>
                <td>{paso === null ? "" : <span className={"badge " + (paso ? "ok" : "err")}>{paso ? "PASA" : "NO PASA"}</span>}</td>
                <td>
                  <Boton cargando={cargando === p.id} onClick={() => ejecutar(p)}>
                    Probar
                  </Boton>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Panel>
  );
}
