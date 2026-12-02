import { API_CONFIG, API_ENDPOINTS } from '../../config/api';

/**
 * Cliente HTTP centralizado con ciclo de vida del token de acceso.
 *
 * - Adjunta `Authorization: Bearer` automáticamente.
 * - Ante un 401, refresca la sesión una sola vez (single-flight: requests
 *   concurrentes comparten la misma promesa de refresh) y reintenta.
 * - Programa un refresh proactivo antes de que expire el access token
 *   (el backend emite tokens de ~30 min) y re-valida al volver el foco
 *   a la pestaña, para que una sesión activa nunca se quede sin token.
 * - Si el refresh falla (refresh token revocado/expirado), limpia la
 *   sesión y emite `auth:session-expired` para que el AuthContext
 *   desautentique y ProtectedRoute redirija a /login.
 */

const SESSION_EXPIRED_EVENT = 'auth:session-expired';
const REFRESH_AHEAD_MS = 60_000; // refrescar 1 min antes del exp
const EXPIRING_SOON_MS = 30_000; // umbral para ensureFreshToken

let refreshPromise: Promise<string> | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
let visibilityListenerAttached = false;

export function getAccessToken(): string | null {
  return localStorage.getItem('auth_token');
}

export function getRefreshToken(): string | null {
  return localStorage.getItem('auth_refresh_token');
}

function decodeJwtExp(token: string): number | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof decoded.exp === 'number' ? decoded.exp : null;
  } catch {
    return null;
  }
}

function clearSession(): void {
  localStorage.removeItem('auth_token');
  localStorage.removeItem('auth_refresh_token');
  localStorage.removeItem('auth_user');
}

function notifySessionExpired(): void {
  clearSession();
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}

/** Endpoints de auth que pueden devolver 401 de forma legítima (no reintentar). */
function isAuthEndpoint(url: string): boolean {
  return /\/auth\/(login|register|refresh|logout)/.test(url);
}

/**
 * Refresca el access token contra /auth/refresh.
 * Single-flight: llamadas concurrentes comparten la misma promesa.
 * El backend rota el refresh token: se persisten ambos.
 */
export function refreshSession(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        notifySessionExpired();
        throw new Error('No hay refresh token disponible');
      }

      const response = await fetch(`${API_CONFIG.BASE_URL}${API_ENDPOINTS.AUTH_REFRESH}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (!response.ok) {
        notifySessionExpired();
        throw new Error('Sesión expirada');
      }

      const data = await response.json();
      localStorage.setItem('auth_token', data.access_token);
      if (data.refresh_token) {
        localStorage.setItem('auth_refresh_token', data.refresh_token);
      }
      scheduleSessionRefresh();
      return data.access_token as string;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

/** True si hay access token y su `exp` sigue en el futuro. */
export function isAccessTokenValid(): boolean {
  const token = getAccessToken();
  if (!token) return false;
  const exp = decodeJwtExp(token);
  return exp !== null && exp * 1000 > Date.now();
}

/** Limpia la sesión almacenada y notifica `auth:session-expired` (F-08). */
export function expireStoredSession(): void {
  notifySessionExpired();
}

/** Refresca solo si el token actual está expirado o a punto de expirar. */
export async function ensureFreshToken(): Promise<void> {
  const token = getAccessToken();
  if (!token) return;
  const exp = decodeJwtExp(token);
  if (exp === null) return; // token sin exp legible: dejar que el 401 lo maneje
  if (exp * 1000 - Date.now() > EXPIRING_SOON_MS) return;
  await refreshSession();
}

function onVisibilityChange(): void {
  if (document.visibilityState === 'visible') {
    ensureFreshToken().catch(() => {
      // refreshSession ya notificó la expiración si falló
    });
  }
}

/**
 * Programa el próximo refresh proactivo según el `exp` del JWT actual.
 * Llamar tras login y tras cada refresh (refreshSession lo hace solo).
 */
export function scheduleSessionRefresh(): void {
  if (refreshTimer !== null) {
    clearTimeout(refreshTimer);
    refreshTimer = null;
  }

  const token = getAccessToken();
  if (!token) return;
  const exp = decodeJwtExp(token);
  if (exp === null) return;

  const delay = Math.max(exp * 1000 - Date.now() - REFRESH_AHEAD_MS, 5_000);
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    refreshSession().catch(() => {
      // El fallo ya limpió la sesión y notificó auth:session-expired
    });
  }, delay);

  if (!visibilityListenerAttached) {
    visibilityListenerAttached = true;
    document.addEventListener('visibilitychange', onVisibilityChange);
  }
}

export function stopSessionRefresh(): void {
  if (refreshTimer !== null) {
    clearTimeout(refreshTimer);
    refreshTimer = null;
  }
  // F-14: el listener de visibilidad también se desmonta — tras logout un
  // visibilitychange ya no debe disparar ensureFreshToken.
  if (visibilityListenerAttached) {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    visibilityListenerAttached = false;
  }
}

/**
 * Lanza Error con el `detail` real del backend (F-15).
 *
 * FastAPI devuelve ``{"detail": "..."}`` (string) o una lista de errores de
 * validación 422 (``[{loc, msg, ...}]``). Antes cada API client lanzaba un
 * mensaje genérico y el usuario no veía por qué el backend rechazó (p.ej.
 * "population_size debe ser ≤ 500"). ``fallback`` precede al detail para
 * dar contexto de qué operación falló.
 */
export async function throwForStatus(response: Response, fallback: string): Promise<never> {
  let detail = '';
  try {
    const body = await response.clone().json();
    const d = body?.detail;
    if (typeof d === 'string') {
      detail = d;
    } else if (Array.isArray(d)) {
      detail = d
        .map((e) => (e && typeof e === 'object' && 'msg' in e ? String((e as { msg: unknown }).msg) : String(e)))
        .join('; ');
    } else if (d != null) {
      detail = String(d);
    }
  } catch {
    detail = '';
  }
  if (!detail) {
    detail = await response.clone().text().catch(() => '');
  }
  const suffix = detail ? `: ${detail.slice(0, 500)}` : ` (${response.status})`;
  throw new Error(`${fallback}${suffix}`);
}

/**
 * fetch con Bearer token y reintento único tras refresh en caso de 401.
 * Devuelve el Response crudo; el caller decide cómo manejar !response.ok.
 */
export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const token = getAccessToken();
  const headers = new Headers(init.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const doFetch = () =>
    fetch(input, { ...init, headers });

  let response = await doFetch();

  if (response.status === 401 && !isAuthEndpoint(input)) {
    try {
      const newToken = await refreshSession();
      headers.set('Authorization', `Bearer ${newToken}`);
      response = await doFetch();
    } catch {
      // Sesión irrecuperable: notifySessionExpired ya corrió dentro de refreshSession
      // o no había refresh token. Devolvemos el 401 original para que el caller falle.
      return response;
    }
  }

  // 401 persistente tras refresh => sesión inválida
  if (response.status === 401 && !isAuthEndpoint(input)) {
    notifySessionExpired();
  }

  return response;
}
