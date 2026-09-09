import React from 'react';
import { D3InteractiveStockChart, D3ChartProps } from './D3InteractiveStockChart';

export type ChartProps = D3ChartProps;

export const InteractiveStockChart: React.FC<ChartProps> = (props) => {
  return <D3InteractiveStockChart {...props} />;
};

export default InteractiveStockChart;
