import { API_CONFIG, API_ENDPOINTS } from '../../config/api';
import { apiFetch } from './http';

/**
 * Construye la URL de WebSocket autenticada.
 *
 * Preferencia: ``?ticket=<jwt-60s-un-uso>`` — el backend emite un ticket
 * efímero vía POST /auth/ws-ticket (B-03), así el access token no queda
 * expuesto en access logs ni historial. Fallback a ``?token=<JWT>`` si el
 * endpoint de ticket no está disponible (backend antiguo) o falla.
 */
export async function authenticatedWsUrl(baseUrl: string): Promise<string> {
  const separator = baseUrl.includes('?') ? '&' : '?';
  try {
    const response = await apiFetch(
      `${API_CONFIG.BASE_URL}${API_ENDPOINTS.AUTH_WS_TICKET}`,
      { method: 'POST' },
    );
    if (response.ok) {
      const data = await response.json();
      if (data?.ticket) {
        return `${baseUrl}${separator}ticket=${encodeURIComponent(data.ticket)}`;
      }
    }
  } catch {
    // Fallback al token en query (compat con backends sin /auth/ws-ticket).
  }
  const token = localStorage.getItem('auth_token');
  if (!token) return baseUrl;
  return `${baseUrl}${separator}token=${encodeURIComponent(token)}`;
}
