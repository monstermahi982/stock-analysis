import React, { useEffect, useRef, useState } from 'react';
import { createChart, AreaSeries } from 'lightweight-charts';
import { Maximize2, Calendar } from 'lucide-react';

export default function NavChart({
  navData = [],
  schemeName = '',
  height = 360
}) {
  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);

  const [activeRange, setActiveRange] = useState('1Y'); // '1M' | '6M' | '1Y' | '3Y' | '5Y' | 'ALL'
  const [hoveredNav, setHoveredNav] = useState(null);

  // Filter navData based on selected range
  const filteredData = React.useMemo(() => {
    if (!navData || !navData.length) return [];
    if (activeRange === 'ALL') return navData;

    const daysMap = {
      '1M': 30,
      '6M': 180,
      '1Y': 365,
      '3Y': 365 * 3,
      '5Y': 365 * 5
    };
    const days = daysMap[activeRange] || 365;
    const sliceCount = Math.min(navData.length, Math.ceil(days * (250 / 365))); // approx trading days
    return navData.slice(navData.length - sliceCount);
  }, [navData, activeRange]);

  useEffect(() => {
    if (!chartContainerRef.current || !filteredData.length) return;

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
        mode: 1,
        vertLine: {
          color: 'rgba(168, 85, 247, 0.4)',
          width: 1,
          style: 3,
          labelBackgroundColor: '#9333ea'
        },
        horzLine: {
          color: 'rgba(168, 85, 247, 0.4)',
          width: 1,
          style: 3,
          labelBackgroundColor: '#9333ea'
        }
      },
      rightPriceScale: {
        borderColor: 'rgba(255, 255, 255, 0.08)',
        scaleMargins: {
          top: 0.1,
          bottom: 0.15
        }
      },
      timeScale: {
        borderColor: 'rgba(255, 255, 255, 0.08)',
        timeVisible: true
      }
    });

    chartRef.current = chart;

    const options = {
      topColor: 'rgba(168, 85, 247, 0.45)',
      bottomColor: 'rgba(99, 102, 241, 0.02)',
      lineColor: '#a855f7',
      lineWidth: 2
    };

    const series = chart.addSeries ? chart.addSeries(AreaSeries, options) : chart.addAreaSeries(options);
    series.setData(filteredData);
    seriesRef.current = series;

    chart.subscribeCrosshairMove(param => {
      if (!param || !param.time || !param.seriesData) {
        setHoveredNav(null);
        return;
      }
      const data = param.seriesData.get(series);
      if (data) {
        setHoveredNav({
          time: param.time,
          nav: data.value
        });
      }
    });

    chart.timeScale().fitContent();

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
  }, [filteredData, height]);

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      {/* Chart Toolbar */}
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
        {/* Left: Hover stats */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minHeight: '26px' }}>
          <span style={{ fontWeight: '600', fontSize: '0.85rem', color: '#c084fc' }}>
            NAV Growth History
          </span>
          {hoveredNav ? (
            <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8rem', fontFamily: 'JetBrains Mono, monospace' }}>
              <span style={{ color: '#94a3b8' }}>
                Date: <strong style={{ color: '#fff' }}>{String(hoveredNav.time)}</strong>
              </span>
              <span style={{ color: '#94a3b8' }}>
                NAV: <strong style={{ color: '#a855f7' }}>₹{hoveredNav.nav?.toFixed(4)}</strong>
              </span>
            </div>
          ) : (
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
              Hover over chart to inspect historical NAV
            </span>
          )}
        </div>

        {/* Right: Time Range Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
          {['1M', '6M', '1Y', '3Y', '5Y', 'ALL'].map(range => (
            <button
              key={range}
              onClick={() => setActiveRange(range)}
              className={`btn-secondary ${activeRange === range ? 'active' : ''}`}
              style={{
                padding: '0.25rem 0.55rem',
                fontSize: '0.75rem',
                borderRadius: '6px'
              }}
            >
              {range}
            </button>
          ))}
          <button
            onClick={() => chartRef.current?.timeScale().fitContent()}
            className="btn-secondary"
            style={{ padding: '0.25rem 0.45rem', fontSize: '0.75rem' }}
            title="Fit content"
          >
            <Maximize2 size={13} />
          </button>
        </div>
      </div>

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
