import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Candle } from '../api/adapter';

interface TpoDB extends DBSchema {
    candles: {
        key: number; // timestamp
        value: Candle;
        indexes: { 'by-time': number };
    };
}

const STORE_NAME = 'candles';

export class StorageService {
    private dbPromise: Promise<IDBPDatabase<TpoDB>> | null = null;
    private currentDbName: string = 'btc-tpo-db';

    constructor() {
        this.initDB('btc-tpo-db');
    }

    async initDB(dbName: string) {
        this.currentDbName = dbName;
        this.dbPromise = openDB<TpoDB>(dbName, 1, {
            upgrade(db) {
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    const store = db.createObjectStore(STORE_NAME, { keyPath: 'time' });
                    store.createIndex('by-time', 'time');
                }
            },
        });
    }

    async switchDatabase(sourceName: string) {
        // e.g. btc-tpo-binance_spot
        const newName = `btc-tpo-${sourceName}`;
        if (newName !== this.currentDbName) {
            console.log(`Switching DB to ${newName}`);
            await this.initDB(newName);
        }
    }

    private async getDB() {
        if (!this.dbPromise) {
            await this.initDB(this.currentDbName);
        }
        return this.dbPromise!;
    }

    async saveCandles(candles: Candle[]) {
        const db = await this.getDB();
        const tx = db.transaction(STORE_NAME, 'readwrite');
        await Promise.all(candles.map(c => tx.store.put(c)));
        await tx.done;
    }

    async getCandles(start: number, end: number): Promise<Candle[]> {
        const db = await this.getDB();
        const range = IDBKeyRange.bound(start, end);
        return db.getAllFromIndex(STORE_NAME, 'by-time', range);
    }

    async getLatestCandleTime(): Promise<number | null> {
        const db = await this.getDB();
        const cursor = await db.transaction(STORE_NAME).store.index('by-time').openCursor(null, 'prev');
        return cursor ? cursor.value.time : null;
    }

    async getEarliestCandleTime(): Promise<number | null> {
        const db = await this.getDB();
        const cursor = await db.transaction(STORE_NAME).store.index('by-time').openCursor(null, 'next');
        return cursor ? cursor.value.time : null;
    }

    async getAllCandles(): Promise<Candle[]> {
        const db = await this.getDB();
        return db.getAll(STORE_NAME);
    }

    async countCandles(): Promise<number> {
        const db = await this.getDB();
        return db.count(STORE_NAME);
    }
}

export const storage = new StorageService();
