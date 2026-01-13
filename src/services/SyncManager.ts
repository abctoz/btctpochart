
import { storage } from '../db/db';
import type { ExchangeAdapter, Candle } from '../api/adapter';
import { BinanceSpotAdapter } from '../api/binance';

export class SyncManager {
    private isSyncingHistory = false;
    private onDataUpdate: ((candles: Candle[]) => void) | null = null;
    private onProgress: ((date: Date, totalCandles: number) => void) | null = null;
    private stopRequested = false;
    private adapter: ExchangeAdapter;
    private symbol: string;

    constructor(
        adapter: ExchangeAdapter = BinanceSpotAdapter,
        onUpdate?: (candles: Candle[]) => void,
        onProgress?: (date: Date, totalCount: number) => void
    ) {
        this.adapter = adapter;
        this.onDataUpdate = onUpdate || null;
        this.onProgress = onProgress || null;
        this.stopRequested = false;

        // Symbol Logic: simplistic for now.
        // BitMEX uses XBTUSD, others BTCUSDT usually.
        this.symbol = adapter.name === 'bitmex' ? 'XBTUSD' : 'BTCUSDT';
    }

    async initialize(): Promise<Candle[]> {
        const allCandles = await storage.getAllCandles();
        allCandles.sort((a, b) => a.time - b.time);

        if (allCandles.length > 0) {
            const lastTime = allCandles[allCandles.length - 1].time;
            const now = Date.now();
            if (now - lastTime > 30 * 60 * 1000) {
                console.log('Syncing recent data...');
                const newCandles = await this.fetchRange(lastTime + 1, now);
                if (newCandles.length > 0) {
                    await storage.saveCandles(newCandles);
                    allCandles.push(...newCandles);
                }
            }
        } else {
            console.log('No data found, fetching initial set...');
            const initial = await this.adapter.fetchOHLCV(this.symbol, '30m', 1000);
            if (initial.length > 0) {
                await storage.saveCandles(initial);
                allCandles.push(...initial);
            }
        }

        if (this.onProgress) {
            const totalStored = await storage.countCandles();
            const latest = allCandles.length > 0 ? allCandles[allCandles.length - 1].time : Date.now();
            this.onProgress(new Date(latest), totalStored);
        }

        return allCandles.sort((a, b) => a.time - b.time);
    }

    async startHistoricalSync(targetYears: number = 15) {
        if (this.isSyncingHistory) return;
        this.isSyncingHistory = true;
        this.stopRequested = false;

        console.log('Starting historical sync...');
        const earliest = await storage.getEarliestCandleTime();
        if (!earliest) {
            this.isSyncingHistory = false;
            return;
        }

        let currentCursor = earliest;
        const targetTime = Date.now() - (targetYears * 365 * 24 * 60 * 60 * 1000);

        while (currentCursor > targetTime && !this.stopRequested) {
            try {
                // Fetch previous chunk
                const batch = await this.adapter.fetchOHLCV(this.symbol, '30m', 1000, undefined, currentCursor - 1);
                if (batch.length === 0) break;

                await storage.saveCandles(batch);
                currentCursor = batch[0].time; // Oldest

                console.log(`Synced batch: ${new Date(currentCursor).toISOString()}`);

                if (this.onDataUpdate) this.onDataUpdate(batch);
                if (this.onProgress) {
                    const totalStored = await storage.countCandles();
                    this.onProgress(new Date(currentCursor), totalStored);
                }

                await new Promise(r => setTimeout(r, 800)); // Respect rate limits

            } catch (e) {
                console.error("Sync error", e);
                break;
            }
        }

        this.isSyncingHistory = false;
        console.log('Historical sync complete.');
    }

    stop() {
        this.stopRequested = true;
    }

    private async fetchRange(start: number, end: number): Promise<Candle[]> {
        let all: Candle[] = [];
        let current = start;
        // Limit max fetch range to avoid infinite loops
        const safetyLimit = 50;
        let cycles = 0;

        while (current < end && cycles < safetyLimit) {
            const batch = await this.adapter.fetchOHLCV(this.symbol, '30m', 1000, current);
            if (batch.length === 0) break;

            all.push(...batch);
            current = batch[batch.length - 1].time + 1;
            cycles++;

            if (batch.length < 1000) break; // Reached live
            await new Promise(r => setTimeout(r, 200));
        }
        return all.filter(c => c.time <= end);
    }
}
