import { useState } from "react";

export function Panel({ titulo, nota, children }) {
  return (
    <section className="panel">
      <h2>{titulo}</h2>
      {nota && <p className="nota">{nota}</p>}
      {children}
    </section>
  );
}

/** Ejecuta una llamada al API y guarda su resultado para mostrarlo. */
export function useLlamada() {
  const [res, setRes] = useState(null);
  const [cargando, setCargando] = useState(false);
  const ejecutar = async (fn) => {
    setCargando(true);
    try {
      const r = await fn();
      setRes(r);
      return r;
    } finally {
      setCargando(false);
    }
  };
  return { res, cargando, ejecutar };
}

export function Resultado({ r }) {
  if (!r) return null;
  return (
    <div className="resultado">
      <div>
        <span className={"badge " + (r.ok ? "ok" : "err")}>{r.status || "ERROR"}</span>
        {r.ms !== undefined && <small> {r.ms} ms</small>}
        {r.eventId && <small> · X-Event-Id: {r.eventId}</small>}
      </div>
      <pre>{typeof r.data === "string" ? r.data : JSON.stringify(r.data, null, 2)}</pre>
    </div>
  );
}

export function Boton({ children, onClick, cargando, deshabilitado, titulo }) {
  return (
    <button onClick={onClick} disabled={cargando || deshabilitado} title={titulo}>
      {cargando ? "..." : children}
    </button>
  );
}
