
export interface Candle {
    time: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}

export interface ExchangeAdapter {
    name: string;
    label: string;
    fetchOHLCV(symbol: string, interval: string, limit: number, startTime?: number, endTime?: number): Promise<Candle[]>;
}
