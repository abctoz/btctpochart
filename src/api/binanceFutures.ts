
import axios from 'axios';
import type { ExchangeAdapter } from './adapter';

export const BinanceFuturesAdapter: ExchangeAdapter = {
    name: 'binance_futures',
    label: 'Binance Futures (Perp)',
    fetchOHLCV: async (symbol = 'BTCUSDT', interval = '30m', limit = 1000, startTime, endTime) => {
        try {
            const params: any = {
                symbol: symbol.toUpperCase(),
                interval,
                limit,
            };
            if (startTime) params.startTime = startTime;
            if (endTime) params.endTime = endTime;

            // Binance Futures API
            const response = await axios.get(`https://fapi.binance.com/fapi/v1/klines`, { params });

            return response.data.map((d: any) => ({
                time: d[0],
                open: parseFloat(d[1]),
                high: parseFloat(d[2]),
                low: parseFloat(d[3]),
                close: parseFloat(d[4]),
                volume: parseFloat(d[5]),
            }));
        } catch (error) {
            console.error('Error fetching data from Binance Futures:', error);
            return [];
        }
    }
};
