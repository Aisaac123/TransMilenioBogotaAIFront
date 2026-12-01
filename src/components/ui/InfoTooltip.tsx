import { Tooltip } from '@mantine/core';
import { Info } from 'lucide-react';

interface InfoTooltipProps {
  content: string;
  className?: string;
}

const InfoTooltip = ({ content }: InfoTooltipProps) => {
  return (
    <Tooltip label={content} multiline w={320} withArrow position="top" events={{ hover: true, focus: true, touch: true }}>
      <Info size={15} style={{ display: 'inline-block', verticalAlign: 'middle', cursor: 'help', opacity: 0.6 }} />
    </Tooltip>
  );
};

export default InfoTooltip;
