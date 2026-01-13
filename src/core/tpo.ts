
import type { Candle } from '../api/binance';

export interface TPOLevel {
    price: number;
    blocks: number; // Number of TPO blocks (30min periods) at this level
    volume: number;
}

export interface Profile {
    startTime: number;
    endTime: number;
    high: number;
    low: number;
    open: number;
    close: number;
    levels: TPOLevel[];
    poc: number; // Point of Control (price level with max blocks)
    vaLow: number; // Value Area Low
    vaHigh: number; // Value Area High
}

export const calculateTPO = (
    candles: Candle[],
    tickSize: number = 100, // Price bucket size
    sessionPeriod: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly' = 'daily'
): Profile[] => {
    // Group candles by session
    const sessions = new Map<string, Candle[]>();

    candles.forEach((candle) => {
        let key = '';
        const date = new Date(candle.time);
        if (sessionPeriod === 'daily') {
            key = date.toISOString().split('T')[0];
        } else if (sessionPeriod === 'weekly') {
            // ISO Week number logic or just simple start of week
            const day = date.getDay();
            const diff = date.getDate() - day + (day == 0 ? -6 : 1); // adjust when day is sunday
            const monday = new Date(date.setDate(diff));
            key = monday.toISOString().split('T')[0];
        } else if (sessionPeriod === 'monthly') {
            key = `${date.getFullYear()}-${date.getMonth() + 1}`;
        } else if (sessionPeriod === 'quarterly') {
            const q = Math.floor(date.getMonth() / 3) + 1;
            key = `${date.getFullYear()}-Q${q}`;
        } else if (sessionPeriod === 'yearly') {
            key = `${date.getFullYear()}`;
        }

        if (!sessions.has(key)) {
            sessions.set(key, []);
        }
        sessions.get(key)!.push(candle);
    });

    const profiles: Profile[] = [];

    sessions.forEach((sessionCandles) => {
        if (sessionCandles.length === 0) return;

        let overallHigh = -Infinity;
        let overallLow = Infinity;
        const open = sessionCandles[0].open;
        const close = sessionCandles[sessionCandles.length - 1].close;
        const startTime = sessionCandles[0].time;
        const endTime = sessionCandles[sessionCandles.length - 1].time;

        // Use a Map for price levels to count blocks and volume
        const levelMap = new Map<number, { blocks: number; volume: number }>();

        // For each 30m candle (block), we increment the count for all price levels touched
        sessionCandles.forEach((candle) => {
            overallHigh = Math.max(overallHigh, candle.high);
            overallLow = Math.min(overallLow, candle.low);

            // Quantize High and Low to nearest tick
            const lowTick = Math.floor(candle.low / tickSize) * tickSize;
            const highTick = Math.floor(candle.high / tickSize) * tickSize;

            // Calculate number of ticks this candle covers
            const ticksCovered = Math.max(1, Math.round((highTick - lowTick) / tickSize) + 1);
            const volumePerTick = candle.volume / ticksCovered;

            // Iterate from low to high in steps of tickSize
            for (let price = lowTick; price <= highTick; price += tickSize) {
                // Fix float precision issues for key
                const priceKey = Math.round(price * 100) / 100;
                const existing = levelMap.get(priceKey) || { blocks: 0, volume: 0 };

                levelMap.set(priceKey, {
                    blocks: existing.blocks + 1,
                    volume: existing.volume + volumePerTick
                });
            }
        });

        // Convert map to array and sort by price
        const levels: TPOLevel[] = Array.from(levelMap.entries())
            .map(([price, data]) => ({ price, blocks: data.blocks, volume: data.volume }))
            .sort((a, b) => b.price - a.price); // Descending price

        // Calculate POC
        let maxBlocks = 0;
        let poc = 0;
        levels.forEach((l) => {
            if (l.blocks > maxBlocks) {
                maxBlocks = l.blocks;
                poc = l.price;
            }
        });

        // Calculate Value Area (70%)
        // Logic: Start from POC, expand up/down until 70% of total TPO blocks are covered.
        const totalBlocks = levels.reduce((sum, l) => sum + l.blocks, 0);
        const targetBlocks = totalBlocks * 0.7;

        // Find index of POC
        const pocIndex = levels.findIndex(l => l.price === poc);
        let currentBlocks = levels[pocIndex].blocks;
        let upIdx = pocIndex - 1; // higher price (since sorted descending) -> actually index decreases if sorted descending? 
        // Wait, if sorted b.price - a.price, then index 0 is Highest Price.
        // So "Up" in price means moving to lower index (0). "Down" in price means moving to higher index.
        let downIdx = pocIndex + 1;
        let vaHighPx = poc;
        let vaLowPx = poc;

        while (currentBlocks < targetBlocks) {
            const upBlocks = (upIdx >= 0) ? levels[upIdx].blocks : 0;
            const downBlocks = (downIdx < levels.length) ? levels[downIdx].blocks : 0;

            if (upBlocks === 0 && downBlocks === 0) break;

            // Symmetric expansion logic preference (simplified) - usually take the side with more volume
            if (upBlocks >= downBlocks) {
                currentBlocks += upBlocks;
                vaHighPx = levels[upIdx].price;
                upIdx--;
            } else {
                currentBlocks += downBlocks;
                vaLowPx = levels[downIdx].price;
                downIdx++;
            }
        }

        profiles.push({
            startTime,
            endTime,
            high: overallHigh,
            low: overallLow,
            open,
            close,
            levels,
            poc,
            vaLow: vaLowPx,
            vaHigh: vaHighPx,
        });
    });

    // Sort profiles by time
    return profiles.sort((a, b) => a.startTime - b.startTime);
};
