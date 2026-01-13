
import axios from 'axios';
import type { ExchangeAdapter } from './adapter';

export const BybitAdapter: ExchangeAdapter = {
    name: 'bybit',
    label: 'Bybit Perp',
    fetchOHLCV: async (symbol = 'BTCUSDT', interval = '30', limit = 200, startTime, endTime) => {
        try {
            // Bybit V5 API
            // Interval: 1,3,5,15,30,60,120,240,360,720,D,M,W
            // 30m -> 30
            const intervalMap: Record<string, string> = {
                '30m': '30',
                '1h': '60',
                '1d': 'D',
                '1w': 'W',
                '1M': 'M'
            };
            const bybitInterval = intervalMap[interval] || '60';

            const params: any = {
                category: 'linear',
                symbol: symbol.toUpperCase(),
                interval: bybitInterval,
                limit: Math.min(limit, 1000) // Bybit max 1000
            };

            if (startTime) params.start = startTime;
            if (endTime) params.end = endTime;

            const response = await axios.get(`https://api.bybit.com/v5/market/kline`, { params });

            if (response.data.retCode !== 0) {
                console.error('Bybit API Error:', response.data.retMsg);
                return [];
            }

            // List: [startTime, open, high, low, close, volume, turnover]
            const list = response.data.result.list;
            // Bybit returns NEWEST first?
            // Verify. Docs say "Sort in reverse by startTime". 
            // We usually want Oldest first for our logic.
            // We will reverse it if needed.

            const candles = list.map((d: any) => ({
                time: parseInt(d[0]),
                open: parseFloat(d[1]),
                high: parseFloat(d[2]),
                low: parseFloat(d[3]),
                close: parseFloat(d[4]),
                volume: parseFloat(d[5]),
            }));

            // Reverse to be chronological
            return candles.reverse();

        } catch (error) {
            console.error('Error fetching data from Bybit:', error);
            return [];
        }
    }
};
