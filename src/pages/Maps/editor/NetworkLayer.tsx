import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import type { MapNetworkEdge } from '../../../services/types/maps.types';

interface NetworkLayerProps {
  edges: MapNetworkEdge[];
}

/** Capa custom: dibuja ~13k segmentos viales en UN solo canvas.
 *
 * ``L.polyline`` por arista crearía 13k objetos Path (lento al montar y
 * al re-renderizar); aquí un ``L.Layer`` imperativo proyecta y pinta
 * solo los segmentos del viewport en cada ``viewreset``/``move``. */
class RoadNetworkLayer extends L.Layer {
  /** [a_lat, a_lon, b_lat, b_lon] × N — plano para iterar sin allocs. */
  private readonly data: Float64Array;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private readonly onRedraw = () => this.redraw();

  constructor(edges: MapNetworkEdge[]) {
    super();
    this.data = new Float64Array(edges.length * 4);
    edges.forEach((e, i) => {
      const o = i * 4;
      this.data[o] = e.a_lat;
      this.data[o + 1] = e.a_lon;
      this.data[o + 2] = e.b_lat;
      this.data[o + 3] = e.b_lon;
    });
  }

  onAdd(map: L.Map): this {
    const size = map.getSize();
    const dpr = window.devicePixelRatio || 1;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(size.x * dpr);
    canvas.height = Math.round(size.y * dpr);
    canvas.style.width = `${size.x}px`;
    canvas.style.height = `${size.y}px`;
    canvas.style.position = 'absolute';
    canvas.style.left = '0';
    canvas.style.top = '0';
    canvas.style.pointerEvents = 'none';
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    if (this.ctx) this.ctx.scale(dpr, dpr);
    map.getPane('overlayPane')?.appendChild(canvas);
    map.on('viewreset move resize', this.onRedraw);
    this.redraw();
    return this;
  }

  onRemove(map: L.Map): this {
    map.off('viewreset move resize', this.onRedraw);
    this.canvas?.remove();
    this.canvas = null;
    this.ctx = null;
    return this;
  }

  redraw(): void {
    const map = this._map as L.Map | undefined;
    const ctx = this.ctx;
    const canvas = this.canvas;
    if (!map || !ctx || !canvas) return;

    const size = map.getSize();
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(size.x * dpr)) {
      canvas.width = Math.round(size.x * dpr);
      canvas.height = Math.round(size.y * dpr);
      canvas.style.width = `${size.x}px`;
      canvas.style.height = `${size.y}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    ctx.clearRect(0, 0, size.x, size.y);

    // Culling geográfico barato primero: solo se proyectan los segmentos
    // que tocan el viewport (+margen). En zoom de ciudad son ~10-20%.
    const b = map.getBounds();
    const m = 0.01; // ~1km de margen
    const s = b.getSouth() - m, n = b.getNorth() + m;
    const w = b.getWest() - m, e = b.getEast() + m;
    const d = this.data;
    const count = d.length / 4;

    ctx.strokeStyle = 'rgba(35, 70, 140, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const o = i * 4;
      const aLat = d[o], aLon = d[o + 1], bLat = d[o + 2], bLon = d[o + 3];
      const minLat = aLat < bLat ? aLat : bLat;
      const maxLat = aLat > bLat ? aLat : bLat;
      const minLon = aLon < bLon ? aLon : bLon;
      const maxLon = aLon > bLon ? aLon : bLon;
      if (maxLat < s || minLat > n || maxLon < w || minLon > e) continue;
      const a = map.latLngToContainerPoint(L.latLng(aLat, aLon));
      const p = map.latLngToContainerPoint(L.latLng(bLat, bLon));
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
}

/** Monta la capa canvas con las aristas del grafo vial. */
const NetworkLayer = ({ edges }: NetworkLayerProps) => {
  const map = useMap();
  useEffect(() => {
    if (edges.length === 0) return;
    const layer = new RoadNetworkLayer(edges);
    layer.addTo(map);
    return () => {
      map.removeLayer(layer);
    };
  }, [map, edges]);
  return null;
};

export default NetworkLayer;
