import { useCallback, useEffect, useRef, useState } from 'react';
import { authenticatedWsUrl } from '../services/api/authenticatedWsUrl';
import { ensureFreshToken } from '../services/api/http';

interface UseWebSocketOptions {
  /** URL ws(s)://... sin token (se agrega solo via authenticatedWsUrl). */
  url: string | null;
  enabled?: boolean;
  /** Recibe el payload crudo de cada mensaje (string). */
  onMessage: (data: string) => void;
  onOpen?: () => void;
  /** Milisegundos entre reintentos tras una caída. Default 3000. */
  reconnectMs?: number;
}

interface UseWebSocketResult {
  connected: boolean;
  /** Número de reintentos desde la última conexión exitosa. */
  attempt: number;
  /** Cierra la conexión y desactiva la reconexión (idempotente). */
  close: () => void;
  /** Fuerza un reintento inmediato (cierra el socket actual). */
  reconnect: () => void;
}

/**
 * WebSocket autenticado con reconexión automática.
 *
 * - Agrega `?token=<JWT>` fresco en cada intento (ensureFreshToken).
 * - No reconecta tras un cierre limpio (code 1000 = stream terminado) ni
 *   tras 1008 (auth inválida / ejecución ajena): reintentar no los cura.
 * - Los callbacks se leen por ref: cambiarlos no reinicia la conexión.
 */
export function useWebSocket({
  url,
  enabled = true,
  onMessage,
  onOpen,
  reconnectMs = 3000,
}: UseWebSocketOptions): UseWebSocketResult {
  const [connected, setConnected] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closedByUserRef = useRef(false);
  const onMessageRef = useRef(onMessage);
  const onOpenRef = useRef(onOpen);
  const connectRef = useRef<() => void>(() => {});

  // Sincronizar callbacks estables por ref (los handlers WS los leen).
  useEffect(() => {
    onMessageRef.current = onMessage;
    onOpenRef.current = onOpen;
  }, [onMessage, onOpen]);

  const connect = useCallback(async () => {
    if (!url || closedByUserRef.current) return;
    try {
      await ensureFreshToken().catch(() => {});
      if (closedByUserRef.current) return;
      setConnected(false);
      const ws = new WebSocket(await authenticatedWsUrl(url));
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        setAttempt(0);
        onOpenRef.current?.();
      };
      ws.onmessage = (event) => onMessageRef.current(event.data as string);
      ws.onerror = () => ws.close();
      ws.onclose = (event) => {
        wsRef.current = null;
        // 1000 = "stream terminado" (estado terminal / sin logs en vivo) y
        // 1008 = violación de política (token inválido o ejecución ajena):
        // en ambos casos reintentar no aporta — el primero ya terminó y el
        // segundo no se cura con el mismo token/URL.
        if (closedByUserRef.current || event.code === 1000 || event.code === 1008) {
          setConnected(false);
          return;
        }
        setConnected(false);
        setAttempt((n) => n + 1);
        retryRef.current = setTimeout(() => connectRef.current(), reconnectMs);
      };
    } catch {
      if (!closedByUserRef.current) {
        setAttempt((n) => n + 1);
        retryRef.current = setTimeout(() => connectRef.current(), reconnectMs);
      }
    }
  }, [url, reconnectMs]);

  // connectRef permite que onclose/onerror reintenten sin capturar una
  // versión vieja del callback (connect cambia cuando cambia `url`).
  useEffect(() => {
    connectRef.current = () => { void connect(); };
  }, [connect]);

  useEffect(() => {
    if (!enabled || !url) return;
    closedByUserRef.current = false;
    // Deferred un tick: connect() es async pero el lint no distingue el
    // setState post-await del síncrono; el defer evita el aviso y es inocuo.
    const kickoff = setTimeout(() => { void connect(); }, 0);
    return () => {
      clearTimeout(kickoff);
      closedByUserRef.current = true;
      if (retryRef.current) clearTimeout(retryRef.current);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [enabled, url, connect]);

  const close = useCallback(() => {
    closedByUserRef.current = true;
    if (retryRef.current) clearTimeout(retryRef.current);
    wsRef.current?.close();
    wsRef.current = null;
    setConnected(false);
  }, []);

  const reconnect = useCallback(() => {
    closedByUserRef.current = false;
    setAttempt(0);
    if (wsRef.current) {
      wsRef.current.close(); // onclose programa el reintento
    } else {
      connectRef.current();
    }
  }, []);

  return { connected, attempt, close, reconnect };
}
