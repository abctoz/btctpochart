
import { useState, useEffect, useRef } from 'react';
import { storage } from './db/db';
import { calculateTPO, type Profile } from './core/tpo';
import { TPOChart } from './components/TPOChart';
import { Controls } from './components/Controls';
import './App.css';

import { SyncManager } from './services/SyncManager';
import { BinanceSpotAdapter } from './api/binance';
import { BinanceFuturesAdapter } from './api/binanceFutures';
import { BitMEXAdapter } from './api/bitmex';
import { BybitAdapter } from './api/bybit';
import type { ExchangeAdapter } from './api/adapter';

const ADAPTERS = [
  BinanceSpotAdapter,
  BinanceFuturesAdapter,
  BitMEXAdapter,
  BybitAdapter
];

function App() {
  const [data, setData] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'>('daily');
  const [tickSize, setTickSize] = useState(10);
  const [showCandles, setShowCandles] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string>('');
  const [syncProgress, setSyncProgress] = useState<number>(0);
  const [useLogScale, setUseLogScale] = useState(false);

  const [activeAdapterName, setActiveAdapterName] = useState('binance_spot');
  const syncManagerRef = useRef<SyncManager | null>(null);

  const getActiveAdapter = () => ADAPTERS.find(a => a.name === activeAdapterName) || ADAPTERS[0];

  const refreshDataFromStorage = async () => {
    const allCandles = await storage.getAllCandles();
    if (allCandles.length > 0) {
      allCandles.sort((a, b) => a.time - b.time);
      const profiles = calculateTPO(allCandles, tickSize, period);
      setData(profiles);
    } else {
      setData([]);
    }
  };

  const startSync = async (adapter: ExchangeAdapter) => {
    // Stop existing
    if (syncManagerRef.current) {
      syncManagerRef.current.stop();
      syncManagerRef.current = null;
    }

    setSyncStatus('Connecting...');

    syncManagerRef.current = new SyncManager(
      adapter,
      (_newBatch) => {
        refreshDataFromStorage();
      },
      (date, total) => {
        setSyncStatus(`${date.toLocaleDateString()}`);
        setSyncProgress(total);
      }
    );

    await syncManagerRef.current.initialize();
    syncManagerRef.current.startHistoricalSync(15);
  };

  const handleSourceChange = async (name: string) => {
    setLoading(true);
    setActiveAdapterName(name); // Update UI state

    const adapter = ADAPTERS.find(a => a.name === name) || ADAPTERS[0];

    // Switch DB
    await storage.switchDatabase(adapter.name);

    // Clear current view
    setData([]);
    setSyncStatus('Switching...');
    setSyncProgress(0);

    // Start Sync with new adapter
    await startSync(adapter);

    await refreshDataFromStorage();
    setLoading(false);
  };

  // Initial Load
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await startSync(getActiveAdapter());
      await refreshDataFromStorage();
      setLoading(false);
    };
    init();
  }, []);

  // Update Period/Tick
  useEffect(() => {
    refreshDataFromStorage();
  }, [period, tickSize]);

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>BTC <span className="highlight">TPO</span> Chart</h1>
        <Controls
          period={period}
          setPeriod={setPeriod}
          tickSize={tickSize}
          setTickSize={setTickSize}
          refresh={refreshDataFromStorage}
          showCandles={showCandles}
          setShowCandles={setShowCandles}
          syncStatus={syncStatus}
          syncProgress={syncProgress}
          adapters={ADAPTERS}
          currentAdapter={activeAdapterName}
          setAdapter={handleSourceChange}
          useLogScale={useLogScale}
          setUseLogScale={setUseLogScale}
        />
      </header>
      <main className="chart-area">
        {loading && <div className="loading">Loading Data...</div>}
        {!loading && <TPOChart data={data} showCandles={showCandles} useLogScale={useLogScale} />}
      </main>
    </div>
  );
}

export default App;
