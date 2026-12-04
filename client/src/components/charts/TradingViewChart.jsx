import React, { useEffect, useRef, useState } from 'react';
import { createChart, CandlestickSeries, AreaSeries, HistogramSeries, LineSeries } from 'lightweight-charts';
import { BarChart3, LineChart, Maximize2 } from 'lucide-react';

const INTRADAY_INTERVALS = new Set(['1m', '2m', '5m', '15m', '30m', '60m', '1h', '90m']);

const INTERVAL_OPTIONS = [
  { label: '5m', interval: '5m', range: '5d' },
  { label: '15m', interval: '15m', range: '1mo' },
  { label: '1h', interval: '1h', range: '3mo' },
  { label: '1d', interval: '1d', range: '1y' },
  { label: '1wk', interval: '1wk', range: '2y' }
];

function formatHoverTime(time) {
  if (typeof time === 'number') {
    const d = new Date(time * 1000);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const min = String(d.getUTCMinutes()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
  }
  if (time && typeof time === 'object' && 'year' in time) {
    const mm = String(time.month).padStart(2, '0');
    const dd = String(time.day).padStart(2, '0');
    return `${time.year}-${mm}-${dd}`;
  }
  return String(time || '');
}

export default function TradingViewChart({
  candlestickData = [],
  lineData = [],
  volumeData = [],
  symbol = '',
  interval = '1d',
  onIntervalChange,
  height = 420
}) {
  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const mainSeriesRef = useRef(null);
  const volumeSeriesRef = useRef(null);

  const [chartType, setChartType] = useState('candlestick'); // 'candlestick' | 'line'
  const [showCloseLine, setShowCloseLine] = useState(false);
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const isIntraday = INTRADAY_INTERVALS.has(interval);

  useEffect(() => {
    if (!chartContainerRef.current || !candlestickData.length) return;

    // Create Chart Instance
    const chart = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height: height,
      layout: {
        background: { color: '#090d16' },
        textColor: '#94a3b8',
        fontSize: 12,
        fontFamily: 'Inter, sans-serif'
      },
      grid: {
        vertLines: { color: 'rgba(255, 255, 255, 0.04)' },
        horzLines: { color: 'rgba(255, 255, 255, 0.04)' }
      },
      crosshair: {
        mode: 1, // Normal crosshair
        vertLine: {
          color: 'rgba(56, 189, 248, 0.4)',
          width: 1,
          style: 3,
          labelBackgroundColor: '#0284c7'
        },
        horzLine: {
          color: 'rgba(56, 189, 248, 0.4)',
          width: 1,
          style: 3,
          labelBackgroundColor: '#0284c7'
        }
      },
      rightPriceScale: {
        borderColor: 'rgba(255, 255, 255, 0.08)',
        scaleMargins: {
          top: 0.1,
          bottom: 0.2
        }
      },
      timeScale: {
        borderColor: 'rgba(255, 255, 255, 0.08)',
        timeVisible: isIntraday,
        secondsVisible: false
      }
    });

    chartRef.current = chart;

    // 1. Add Main Series (Candlestick or Area)
    let series;
    if (chartType === 'candlestick') {
      const options = {
        upColor: '#10b981',
        downColor: '#f43f5e',
        borderUpColor: '#10b981',
        borderDownColor: '#f43f5e',
        wickUpColor: '#10b981',
        wickDownColor: '#f43f5e'
      };
      series = chart.addSeries ? chart.addSeries(CandlestickSeries, options) : chart.addCandlestickSeries(options);
      series.setData(candlestickData);

      // Optional close-price line overlay on candlestick chart
      if (showCloseLine) {
        const overlayOptions = {
          color: '#38bdf8',
          lineWidth: 2,
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false
        };
        const overlaySeries = chart.addSeries ? chart.addSeries(LineSeries, overlayOptions) : chart.addLineSeries(overlayOptions);
        overlaySeries.setData(lineData.length ? lineData : candlestickData.map(c => ({ time: c.time, value: c.close })));
      }
    } else {
      const options = {
        topColor: 'rgba(56, 189, 248, 0.45)',
        bottomColor: 'rgba(56, 189, 248, 0.02)',
        lineColor: '#38bdf8',
        lineWidth: 2
      };
      series = chart.addSeries ? chart.addSeries(AreaSeries, options) : chart.addAreaSeries(options);
      series.setData(lineData.length ? lineData : candlestickData.map(c => ({ time: c.time, value: c.close })));
    }
    mainSeriesRef.current = series;

    // 2. Add Volume Histogram at the bottom
    if (volumeData && volumeData.length > 0) {
      const volOptions = {
        priceFormat: {
          type: 'volume'
        },
        priceScaleId: 'volume_scale'
      };
      const volSeries = chart.addSeries ? chart.addSeries(HistogramSeries, volOptions) : chart.addHistogramSeries(volOptions);
      chart.priceScale('volume_scale').applyOptions({
        scaleMargins: {
          top: 0.75, // Keeps volume in the bottom 25% of chart
          bottom: 0
        }
      });
      volSeries.setData(volumeData);
      volumeSeriesRef.current = volSeries;
    }

    // 3. Crosshair hover listener for custom floating metrics
    chart.subscribeCrosshairMove(param => {
      if (!param || !param.time || !param.seriesData) {
        setHoveredPoint(null);
        return;
      }
      const data = param.seriesData.get(series);
      if (data) {
        setHoveredPoint({
          time: param.time,
          ...data
        });
      }
    });

    chart.timeScale().fitContent();

    // 4. Handle dynamic window resizing
    const handleResize = () => {
      if (chartContainerRef.current && chart) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [candlestickData, lineData, volumeData, chartType, showCloseLine, isIntraday, height]);

  const fitChart = () => {
    if (chartRef.current) {
      chartRef.current.timeScale().fitContent();
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      {/* Chart Control Toolbar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.6rem 1rem',
        background: 'rgba(10, 14, 23, 0.9)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        borderTopLeftRadius: '12px',
        borderTopRightRadius: '12px'
      }}>
        {/* Left: Ticker & Live Hover Stats */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minHeight: '26px', flexWrap: 'wrap' }}>
          <span style={{ fontWeight: '700', fontSize: '0.9rem', color: '#38bdf8', fontFamily: 'JetBrains Mono, monospace' }}>
            {symbol}
          </span>
          <span style={{
            fontSize: '0.7rem',
            fontWeight: '700',
            color: '#c084fc',
            background: 'rgba(168, 85, 247, 0.15)',
            border: '1px solid rgba(168, 85, 247, 0.3)',
            padding: '0.12rem 0.45rem',
            borderRadius: '4px',
            fontFamily: 'JetBrains Mono, monospace'
          }}>
            {interval} candle
          </span>

          {hoveredPoint ? (
            <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem', fontFamily: 'JetBrains Mono, monospace', flexWrap: 'wrap' }}>
              <span style={{ color: '#94a3b8' }}>
                {isIntraday ? 'Time' : 'Date'}: <strong style={{ color: '#fff' }}>{formatHoverTime(hoveredPoint.time)}</strong>
              </span>
              {hoveredPoint.open !== undefined ? (
                <>
                  <span style={{ color: '#94a3b8' }}>
                    O: <strong style={{ color: '#fff' }}>₹{hoveredPoint.open}</strong>
                  </span>
                  <span style={{ color: '#94a3b8' }}>
                    H: <strong style={{ color: '#10b981' }}>₹{hoveredPoint.high}</strong>
                  </span>
                  <span style={{ color: '#94a3b8' }}>
                    L: <strong style={{ color: '#f43f5e' }}>₹{hoveredPoint.low}</strong>
                  </span>
                  <span style={{ color: '#94a3b8' }}>
                    C: <strong style={{ color: '#fff' }}>₹{hoveredPoint.close}</strong>
                  </span>
                </>
              ) : (
                <span style={{ color: '#94a3b8' }}>
                  Price: <strong style={{ color: '#fff' }}>₹{hoveredPoint.value}</strong>
                </span>
              )}
            </div>
          ) : (
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
              Hover over chart to inspect {interval} candles
            </span>
          )}
        </div>

        {/* Right: Interval Selector, Line Overlay Checkbox, Chart Type & Reset */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          {onIntervalChange && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', marginRight: '0.35rem', paddingRight: '0.45rem', borderRight: '1px solid rgba(255, 255, 255, 0.1)' }}>
              {INTERVAL_OPTIONS.map(opt => (
                <button
                  key={opt.interval}
                  onClick={() => onIntervalChange(opt.interval, opt.range)}
                  className={`btn-secondary ${interval === opt.interval ? 'active' : ''}`}
                  style={{ padding: '0.3rem 0.5rem', fontSize: '0.75rem', fontFamily: 'JetBrains Mono, monospace' }}
                  title={`Switch to ${opt.label} candles`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {chartType === 'candlestick' && (
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.78rem',
                color: showCloseLine ? '#38bdf8' : '#cbd5e1',
                cursor: 'pointer',
                padding: '0.3rem 0.55rem',
                borderRadius: '6px',
                background: showCloseLine ? 'rgba(56, 189, 248, 0.12)' : 'rgba(255, 255, 255, 0.04)',
                border: `1px solid ${showCloseLine ? 'rgba(56, 189, 248, 0.35)' : 'rgba(255, 255, 255, 0.1)'}`
              }}
              title="Overlay close-price line on candlestick chart"
            >
              <input
                type="checkbox"
                checked={showCloseLine}
                onChange={(e) => setShowCloseLine(e.target.checked)}
                style={{ accentColor: '#38bdf8', cursor: 'pointer' }}
              />
              Close Line
            </label>
          )}

          <button
            onClick={() => setChartType('candlestick')}
            className={`btn-secondary ${chartType === 'candlestick' ? 'active' : ''}`}
            style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
            title="Candlestick Chart"
          >
            <BarChart3 size={14} /> Candlestick
          </button>
          <button
            onClick={() => setChartType('line')}
            className={`btn-secondary ${chartType === 'line' ? 'active' : ''}`}
            style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
            title="Area Line Chart"
          >
            <LineChart size={14} /> Area
          </button>
          <button
            onClick={fitChart}
            className="btn-secondary"
            style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
            title="Fit to Full Window"
          >
            <Maximize2 size={14} />
          </button>
        </div>
      </div>

      {/* Canvas Container */}
      <div
        ref={chartContainerRef}
        style={{
          width: '100%',
          height: `${height}px`,
          borderBottomLeftRadius: '12px',
          borderBottomRightRadius: '12px',
          overflow: 'hidden'
        }}
      />
    </div>
  );
}
