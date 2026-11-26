import { useState } from 'react';
import { Activity, Clock3, Copy, Cpu, Gauge, HardDrive, RefreshCw } from 'lucide-react';

export default function TelemetryShowcase({
  metrics,
  cpuStats,
  memStats,
  cpuHistory,
  uptimeTick,
  servicesCount,
  lastUpdated,
  formatBytes,
  formatDuration,
  onRefresh,
  isRefreshing,
  onToast
}) {
  const [focusMetric, setFocusMetric] = useState('cpu'); // 'cpu' | 'memory'
  const [hoveredSegment, setHoveredSegment] = useState(null);

  const activePercent = focusMetric === 'cpu' ? metrics.cpuPercent : metrics.memoryPercent;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (Math.max(0, Math.min(100, activePercent)) / 100) * circumference;

  const memSegments = 12;
  const filledSegments = Math.round((metrics.memoryPercent / 100) * memSegments);

  const pulseBars = cpuHistory.slice(-16);

  return (
    <section className="telemetry-bento">
      {/* Left Large Interactive Radial Gauge Card */}
      <div className="bento-gauge-card">
        <div className="bento-card-top">
          <div>
            <span className="section-kicker">LIVE HOST COMPUTE</span>
            <h3>Resource Gauge</h3>
          </div>
          <div className="seg-group">
            <button
              className={`seg-btn ${focusMetric === 'cpu' ? 'active' : ''}`}
              onClick={() => setFocusMetric('cpu')}
            >
              CPU
            </button>
            <button
              className={`seg-btn ${focusMetric === 'memory' ? 'active' : ''}`}
              onClick={() => setFocusMetric('memory')}
            >
              MEMORY
            </button>
          </div>
        </div>

        <div className="gauge-body">
          <div className="radial-wrap">
            <svg viewBox="0 0 148 148" className="radial-svg">
              <circle cx="74" cy="74" r={radius} className="radial-track" />
              <circle
                cx="74"
                cy="74"
                r={radius}
                className="radial-fill"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="radial-center">
              <strong>{activePercent}%</strong>
              <span>{focusMetric === 'cpu' ? 'CPU LOAD' : 'RAM USED'}</span>
            </div>
          </div>

          <div className="gauge-stats-col">
            <div className="g-stat-item">
              <span>{focusMetric === 'cpu' ? 'Peak Recorded' : 'Allocated RAM'}</span>
              <b>
                {focusMetric === 'cpu'
                  ? `${cpuStats.max}%`
                  : `${formatBytes(metrics.memoryUsedBytes)} / ${formatBytes(metrics.memoryTotalBytes)}`}
              </b>
            </div>
            <div className="g-stat-item">
              <span>{focusMetric === 'cpu' ? 'Rolling Average' : 'Average Usage'}</span>
              <b>{focusMetric === 'cpu' ? `${cpuStats.avg}%` : `${memStats.avg}%`}</b>
            </div>
            <div className="g-stat-item">
              <span>Status Threshold</span>
              <b>{activePercent > 80 ? 'ELEVATED (>80%)' : 'NOMINAL (<80%)'}</b>
            </div>
            <button className="mini-btn full" onClick={onRefresh}>
              <RefreshCw size={12} className={isRefreshing ? 'spin' : ''} /> Sample Now
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: 2 Stacked Oversized Interactive Cards */}
      <div className="bento-right-stack">
        {/* Memory Segmented Matrix Card */}
        <div className="bento-wide-card">
          <div className="bento-wide-head">
            <div className="bw-title">
              <span className="kpi-icon">
                <Gauge size={16} />
              </span>
              <div>
                <span className="section-kicker">MEMORY ALLOCATION</span>
                <h4>
                  {formatBytes(metrics.memoryUsedBytes)} <small>of {formatBytes(metrics.memoryTotalBytes)} total</small>
                </h4>
              </div>
            </div>
            <span className="bw-big-pct">{metrics.memoryPercent}%</span>
          </div>

          <div className="mem-segments" onMouseLeave={() => setHoveredSegment(null)}>
            {Array.from({ length: memSegments }).map((_, idx) => {
              const isFilled = idx < filledSegments;
              const segPct = Math.round(((idx + 1) / memSegments) * 100);
              return (
                <div
                  key={idx}
                  className={`mem-block ${isFilled ? 'filled' : ''}`}
                  onMouseEnter={() => setHoveredSegment(segPct)}
                  title={`~${segPct}% capacity`}
                />
              );
            })}
          </div>
          <div className="bento-wide-foot">
            <span>
              {hoveredSegment !== null
                ? `Segment marker: ~${hoveredSegment}% capacity`
                : `Free memory: ${formatBytes(Math.max(0, metrics.memoryTotalBytes - metrics.memoryUsedBytes))}`}
            </span>
            <span>Peak {memStats.max}% · Min {memStats.min}%</span>
          </div>
        </div>

        {/* Uptime & Host Heartbeat Card */}
        <div className="bento-split-row">
          <div className="bento-sub-card">
            <div className="sub-card-top">
              <span className="kpi-icon">
                <Clock3 size={15} />
              </span>
              <span className="kpi-label">SYSTEM UPTIME</span>
              <span className="kpi-badge">LIVE</span>
            </div>
            <div className="sub-big-time">{formatDuration(metrics.systemUptimeSeconds + uptimeTick)}</div>
            <button
              className="host-copy-btn"
              onClick={() => {
                navigator.clipboard?.writeText(metrics.hostname);
                onToast?.(`Copied hostname: ${metrics.hostname}`);
              }}
              title="Copy hostname"
            >
              <span>Host: {metrics.hostname}</span>
              <Copy size={11} />
            </button>
          </div>

          <div className="bento-sub-card">
            <div className="sub-card-top">
              <span className="kpi-icon">
                <HardDrive size={15} />
              </span>
              <span className="kpi-label">API PROCESS &amp; PULSE</span>
              <span className="kpi-badge">{servicesCount} SVCS</span>
            </div>
            <div className="sub-big-time">{formatDuration(metrics.appUptimeSeconds + uptimeTick)}</div>
            <div className="pulse-strip" title="Recent CPU sample pulse">
              {pulseBars.length ? (
                pulseBars.map((p, i) => (
                  <span
                    key={i}
                    className="pulse-bar"
                    style={{ height: `${Math.max(22, Math.min(100, p.value))}%` }}
                    title={`${p.value}% at ${p.time}`}
                  />
                ))
              ) : (
                <span className="pulse-empty">
                  <Activity size={12} /> {lastUpdated ? `Sampled ${lastUpdated.toLocaleTimeString()}` : 'Collecting samples...'}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
