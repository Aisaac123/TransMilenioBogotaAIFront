import { useEffect, useRef, useState } from 'react';
import { useComputedColorScheme } from '@mantine/core';
import { Center, Skeleton, Text } from '@mantine/core';
import { API_CONFIG, API_ENDPOINTS } from '../../config/api';
import { apiFetch } from '../../services/api/http';

interface RouteMapFrameProps {
  executionId: string;
  height?: number;
}

const THEME_MESSAGE_TYPE = 'route-map-theme';

/**
 * Script inyectado tras el HTML del mapa: fija ``data-theme`` con el tema
 * actual de la app y escucha cambios vía postMessage. El script propio del
 * mapa intenta leer ``localStorage`` (tema Mantine), lo cual en un iframe
 * sandbox sin ``allow-same-origin`` lanza SecurityError — este script corre
 * después y deja el tema correcto de todas formas (F-05).
 */
function buildThemeBridgeScript(theme: 'light' | 'dark'): string {
  return `<script>(function(){
    function apply(t){ if(t==='dark'||t==='light'){document.documentElement.setAttribute('data-theme',t);} }
    apply(${JSON.stringify(theme)});
    window.addEventListener('message', function(e){
      if(e.data && e.data.type===${JSON.stringify(THEME_MESSAGE_TYPE)} && (e.data.theme==='dark'||e.data.theme==='light')){
        apply(e.data.theme);
      }
    });
  })();</script>`;
}

/**
 * iframe con el HTML del mapa interactivo de rutas de una ejecución.
 * El backend sirve el archivo folium como text/html; se incrusta vía srcDoc.
 *
 * ``sandbox="allow-scripts"`` SIN ``allow-same-origin`` (F-05): el documento
 * queda en origen opaco y no puede leer ``localStorage`` (tokens JWT) ni el
 * DOM padre. El tema claro/oscuro se inyecta con el bridge de arriba en vez
 * de depender del localStorage del mapa.
 */
const RouteMapFrame = ({ executionId, height = 500 }: RouteMapFrameProps) => {
  const [htmlContent, setHtmlContent] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const computed = useComputedColorScheme();
  const colorScheme = computed === 'dark' ? 'dark' : 'light';

  useEffect(() => {
    let cancelled = false;

    const fetchVisualization = async () => {
      if (!executionId) {
        setIsLoading(false);
        setHtmlContent('');
        return;
      }
      try {
        setIsLoading(true);
        setError(null);
        const response = await apiFetch(
          `${API_CONFIG.BASE_URL}${API_ENDPOINTS.RESULTS_VISUALIZATION(executionId, 'routes_map_interactive')}`
        );
        if (!response.ok) {
          throw new Error('Error al cargar el mapa de rutas');
        }
        const html = await response.text();
        if (!cancelled) {
          // Inyectar el bridge de tema antes de </body> (o al final).
          const themed = /<\/body>\s*<\/html>\s*$/i.test(html)
            ? html.replace(/<\/body>\s*<\/html>\s*$/i,
                `${buildThemeBridgeScript(colorScheme)}</body></html>`)
            : html + buildThemeBridgeScript(colorScheme);
          setHtmlContent(themed);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Error desconocido');
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchVisualization();
    return () => {
      cancelled = true;
    };
    // colorScheme solo afecta el HTML recién cargado; el tema en vivo se
    // propaga por postMessage (efecto de abajo), no re-fetcheando.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [executionId]);

  // Propagar cambios de tema al iframe sin recargar (postMessage; el
  // origen del srcDoc es opaco -> targetOrigin '*' es lo único posible).
  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: THEME_MESSAGE_TYPE, theme: colorScheme },
      '*',
    );
  }, [colorScheme, htmlContent]);

  return (
    <div
      style={{
        height,
        borderRadius: 'var(--mantine-radius-lg)',
        overflow: 'hidden',
        position: 'relative',
        backgroundColor: 'var(--mantine-color-body)',
        border: '1px solid var(--mantine-color-default-border)',
      }}
    >
      {isLoading && (
        <Skeleton visible height="100%" radius={0}>
          <Center h="100%">
            <Text size="sm" c="dimmed">Cargando mapa...</Text>
          </Center>
        </Skeleton>
      )}
      {error && (
        <Center h="100%">
          <Text c="red" size="sm">{error}</Text>
        </Center>
      )}
      {!isLoading && !error && htmlContent && (
        <iframe
          ref={iframeRef}
          srcDoc={htmlContent}
          style={{ width: '100%', height: '100%', border: 0 }}
          title="Mapa de Rutas"
          sandbox="allow-scripts"
        />
      )}
      {!isLoading && !error && !htmlContent && (
        <Center h="100%">
          <Text c="dimmed">No hay mapa disponible para esta ejecución</Text>
        </Center>
      )}
    </div>
  );
};

export default RouteMapFrame;
