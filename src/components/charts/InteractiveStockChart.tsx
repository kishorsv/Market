import React, { forwardRef } from 'react';
import { D3InteractiveStockChart, D3ChartProps, ChartExportHandle } from './D3InteractiveStockChart';

export type ChartProps = D3ChartProps;
export type { ChartExportHandle };

export const InteractiveStockChart = forwardRef<ChartExportHandle, ChartProps>((props, ref) => {
  return <D3InteractiveStockChart ref={ref} {...props} />;
});

InteractiveStockChart.displayName = 'InteractiveStockChart';

export default InteractiveStockChart;

