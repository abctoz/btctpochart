import axios from 'axios';
import type { ExchangeAdapter, Candle } from './adapter';

export const BinanceSpotAdapter: ExchangeAdapter = {
  name: 'binance_spot',
  label: 'Binance Spot',
  fetchOHLCV: async (symbol = 'BTCUSDT', interval = '30m', limit = 1000, startTime, endTime) => {
    try {
      const params: any = {
        symbol: symbol.toUpperCase(),
        interval,
        limit,
      };
      if (startTime) params.startTime = startTime;
      if (endTime) params.endTime = endTime;

      const response = await axios.get(`https://api.binance.com/api/v3/klines`, { params });

      return response.data.map((d: any) => ({
        time: d[0],
        open: parseFloat(d[1]),
        high: parseFloat(d[2]),
        low: parseFloat(d[3]),
        close: parseFloat(d[4]),
        volume: parseFloat(d[5]),
      }));
    } catch (error) {
      console.error('Error fetching data from Binance Spot:', error);
      return [];
    }
  }
};

// Deprecated export for backward compatibility until refactor complete
export const fetchOHLCV = BinanceSpotAdapter.fetchOHLCV;
export type { Candle };
