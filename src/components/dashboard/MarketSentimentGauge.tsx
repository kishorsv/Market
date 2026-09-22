import React from 'react';
import { MarketSentimentIndex } from './MarketSentimentIndex';

interface Props {
  className?: string;
  compact?: boolean;
}

export const MarketSentimentGauge: React.FC<Props> = (props) => {
  return <MarketSentimentIndex {...props} />;
};

export { MarketSentimentIndex };
export default MarketSentimentGauge;
