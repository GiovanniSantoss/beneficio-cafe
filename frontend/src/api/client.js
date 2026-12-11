export const API_BASE = "http://localhost:8080";
export const TOKEN_KEY = "beneficio.token";

export class ApiError extends Error {
  constructor(status, codigo, mensaje, payload = null) {
    super(mensaje);
    this.name = "ApiError";
    this.status = status;
    this.codigo = codigo;
    this.payload = payload;
  }
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

function resolverUrl(input) {
  if (typeof input === "string" && /^https?:\/\//i.test(input)) {
    return input;
  }

  return `${API_BASE}${input}`;
}

/**
 * Reemplazo directo de fetch para la API: agrega el token, evita enviar el
 * token a servicios externos y avisa al contexto cuando la sesión expira.
 * Devuelve la Response para no romper el código existente.
 */
export async function apiFetch(input, init = {}) {
  const url = resolverUrl(input);
  const headers = new Headers(init.headers || {});
  const token = getToken();
  const esApi = url.startsWith(API_BASE);

  if (token && esApi && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (
    init.body &&
    typeof init.body === "string" &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, { ...init, headers });

  if (response.status === 401 && esApi) {
    setToken(null);
    window.dispatchEvent(
      new CustomEvent("beneficio:sesion-cerrada", {
        detail: { status: 401 },
      }),
    );
  }

  return response;
}

/**
 * Igual que apiFetch, pero devuelve el JSON y lanza ApiError si la respuesta
 * no es correcta. Útil para las pantallas nuevas.
 */
export async function apiJson(input, init = {}) {
  const response = await apiFetch(input, init);
  const texto = await response.text();

  let datos = null;

  if (texto) {
    try {
      datos = JSON.parse(texto);
    } catch {
      datos = texto;
    }
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      datos?.codigo,
      datos?.mensaje || datos?.error || `El servidor respondió ${response.status}.`,
      datos,
    );
  }

  return datos;
}

/**
 * Login sin el cliente autenticado: el 409 de "sesión activa" se devuelve
 * como un resultado normal para que el usuario decida si cierra la anterior.
 */
export async function apiLogin({
  username,
  password,
  reemplazarSesion = false,
}) {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username,
      password,
      reemplazarSesion: Boolean(reemplazarSesion),
    }),
  });

  let datos = null;

  try {
    datos = await response.json();
  } catch {
    datos = null;
  }

  if (response.status === 409 && datos?.codigo === "SESION_ACTIVA") {
    return { conflicto: true, sesion: datos.sesion };
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      datos?.codigo,
      datos?.mensaje || "No se pudo iniciar sesión.",
      datos,
    );
  }

  return { token: datos.token, usuario: datos.usuario };
}
