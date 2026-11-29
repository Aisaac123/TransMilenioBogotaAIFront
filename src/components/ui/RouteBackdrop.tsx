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
      <path
        className="route-path route-path-5"
        d="M -140 120 C 200 210, 430 60, 700 150 S 1180 40, 1540 170"
      />
      <path
        className="route-path route-path-6"
        d="M 40 800 C 300 710, 540 880, 800 770 S 1260 630, 1500 720"
      />
      <path
        className="route-path route-path-7"
        d="M 880 40 C 960 230, 830 430, 1060 560 S 1330 700, 1420 640"
      />
      <path
        className="route-path route-path-8"
        d="M -100 430 C 160 470, 330 330, 540 400 S 900 520, 1120 430"
      />
      <circle className="route-node" cx="580" cy="600" r="4" />
      <circle className="route-node" cx="720" cy="280" r="4" />
      <circle className="route-node" cx="1160" cy="470" r="4" />
      <circle className="route-node" cx="400" cy="540" r="4" />
      <circle className="route-node" cx="980" cy="650" r="4" />
      <circle className="route-node" cx="700" cy="150" r="4" />
      <circle className="route-node" cx="800" cy="770" r="4" />
      <circle className="route-node" cx="1060" cy="560" r="4" />
      <circle className="route-node" cx="540" cy="400" r="4" />
      <circle className="route-node" cx="1200" cy="460" r="4" />
      <circle className="route-node route-node-ring" cx="720" cy="280" r="10" />
      <circle className="route-node route-node-ring" cx="1160" cy="470" r="10" />
      <circle className="route-node route-node-ring" cx="700" cy="150" r="10" />
      <circle className="route-node route-node-ring" cx="800" cy="770" r="10" />
    </svg>
  </div>
);

export default RouteBackdrop;
