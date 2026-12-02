import { useEffect } from 'react';
import { Database, FileText, History, Map as MapIcon, Settings, Activity } from 'lucide-react';

export const navItems = [
  { to: '/data-management', label: 'Gestión de Datos', icon: Database },
  { to: '/mapas', label: 'Mapas', icon: MapIcon },
  { to: '/optimization', label: 'Motor de Optimización', icon: Settings },
  { to: '/history', label: 'Historial', icon: History },
  { to: '/reports', label: 'Informes', icon: FileText },
  { to: '/sistema', label: 'Estado del Sistema', icon: Activity },
];

export const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/data-management': 'Gestión de Datos',
  '/mapas': 'Mapas',
  '/optimization': 'Motor de Optimización',
  '/retrain': 'Reentrenamiento',
  '/results': 'Resultados',
  '/history': 'Historial',
  '/reports': 'Informes',
  '/sistema': 'Estado del Sistema',
};

export const NAV_COLLAPSED_KEY = 'dss-nav-collapsed';

/** Fija data-page en <body> para que el fondo ambiental varíe por ruta. */
export const usePageBackdrop = (pathname: string) => {
  useEffect(() => {
    const page = pathname.split('/')[1] || 'dashboard';
    document.body.dataset.page = page;
    return () => {
      delete document.body.dataset.page;
    };
  }, [pathname]);
};
