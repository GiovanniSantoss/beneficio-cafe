import { useEffect, useState } from "react";
import { sileo } from "sileo";
import TablaProductores from "../components/TablaProductores";
import BuscadorProductores from "../components/BuscadorProductores";
import { apiFetch } from "../api/client";
import { normalizar } from "../utils/texto";

function Productores() {
  const [productores, setProductores] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  // Productor elegido desde las sugerencias: filtra exacto por id
  const [productorFiltro, setProductorFiltro] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editarId, setEditarId] = useState(null);
  const [errores, setErrores] = useState({});
  const [filtroEstado, setFiltroEstado] = useState("ACTIVOS");

  const estadoInicial = {
    rfc: "",
    nombre: "",
    apellido: "",
    telefono: "",
    tipoSocio: "PRODUCTOR",
    activo: true,
    fechaIngreso: new Date().toISOString().split("T")[0],
    genero: "",
    comunidad: "",
    localidad: "",
    estado: "",
  };

  const [formProductor, setFormProductor] = useState(estadoInicial);

  const q = normalizar(busqueda).trim();

  const productoresFiltrados =
    productores
      ?.filter((p) => {
        if (filtroEstado === "ACTIVOS") return p.activo;
        if (filtroEstado === "INACTIVOS") return !p.activo;
        return true; // TODOS
      })

      ?.filter((p) => {
        // Si se eligió una sugerencia, filtrar exactamente por ese productor
        if (productorFiltro) {
          return p.idProductor === productorFiltro.idProductor;
        }

        return (
          !q ||
          (p.idProductor + "").includes(q) ||
          normalizar(`${p.nombre ?? ""} ${p.apellido ?? ""}`).includes(q) ||
          normalizar(p.rfc).includes(q) ||
          normalizar(p.telefono).includes(q)
        );
      }) || [];

  const cargarProductores = async () => {
    try {
      const res = await apiFetch("http://localhost:8080/productores");

      const data = await res.json();

      setProductores(data.sort((a, b) => a.idProductor - b.idProductor));
    } catch (err) {
      console.error(err);
    }
  };

  // Cargar productores
  useEffect(() => {
    const cargar = async () => {
      await cargarProductores();
      setLoading(false);
    };

    cargar();
  }, []);

  // Validación
  const validar = () => {
    const e = {};

    if (!formProductor.rfc) e.rfc = "RFC es obligatorio";
    if (!formProductor.nombre) e.nombre = "Nombre es obligatorio";
    if (!formProductor.apellido) e.apellido = "Apellido es obligatorio";

    setErrores(e);

    return Object.keys(e).length === 0;
  };

  const limpiarDatos = (obj) => {
    return {
      rfc: obj.rfc,
      nombre: obj.nombre,
      apellido: obj.apellido,
      telefono: obj.telefono,
      genero: obj.genero,
      comunidad: obj.comunidad,
      localidad: obj.localidad,
      estado: obj.estado,
      tipoSocio: obj.tipoSocio,
      activo: obj.activo,
      fechaIngreso: obj.fechaIngreso,
    };
  };

  // Guardar productor
  const guardarProductor = async () => {
    const data = limpiarDatos(formProductor);

    const url = editarId
      ? `http://localhost:8080/productores/${editarId}`
      : "http://localhost:8080/productores";

    const method = editarId ? "PUT" : "POST";

    const res = await apiFetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      let detalle = "";
      try {
        const body = await res.json();
        detalle = body.message || body.error || "";
      } catch {
        /* respuesta sin JSON */
      }
      throw new Error(`El servidor respondió ${res.status}. ${detalle}`);
    }

    // recargar desde backend
    await cargarProductores();

    setShowForm(false);
    setEditarId(null);
    setFormProductor(estadoInicial);
    setErrores({});
  };

  const handleGuardar = () => {
    if (!validar()) return;

    sileo.promise(guardarProductor(), {
      loading: { title: "Guardando productor…" },
      success: { title: "Productor guardado correctamente" },
      position: "top-center",
      error: (err) => ({
        title: "No se pudo guardar",
        description: err?.message || "Intenta de nuevo.",
        position: "top-center",
      }),
    });
  };

  // Eliminar / Reactivar (el DELETE del backend alterna el estado `activo`)
  const handleEliminar = (id) => {
    const target = productores.find((p) => p.idProductor === id);
    const reactivando = target ? !target.activo : false;

    const ejecutar = async () => {
      const res = await apiFetch(`http://localhost:8080/productores/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error(`El servidor respondió ${res.status}.`);

      await cargarProductores();
    };

    const idToast = sileo.show({
      title: reactivando ? "Reactivando productor…" : "Eliminando productor…",
      duration: null,
      position: "top-center",
    });

    ejecutar()
      .then(() => {
        sileo.dismiss(idToast);
        (reactivando ? sileo.success : sileo.error)({
          title: reactivando ? "Productor reactivado" : "Productor desactivado",
          position: "top-center",
        });
      })
      .catch((err) => {
        sileo.dismiss(idToast);
        sileo.error({
          title: reactivando ? "No se pudo reactivar" : "No se pudo desactivar",
          description: err?.message || "Intenta de nuevo.",
          position: "top-center",
        });
      });
  };

  // Editar
  const handleEditar = (productor) => {
    setEditarId(productor.idProductor);
    setFormProductor(productor);
    setShowForm(true);
  };

  return (
    <div>
      <div className="header-productores">
        <h2>Lista de Productores</h2>

        <div className="header-actions">
          <BuscadorProductores
            productores={productores}
            value={busqueda}
            onChange={(texto) => {
              setBusqueda(texto);
              setProductorFiltro(null);
            }}
            onSelect={(p) => {
              setBusqueda(`${p.nombre ?? ""} ${p.apellido ?? ""}`.trim());
              setProductorFiltro(p);
            }}
            placeholder="Buscar productor..."
          />

          <div className={`filtro-estado estado-${filtroEstado}`}>
            <label>
              <input
                type="radio"
                value="ACTIVOS"
                checked={filtroEstado === "ACTIVOS"}
                onChange={(e) => setFiltroEstado(e.target.value)}
              />
              <span>Activos</span>
            </label>

            <label>
              <input
                type="radio"
                value="INACTIVOS"
                checked={filtroEstado === "INACTIVOS"}
                onChange={(e) => setFiltroEstado(e.target.value)}
              />
              <span>Inactivos</span>
            </label>

            <label>
              <input
                type="radio"
                value="TODOS"
                checked={filtroEstado === "TODOS"}
                onChange={(e) => setFiltroEstado(e.target.value)}
              />
              <span>Todos</span>
            </label>
          </div>
          <button
            className="btn-primary"
            onClick={() => {
              setShowForm(true);
              setEditarId(null);
              setFormProductor(estadoInicial);
            }}
          >
            Nuevo Productor
          </button>
        </div>
      </div>

      {loading ? (
        <p>Cargando productores...</p>
      ) : (
        <TablaProductores
          productores={productoresFiltrados}
          onEditar={handleEditar}
          onEliminar={handleEliminar}
        />
      )}

      {showForm && (
        <div className="modal-overlay">
          <div className="modal">
            

            <h2>{editarId ? "Editar Productor" : "Registrar Productor"}</h2>

            <form
              className="form-productor"
              onSubmit={(e) => {
                e.preventDefault();
                handleGuardar();
              }}
            >
              {[
                "nombre",
                "apellido",
                "rfc",
                "telefono",
                "comunidad",
                "localidad",
                "entidad federativa",
              ].map((campo) => (
                <div key={campo}>
                  <input
                    type="text"
                    placeholder={campo}
                    value={formProductor[campo] || ""}
                    onChange={(e) =>
                      setFormProductor({
                        ...formProductor,
                        [campo]: e.target.value,
                      })
                    }
                  />

                  {errores[campo] && (
                    <div className="error-text">{errores[campo]}</div>
                  )}
                </div>
              ))}

              <div>
                <select
                  value={formProductor.genero || ""}
                  onChange={(e) =>
                    setFormProductor({
                      ...formProductor,
                      genero: e.target.value,
                    })
                  }
                >
                  <option value="">Seleccione género</option>
                  <option value="MASCULINO">Masculino</option>
                  <option value="FEMENINO">Femenino</option>
                </select>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="btn-clear"
                  onClick={() => {
                    setFormProductor(estadoInicial);
                    setEditarId(null);
                    setErrores({});
                  }}
                >
                  Limpiar
                </button>

                <button className="btn-primary" type="submit">
                  {editarId ? "Actualizar" : "Guardar"}
                </button>

                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => setShowForm(false)}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Productores;
