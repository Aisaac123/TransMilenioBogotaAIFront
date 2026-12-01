/**
 * Agrega el JWT de sesión al query string de una URL de WebSocket.
 *
 * El backend exige `?token=<JWT>` en `/ws/logs/{execution_id}` para
 * autorizar la suscripción (los WS no pueden enviar headers).
 */
export function authenticatedWsUrl(baseUrl: string): string {
  const token = localStorage.getItem('auth_token');
  if (!token) return baseUrl;
  const separator = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${separator}token=${encodeURIComponent(token)}`;
}
