/**
 * Fondo ambiental de la app: rutas tipo mapa de tránsito dibujadas con
 * puntos esmeralda que fluyen lentamente. Capa decorativa fija detrás
 * de todo el contenido (z-index -1, debajo de la grilla técnica).
 */
const RouteBackdrop = () => (
  <div className="route-backdrop" aria-hidden="true">
    <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
      <path
        className="route-path route-path-1"
        d="M -120 640 C 180 560, 340 730, 580 600 S 920 360, 1160 470 S 1480 580, 1580 470"
      />
      <path
        className="route-path route-path-2"
        d="M -120 250 C 220 340, 470 150, 720 280 S 1080 500, 1440 340"
      />
      <path
        className="route-path route-path-3"
        d="M 160 -60 C 260 180, 140 410, 400 540 S 780 720, 980 650"
      />
      <path
        className="route-path route-path-4"
        d="M 1060 -40 C 1140 170, 980 340, 1200 460"
      />
      <circle className="route-node" cx="580" cy="600" r="4" />
      <circle className="route-node" cx="720" cy="280" r="4" />
      <circle className="route-node" cx="1160" cy="470" r="4" />
      <circle className="route-node" cx="400" cy="540" r="4" />
      <circle className="route-node" cx="980" cy="650" r="4" />
      <circle className="route-node route-node-ring" cx="720" cy="280" r="10" />
      <circle className="route-node route-node-ring" cx="1160" cy="470" r="10" />
    </svg>
  </div>
);

export default RouteBackdrop;
