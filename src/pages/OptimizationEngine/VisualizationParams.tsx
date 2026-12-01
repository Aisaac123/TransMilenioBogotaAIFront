import { Eye } from 'lucide-react';
import type { VisualizationConfig } from '../../services/types/optimization.types';
import { BoolField, FieldGrid, SectionCard, SelectField } from '../../components/ui/ParamField';

interface VisualizationParamsProps {
  params: VisualizationConfig;
  onChange: (params: VisualizationConfig) => void;
  disabled: boolean;
}

const GRAPH_OPTIONS = [
  { value: 'integrated_osm', label: 'Mapa integrado (OpenStreetMap)' },
  { value: 'networkx', label: 'Grafo de red (NetworkX)' },
  { value: 'geopandas', label: 'Análisis geoespacial (GeoPandas)' },
  { value: 'folium', label: 'Mapa interactivo (Folium)' },
];

const VisualizationParams = ({ params, onChange, disabled }: VisualizationParamsProps) => {
  const handleChange = (field: keyof VisualizationConfig, value: string | boolean) => {
    onChange({ ...params, [field]: value });
  };

  return (
    <SectionCard
      title="Parámetros de Visualización"
      description="Mapas y grafos al terminar. Apágalo si solo te interesa el modelo numérico (ahorra tiempo)"
      icon={<Eye size={18} />}
    >
      <FieldGrid>
        <SelectField
          label="Tipo de Gráfico"
          value={params.visualization_graph}
          onChange={(v) => handleChange('visualization_graph', v)}
          options={GRAPH_OPTIONS}
          disabled={disabled}
        />
        <BoolField
          label="Habilitar Visualización"
          checked={params.enable_visualization}
          onChange={(v) => handleChange('enable_visualization', v)}
          disabled={disabled}
        />
      </FieldGrid>
    </SectionCard>
  );
};

export default VisualizationParams;
