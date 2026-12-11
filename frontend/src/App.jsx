import { useMemo, useState } from "react";

import "./styles/base.css";
import "./styles/layout.css";
import "./styles/sidebar.css";
import "./styles/header.css";
import "./styles/tables.css";
import "./styles/buttons.css";
import "./styles/forms.css";
import "./styles/calidad.css";
import "./styles/ventas.css";
import "./styles/usuarios.css";

import Productores from "./pages/Productores";
import Cafetales from "./pages/Cafetales";
import DashboardLayout from "./layout/DashboardLayout";
import Recepciones from "./pages/Recepciones";
import Procesos from "./pages/Procesos";
import Inventario from "./pages/Inventario";
import Ventas from "./pages/Ventas";
import Reportes from "./pages/Reportes";
import Login from "./pages/Login";
import { useAuth } from "./auth/useAuth";

function normalizarRol(valor) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function App() {
  const { usuario, cargando, logout } = useAuth();
  const [vista, setVista] = useState("productores");

  const rol = normalizarRol(usuario?.rol);
  const esDueno = rol === "dueno" || rol === "propietario";
  const esAdministrador = rol === "administrador" || rol === "admin";
  const esRecepcionista = rol === "recepcionista";

  const vistasPermitidas = useMemo(() => {
    if (esDueno) {
      return [
        "productores",
        "cafetales",
        "recepciones",
        "procesos",
        "inventario",
        "ventas",
        "reportes",
      ];
    }

    if (esAdministrador) {
      return ["productores", "cafetales", "recepciones", "procesos", "ventas"];
    }

    if (esRecepcionista) {
      return ["recepciones"];
    }

    return [];
  }, [esDueno, esAdministrador, esRecepcionista]);

  const vistaActual = vistasPermitidas.includes(vista)
    ? vista
    : esRecepcionista
      ? "recepciones"
      : "productores";

  if (cargando) {
    return <div className="app-cargando">Restaurando sesión…</div>;
  }

  if (!usuario) {
    return <Login />;
  }

  return (
    <DashboardLayout
      vista={vistaActual}
      setVista={setVista}
      usuario={usuario}
      onLogout={logout}
    >
      {vistaActual === "productores" && <Productores />}
      {vistaActual === "cafetales" && <Cafetales />}
      {vistaActual === "recepciones" && <Recepciones usuario={usuario} />}
      {vistaActual === "procesos" && <Procesos />}
      {vistaActual === "inventario" && <Inventario />}
      {vistaActual === "ventas" && <Ventas />}
      {vistaActual === "reportes" && <Reportes usuario={usuario} />}
    </DashboardLayout>
  );
}

export default App;
