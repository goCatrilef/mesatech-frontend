import { useEffect, useState } from "react";
import { Boton, Panel, Resultado, useLlamada } from "./ui.jsx";

/* ---------- Catalogo: leer lo puede hacer cualquier usuario autenticado; mantenerlo, solo el Administrador ---------- */
export function Catalogo({ llamar, esAdmin }) {
  const v1 = useLlamada();
  const v2 = useLlamada();
  const pri = useLlamada();
  const cat = useLlamada();
  const ren = useLlamada();
  const [renombre, setRenombre] = useState({ id: "", nombre: "", tiempoRespuestaHoras: 4 });
  const [prioridad, setPrioridad] = useState({ nombre: "", tiempoRespuestaHoras: 4 });
  const [categoria, setCategoria] = useState({ nombre: "", descripcion: "", prioridadId: "" });

  return (
    <Panel
      titulo="Catálogo (categorías y prioridades)"
      nota="Leer: todos los roles. Crear o modificar: solo Administrador (el BFF responde 403 a los demás)."
    >
      <div className="fila">
        <Boton cargando={v1.cargando} onClick={() => v1.ejecutar(() => llamar({ ruta: "/v1/catalogo" }))}>
          Listar catálogo v1
        </Boton>
        <Boton cargando={v2.cargando} onClick={() => v2.ejecutar(() => llamar({ ruta: "/v2/catalogo" }))}>
          Listar catálogo v2 (incluye prioridad)
        </Boton>
      </div>
      <Resultado r={v1.res} />
      <Resultado r={v2.res} />

      {esAdmin ? (
        <>
          <h3>Crear prioridad</h3>
          <div className="fila">
            <input
              placeholder="Nombre (ej: ALTA)"
              value={prioridad.nombre}
              onChange={(e) => setPrioridad({ ...prioridad, nombre: e.target.value })}
            />
            <input
              type="number"
              min="1"
              value={prioridad.tiempoRespuestaHoras}
              onChange={(e) => setPrioridad({ ...prioridad, tiempoRespuestaHoras: Number(e.target.value) })}
            />
            <Boton
              cargando={pri.cargando}
              onClick={() => pri.ejecutar(() => llamar({ metodo: "POST", ruta: "/v1/catalogo/prioridades", cuerpo: prioridad }))}
            >
              Crear prioridad
            </Boton>
          </div>
          <Resultado r={pri.res} />

          <h3>Renombrar prioridad (publica el evento en Kafka)</h3>
          <div className="fila">
            <input
              type="number"
              placeholder="id de la prioridad"
              value={renombre.id}
              onChange={(e) => setRenombre({ ...renombre, id: e.target.value })}
            />
            <input
              placeholder="Nuevo nombre"
              value={renombre.nombre}
              onChange={(e) => setRenombre({ ...renombre, nombre: e.target.value })}
            />
            <input
              type="number"
              min="1"
              value={renombre.tiempoRespuestaHoras}
              onChange={(e) => setRenombre({ ...renombre, tiempoRespuestaHoras: Number(e.target.value) })}
            />
            <Boton
              cargando={ren.cargando}
              onClick={() =>
                ren.ejecutar(() =>
                  llamar({
                    metodo: "PUT",
                    ruta: `/v1/catalogo/prioridades/${renombre.id}`,
                    cuerpo: { nombre: renombre.nombre, tiempoRespuestaHoras: renombre.tiempoRespuestaHoras },
                  })
                )
              }
            >
              Renombrar prioridad
            </Boton>
          </div>
          <Resultado r={ren.res} />

          <h3>Crear categoría (publica el evento en RabbitMQ)</h3>
          <div className="fila">
            <input
              placeholder="Nombre"
              value={categoria.nombre}
              onChange={(e) => setCategoria({ ...categoria, nombre: e.target.value })}
            />
            <input
              placeholder="Descripción"
              value={categoria.descripcion}
              onChange={(e) => setCategoria({ ...categoria, descripcion: e.target.value })}
            />
            <input
              type="number"
              placeholder="prioridadId"
              value={categoria.prioridadId}
              onChange={(e) => setCategoria({ ...categoria, prioridadId: Number(e.target.value) })}
            />
            <Boton
              cargando={cat.cargando}
              onClick={() => cat.ejecutar(() => llamar({ metodo: "POST", ruta: "/v1/catalogo/categorias", cuerpo: categoria }))}
            >
              Crear categoría
            </Boton>
          </div>
          <Resultado r={cat.res} />
        </>
      ) : (
        <p className="nota">Tu rol no puede mantener el catálogo: los formularios de creación solo se muestran al Administrador.</p>
      )}
    </Panel>
  );
}

/* ---------- Solicitudes: crear y ver las propias (todos); ver todas y cambiar estado (Operador / Administrador) ---------- */
const ESTADOS = ["ASIGNADA", "EN_PROCESO", "RESUELTA", "CERRADA", "CANCELADA"];

export function Solicitudes({ llamar, esOperador }) {
  const crear = useLlamada();
  const mias1 = useLlamada();
  const mias2 = useLlamada();
  const todas = useLlamada();
  const estadoCall = useLlamada();
  const [categorias, setCategorias] = useState([]);
  const [form, setForm] = useState({ titulo: "", descripcion: "", categoriaId: "", prioridad: "MEDIA" });
  const [cambio, setCambio] = useState({ id: "", estado: "ASIGNADA", atencion: "" });

  // Las categorias disponibles para crear una solicitud son la copia local que Solicitudes recibio por RabbitMQ.
  const cargarCategorias = async () => {
    const r = await llamar({ ruta: "/v1/solicitudes/categorias" });
    if (r.ok && Array.isArray(r.data)) {
      setCategorias(r.data);
      if (r.data.length > 0) setForm((f) => (f.categoriaId ? f : { ...f, categoriaId: r.data[0].categoriaId }));
    }
  };
  useEffect(() => {
    cargarCategorias();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Panel
      titulo="Solicitudes de soporte"
      nota="Crear y ver las propias: todos. Ver todas y cambiar estado: Operador y Administrador. Flujo: CREADA → ASIGNADA → EN_PROCESO → RESUELTA → CERRADA."
    >
      <h3>Crear solicitud</h3>
      <div className="fila">
        <input placeholder="Título" value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} />
        <input
          placeholder="Descripción"
          value={form.descripcion}
          onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
        />
        <select value={form.categoriaId} onChange={(e) => setForm({ ...form, categoriaId: Number(e.target.value) })}>
          <option value="">Categoría...</option>
          {categorias.map((c) => (
            <option key={c.categoriaId} value={c.categoriaId}>
              {c.categoriaId} · {c.nombre}
            </option>
          ))}
        </select>
        <select value={form.prioridad} onChange={(e) => setForm({ ...form, prioridad: e.target.value })}>
          {["BAJA", "MEDIA", "ALTA", "CRITICA"].map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <Boton cargando={crear.cargando} onClick={() => crear.ejecutar(() => llamar({ metodo: "POST", ruta: "/v1/solicitudes", cuerpo: form }))}>
          Crear solicitud
        </Boton>
      </div>
      <small className="nota">
        {categorias.length} categorías disponibles en Solicitudes. <a href="#!" onClick={(e) => { e.preventDefault(); cargarCategorias(); }}>Recargar</a>
      </small>
      <Resultado r={crear.res} />

      <h3>Mis solicitudes</h3>
      <div className="fila">
        <Boton cargando={mias1.cargando} onClick={() => mias1.ejecutar(() => llamar({ ruta: "/v1/solicitudes/mias" }))}>
          Mis solicitudes v1
        </Boton>
        <Boton cargando={mias2.cargando} onClick={() => mias2.ejecutar(() => llamar({ ruta: "/v2/solicitudes/mias" }))}>
          Mis solicitudes v2 (agrega categoriaNombre, atención y fecha)
        </Boton>
      </div>
      <Resultado r={mias1.res} />
      <Resultado r={mias2.res} />

      <h3>Gestión (Operador / Administrador)</h3>
      {!esOperador && <p className="nota">Tu rol no puede ver todas las solicitudes ni cambiar estados; el BFF responde 403 si lo intentas.</p>}
      <div className="fila">
        <Boton
          cargando={todas.cargando}
          deshabilitado={!esOperador}
          onClick={() => todas.ejecutar(() => llamar({ ruta: "/v1/solicitudes" }))}
        >
          Ver todas las solicitudes
        </Boton>
      </div>
      <Resultado r={todas.res} />
      <div className="fila">
        <input
          type="number"
          placeholder="Id de la solicitud"
          value={cambio.id}
          onChange={(e) => setCambio({ ...cambio, id: e.target.value })}
        />
        <select value={cambio.estado} onChange={(e) => setCambio({ ...cambio, estado: e.target.value })}>
          {ESTADOS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <input
          placeholder="Atención realizada"
          value={cambio.atencion}
          onChange={(e) => setCambio({ ...cambio, atencion: e.target.value })}
        />
        <Boton
          cargando={estadoCall.cargando}
          deshabilitado={!esOperador || !cambio.id}
          onClick={() =>
            estadoCall.ejecutar(() =>
              llamar({
                metodo: "PATCH",
                ruta: `/v1/solicitudes/${cambio.id}/estado`,
                cuerpo: { estado: cambio.estado, atencion: cambio.atencion || undefined },
              })
            )
          }
        >
          Cambiar estado
        </Boton>
      </div>
      <Resultado r={estadoCall.res} />
    </Panel>
  );
}
