# BTC TPO Chart

A high-performance, interactive **Time Price Opportunity (TPO)** and **Volume Profile** charting application for Bitcoin, built with **React**, **TypeScript**, and **D3.js**.

![BTC TPO Chart Screenshot](/path/to/screenshot.png) *<!-- Replace with actual screenshot path if available, or remove -->*

## 🚀 Features

### Core Charting
- **TPO (Market Profile)**: visualize price distribution over time with customizable tick sizes.
- **Composite Volume Profile**: dynamic volume profile based on the visible range or session data.
- **Candlestick Overlay**: seamless integration of traditional candlestick charts (30m) over TPO profiles.
- **Logarithmic Scale**: toggle between Linear and Logarithmic scales for better long-term trend analysis.

### Advanced Interactions
- **Zoom & Pan**: fluid mousewheel zooming and drag-to-pan functionality.
- **Independent Axis Scaling**: drag X or Y axes to squeeze or stretch the chart independently.
- **Smart Crosshair**: precise price and time tracking with axis labels.
- **Responsive Controls**: easy-to-use toolbar for adjusting periods, tick sizes, and active data sources.

### Data & Performance
- **Multi-Exchange Support**:
  - Binance Spot
  - Binance Futures
  - BitMEX
  - Bybit
- **Local Persistence**: built-in **IndexedDB** caching stores historical data locally for instant loads and offline capability.
- **Sync Manager**: robust background synchronization engine that backfills historical data (up to 15 years) and handles live updates.
- **High Performance**: d3-based rendering engine optimized for handling massive datasets without lag.

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Visualization**: D3.js (v7) for complex data binding and rendering.
- **State/Data**: Native React Hooks + IndexedDB (via `idb`) for client-side storage.
- **Styling**: Pure CSS (Variables + Flexbox) for a clean, dark-mode focused UI.

## 📦 Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/btc-tpo-chart.git
   cd btc-tpo-chart
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser at `http://localhost:5173`.

## 🎮 Usage Guide

- **Navigation**:
  - **Scroll**: Zoom in/out at the cursor position.
  - **Click & Drag Chart**: Pan around the view.
  - **Click & Drag Axes**: Scale the X or Y axis independently.
- **Controls**:
  - **DataSource**: Switch between different exchanges (DBs are separated automatically).
  - **Period**: Aggregate data by Daily, Weekly, Monthly, Quarterly, or Yearly profiles.
  - **Tick Size**: Adjust the granularity of the TPO blocks.
  - **L/Log**: Toggle Logarithmic scale.
  - **Candles**: Toggle the 30m candlestick overlay.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
