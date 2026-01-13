
import React from 'react';
import { RefreshCw } from 'lucide-react';

interface ControlsProps {
    period: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
    setPeriod: (p: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly') => void;
    tickSize: number;
    setTickSize: (t: number) => void;
    refresh: () => void;
    showCandles: boolean;
    setShowCandles: (s: boolean) => void;
    syncStatus?: string;
    syncProgress?: number;
    useLogScale: boolean;
    setUseLogScale: (s: boolean) => void;
    // New Props
    adapters: { name: string; label: string }[];
    currentAdapter: string;
    setAdapter: (name: string) => void;
}

export const Controls: React.FC<ControlsProps> = ({
    period,
    setPeriod,
    tickSize,
    setTickSize,
    refresh,
    showCandles,
    setShowCandles,
    syncStatus,
    syncProgress,
    useLogScale,
    setUseLogScale,
    adapters,
    currentAdapter,
    setAdapter,
}) => {
    return (
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
            {syncStatus && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', marginRight: '10px' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--accent-gold)' }}>
                        Syncing: {syncStatus}
                    </div>
                    {syncProgress && (
                        <div style={{ fontSize: '0.7rem', color: '#888' }}>
                            {syncProgress.toLocaleString()} candles
                        </div>
                    )}
                </div>
            )}
            <div className="control-group" style={{ display: 'flex', alignItems: 'center' }}>
                <input
                    type="checkbox"
                    id="showCandles"
                    checked={showCandles}
                    onChange={(e) => setShowCandles(e.target.checked)}
                    style={{ marginRight: '5px' }}
                />
                <label htmlFor="showCandles" style={{ fontSize: '0.9rem' }}>Candles</label>
            </div>

            <div className="control-group" style={{ display: 'flex', alignItems: 'center' }}>
                <input
                    type="checkbox"
                    id="logScale"
                    checked={useLogScale}
                    onChange={(e) => setUseLogScale(e.target.checked)}
                    style={{ marginRight: '5px' }}
                />
                <label htmlFor="logScale" style={{ fontSize: '0.9rem' }}>Log Scale</label>
            </div>

            <div className="control-group">
                <label style={{ marginRight: '8px', fontSize: '0.9rem' }}>Period:</label>
                <select
                    value={period}
                    onChange={(e) => setPeriod(e.target.value as any)}
                    style={{
                        background: 'var(--bg-primary)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--grid-line)',
                        padding: '4px 8px',
                        borderRadius: '4px',
                    }}
                >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                </select>
            </div>

            <div className="control-group">
                <label style={{ marginRight: '8px', fontSize: '0.9rem' }}>Tick Size:</label>
                <select
                    value={tickSize}
                    onChange={(e) => setTickSize(Number(e.target.value))}
                    style={{
                        background: 'var(--bg-primary)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--grid-line)',
                        padding: '4px 8px',
                        borderRadius: '4px',
                    }}
                >
                    <option value={10}>10</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                    <option value={500}>500</option>
                </select>
            </div>

            <div className="control-group">
                <label style={{ marginRight: '8px', fontSize: '0.9rem' }}>Source:</label>
                <select
                    value={currentAdapter}
                    onChange={(e) => setAdapter(e.target.value)}
                    style={{
                        background: 'var(--bg-primary)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--grid-line)',
                        padding: '4px 8px',
                        borderRadius: '4px',
                    }}
                >
                    {adapters.map(a => (
                        <option key={a.name} value={a.name}>{a.label}</option>
                    ))}
                </select>
            </div>

            <button
                onClick={refresh}
                style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--accent-cyan)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                }}
            >
                <RefreshCw size={18} />
            </button>
        </div>
    );
};
