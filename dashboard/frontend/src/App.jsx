//dashboard/frontend/src/App.jsx

import React, { useEffect, useMemo, useState } from "react";
import { api } from "./api";

const defaultRotation = {
  enabled: false,
  intervalMs: 15000,
  items: [
    { scene: "single", symbol: "BTCUSDT" },
    { scene: "single", symbol: "ETHUSDT" },
    {
      scene: "multi",
      symbols: ["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT"],
      gridCols: 2,
      gridRows: 2,
    },
    {
      scene: "watchlist",
      symbols: ["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT", "XRPUSDT"],
    },
  ],
};

function toCsv(arr) {
  return Array.isArray(arr) ? arr.join(",") : "";
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [markets, setMarkets] = useState([]);
  const [presets, setPresets] = useState([]);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    market: "crypto",
    scene: "single",
    symbol: "BTCUSDT",
    symbols: "BTCUSDT,ETHUSDT,BNBUSDT,SOLUSDT",
    interval: "5m",
    limit: 120,
    fps: 1,
    width: 1920,
    height: 1080,
    theme: "dark",
    dryRun: true,
    gridCols: 2,
    gridRows: 2,
    rotationEnabled: true,
    rotationIntervalMs: 15000,
    rotationJson: JSON.stringify(defaultRotation, null, 2),
    presetName: "my-default",
  });

  async function loadAll() {
    try {
      setError("");
      const [dash, stream, presetList, marketList] = await Promise.all([
        api.dashboardState(),
        api.streamStatus(),
        api.presetsList(),
        api.marketsList(),
      ]);

      setDashboard(dash.data);
      setStatus(stream.data);
      setPresets(presetList.data);
      setMarkets(marketList.data);

      if (dash.data?.scene) {
        setForm((prev) => ({
          ...prev,
          market: dash.data.market || prev.market,
          scene: dash.data.scene,
          symbols: toCsv(dash.data.symbols || []),
        }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    const t = setInterval(loadAll, 5000);
    return () => clearInterval(t);
  }, []);

  const parsedSymbols = useMemo(() => {
    return form.symbols
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
  }, [form.symbols]);

  const parsedRotation = useMemo(() => {
    try {
      const parsed = JSON.parse(form.rotationJson || "{}");
      return {
        enabled: Boolean(form.rotationEnabled),
        intervalMs: Number(form.rotationIntervalMs || 15000),
        items: Array.isArray(parsed.items) ? parsed.items : [],
      };
    } catch {
      return {
        enabled: Boolean(form.rotationEnabled),
        intervalMs: Number(form.rotationIntervalMs || 15000),
        items: [],
      };
    }
  }, [form.rotationEnabled, form.rotationIntervalMs, form.rotationJson]);

  function patch(next) {
    setForm((prev) => ({ ...prev, ...next }));
  }

  async function startStream(dryRunOverride = form.dryRun) {
    setError("");
    const payload = {
      market: form.market,
      scene: form.scene,
      symbol: parsedSymbols[0] || form.symbol,
      symbols: parsedSymbols,
      interval: form.interval,
      limit: Number(form.limit),
      fps: Number(form.fps),
      width: Number(form.width),
      height: Number(form.height),
      theme: form.theme,
      dryRun: dryRunOverride,
      gridCols: Number(form.gridCols),
      gridRows: Number(form.gridRows),
      rotation: parsedRotation,
    };

    await api.streamStart(payload);
    await loadAll();
  }

  async function updateStream() {
    setError("");
    const payload = {
      market: form.market,
      scene: form.scene,
      symbol: parsedSymbols[0] || form.symbol,
      symbols: parsedSymbols,
      interval: form.interval,
      limit: Number(form.limit),
      fps: Number(form.fps),
      width: Number(form.width),
      height: Number(form.height),
      theme: form.theme,
      dryRun: form.dryRun,
      gridCols: Number(form.gridCols),
      gridRows: Number(form.gridRows),
      rotation: parsedRotation,
    };

    await api.streamUpdate(payload);
    await loadAll();
  }

  async function stopStream() {
    setError("");
    await api.streamStop();
    await loadAll();
  }

  async function savePreset() {
    setError("");
    const payload = {
      market: form.market,
      scene: form.scene,
      symbol: parsedSymbols[0] || form.symbol,
      symbols: parsedSymbols,
      interval: form.interval,
      limit: Number(form.limit),
      fps: Number(form.fps),
      width: Number(form.width),
      height: Number(form.height),
      theme: form.theme,
      dryRun: form.dryRun,
      gridCols: Number(form.gridCols),
      gridRows: Number(form.gridRows),
      rotation: parsedRotation,
    };

    await api.presetsSave(form.presetName, payload);
    await loadAll();
  }

  async function loadPreset(preset) {
    const payload = preset.payload || {};
    setForm((prev) => ({
      ...prev,
      market: payload.market || prev.market,
      scene: payload.scene || prev.scene,
      symbol: payload.symbol || prev.symbol,
      symbols: Array.isArray(payload.symbols)
        ? payload.symbols.join(",")
        : prev.symbols,
      interval: payload.interval || prev.interval,
      limit: payload.limit || prev.limit,
      fps: payload.fps || prev.fps,
      width: payload.width || prev.width,
      height: payload.height || prev.height,
      theme: payload.theme || prev.theme,
      dryRun:
        typeof payload.dryRun === "boolean" ? payload.dryRun : prev.dryRun,
      gridCols: payload.gridCols || prev.gridCols,
      gridRows: payload.gridRows || prev.gridRows,
      rotationJson: JSON.stringify(
        payload.rotation || defaultRotation,
        null,
        2,
      ),
      rotationEnabled: Boolean(payload.rotation?.enabled),
      rotationIntervalMs:
        payload.rotation?.intervalMs || prev.rotationIntervalMs,
      presetName: preset.name,
    }));
  }

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>YT Chart System</h1>
          <p>
            Operator dashboard for stream control, presets, and scene rotation.
          </p>
        </div>
        <div className="pill">
          {status?.running ? "STREAM ON" : "STREAM OFF"}
        </div>
      </header>

      {error ? <div className="error">{error}</div> : null}

      <section className="grid two">
        <div className="card">
          <h2>Stream Control</h2>

          <div className="field-grid">
            <label>
              Market
              <select
                value={form.market}
                onChange={(e) => patch({ market: e.target.value })}
              >
                {markets.length ? (
                  markets.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label} ({m.status})
                    </option>
                  ))
                ) : (
                  <>
                    <option value="crypto">Crypto</option>
                    <option value="forex">Forex</option>
                    <option value="stock">Stock</option>
                    <option value="mcx">MCX</option>
                  </>
                )}
              </select>
            </label>

            <label>
              Scene
              <select
                value={form.scene}
                onChange={(e) => patch({ scene: e.target.value })}
              >
                <option value="single">Single</option>
                <option value="multi">Multi</option>
                <option value="watchlist">Watchlist</option>
                <option value="overview">Overview</option>
              </select>
            </label>

            <label>
              Primary Symbol
              <input
                value={form.symbol}
                onChange={(e) =>
                  patch({ symbol: e.target.value.toUpperCase() })
                }
              />
            </label>

            <label>
              Symbols CSV
              <input
                value={form.symbols}
                onChange={(e) => patch({ symbols: e.target.value })}
              />
            </label>

            <label>
              Interval
              <select
                value={form.interval}
                onChange={(e) => patch({ interval: e.target.value })}
              >
                <option value="1m">1m</option>
                <option value="3m">3m</option>
                <option value="5m">5m</option>
                <option value="15m">15m</option>
                <option value="1h">1h</option>
              </select>
            </label>

            <label>
              FPS
              <input
                type="number"
                value={form.fps}
                onChange={(e) => patch({ fps: Number(e.target.value) })}
                min="1"
                step="1"
              />
            </label>

            <label>
              Width
              <input
                type="number"
                value={form.width}
                onChange={(e) => patch({ width: Number(e.target.value) })}
                min="640"
                step="10"
              />
            </label>

            <label>
              Height
              <input
                type="number"
                value={form.height}
                onChange={(e) => patch({ height: Number(e.target.value) })}
                min="360"
                step="10"
              />
            </label>

            <label>
              Theme
              <select
                value={form.theme}
                onChange={(e) => patch({ theme: e.target.value })}
              >
                <option value="dark">Dark</option>
                <option value="light">Light</option>
              </select>
            </label>

            <label>
              Grid Cols
              <input
                type="number"
                value={form.gridCols}
                onChange={(e) => patch({ gridCols: Number(e.target.value) })}
                min="1"
                step="1"
              />
            </label>

            <label>
              Grid Rows
              <input
                type="number"
                value={form.gridRows}
                onChange={(e) => patch({ gridRows: Number(e.target.value) })}
                min="1"
                step="1"
              />
            </label>

            <label className="checkbox">
              <input
                type="checkbox"
                checked={form.dryRun}
                onChange={(e) => patch({ dryRun: e.target.checked })}
              />
              Dry Run
            </label>
          </div>

          <div className="actions">
            <button onClick={() => startStream(true)}>Start Dry Run</button>
            <button className="secondary" onClick={() => startStream(false)}>
              Start Live
            </button>
            <button className="ghost" onClick={updateStream}>
              Update
            </button>
            <button className="danger" onClick={stopStream}>
              Stop
            </button>
          </div>
        </div>

        <div className="card">
          <h2>Rotation + Preset</h2>

          <label>
            Preset Name
            <input
              value={form.presetName}
              onChange={(e) => patch({ presetName: e.target.value })}
            />
          </label>

          <div className="row">
            <label className="checkbox">
              <input
                type="checkbox"
                checked={form.rotationEnabled}
                onChange={(e) => patch({ rotationEnabled: e.target.checked })}
              />
              Enable Rotation
            </label>

            <label>
              Rotation Interval (ms)
              <input
                type="number"
                value={form.rotationIntervalMs}
                onChange={(e) =>
                  patch({ rotationIntervalMs: Number(e.target.value) })
                }
                min="1000"
                step="1000"
              />
            </label>
          </div>

          <label>
            Rotation JSON
            <textarea
              rows="12"
              value={form.rotationJson}
              onChange={(e) => patch({ rotationJson: e.target.value })}
            />
          </label>

          <div className="actions">
            <button onClick={savePreset}>Save Preset</button>
          </div>

          <h3>Saved Presets</h3>
          <div className="preset-list">
            {presets.map((p) => (
              <button
                key={p.name}
                className="preset-item"
                onClick={() => loadPreset(p)}
              >
                <strong>{p.name}</strong>
                <span>
                  {p.payload.scene} • {p.payload.market || "crypto"}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="grid three">
        <div className="card">
          <h2>Stream Status</h2>
          <pre>{JSON.stringify(status, null, 2)}</pre>
        </div>

        <div className="card">
          <h2>Dashboard State</h2>
          <pre>
            {loading ? "Loading..." : JSON.stringify(dashboard, null, 2)}
          </pre>
        </div>

        <div className="card">
          <h2>Markets</h2>
          <pre>{JSON.stringify(markets, null, 2)}</pre>
        </div>
      </section>
    </div>
  );
}
