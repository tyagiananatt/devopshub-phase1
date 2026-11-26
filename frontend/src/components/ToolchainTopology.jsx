import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Code2, Copy, Play, RotateCcw, Terminal } from 'lucide-react';
import { TOOL_META, TOOL_ORDER } from '../data/stackMeta';

export default function ToolchainTopology({ stackData, onLogEvent, onToast }) {
  const [activeTool, setActiveTool] = useState('terraform');
  const [selectedResource, setSelectedResource] = useState(null);
  const [consoleTab, setConsoleTab] = useState('terminal'); // 'terminal' | 'config'
  const [running, setRunning] = useState(false);
  const [pipelineRunning, setPipelineRunning] = useState(false);
  const [stageStates, setStageStates] = useState({
    terraform: 'READY',
    ansible: 'READY',
    puppet: 'READY',
    nagios: 'READY'
  });
  const [logs, setLogs] = useState([]);
  const [copiedKey, setCopiedKey] = useState('');

  const meta = TOOL_META[activeTool];
  const apiTool = stackData?.tools?.[activeTool];

  const targets =
    apiTool?.resources ||
    apiTool?.managed_services ||
    apiTool?.enforced_modules ||
    apiTool?.monitored_checks ||
    Object.keys(meta.resourceDetails || {});

  useEffect(() => {
    setSelectedResource(targets[0] || null);
  }, [activeTool]);

  const runDryCheck = (toolKey = activeTool) => {
    if (running || pipelineRunning) return;
    const tMeta = TOOL_META[toolKey];
    setActiveTool(toolKey);
    setConsoleTab('terminal');
    setRunning(true);
    setStageStates((prev) => ({ ...prev, [toolKey]: 'RUNNING' }));
    setLogs([`$ ${tMeta.command}`]);
    onLogEvent?.('INFO', `${tMeta.name} dry-run initiated`);

    tMeta.dryRunLogs.forEach((line, idx) => {
      setTimeout(() => {
        setLogs((prev) => [...prev, line]);
        if (idx === tMeta.dryRunLogs.length - 1) {
          setRunning(false);
          setStageStates((prev) => ({ ...prev, [toolKey]: 'PASSED' }));
          onLogEvent?.('OK', `${tMeta.name} verification completed cleanly`);
          onToast?.(`${tMeta.name} dry-run passed`);
        }
      }, (idx + 1) * 280);
    });
  };

  const runFullPipeline = () => {
    if (running || pipelineRunning) return;
    setPipelineRunning(true);
    setConsoleTab('terminal');
    setStageStates({ terraform: 'QUEUED', ansible: 'QUEUED', puppet: 'QUEUED', nagios: 'QUEUED' });
    setLogs(['[pipeline] Starting end-to-end 4-stage verification...']);
    onLogEvent?.('INFO', 'Full 4-stage pipeline verification started');

    let delay = 250;
    TOOL_ORDER.forEach((key, sIdx) => {
      const tMeta = TOOL_META[key];
      setTimeout(() => {
        setActiveTool(key);
        setStageStates((prev) => ({ ...prev, [key]: 'RUNNING' }));
        setLogs((prev) => [...prev, `\n>>> STAGE ${tMeta.num}: ${tMeta.name.toUpperCase()} (${tMeta.stage})`, `$ ${tMeta.command}`]);
      }, delay);

      tMeta.dryRunLogs.forEach((line, lIdx) => {
        delay += 200;
        setTimeout(() => {
          setLogs((prev) => [...prev, line]);
          if (lIdx === tMeta.dryRunLogs.length - 1) {
            setStageStates((prev) => ({ ...prev, [key]: 'PASSED' }));
            if (sIdx === TOOL_ORDER.length - 1) {
              setPipelineRunning(false);
              onLogEvent?.('OK', 'Full 4-stage DevOps pipeline passed');
              onToast?.('All 4 pipeline stages passed');
            }
          }
        }, delay);
      });
      delay += 220;
    });
  };

  const copyText = (text, key) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    onToast?.('Copied to clipboard');
    setTimeout(() => setCopiedKey(''), 1500);
  };

  const resourceNote =
    (selectedResource && meta.resourceDetails?.[selectedResource]) ||
    'Click any managed resource above to inspect its role in this stage.';

  return (
    <section className="studio-card">
      <div className="studio-header">
        <div>
          <span className="section-kicker">INTERACTIVE PIPELINE STUDIO</span>
          <h2>4-Stage DevOps Lifecycle</h2>
        </div>
        <div className="studio-header-actions">
          <button
            className="primary-btn"
            onClick={runFullPipeline}
            disabled={running || pipelineRunning}
          >
            {pipelineRunning ? <RotateCcw size={14} className="spin" /> : <Play size={14} />}
            {pipelineRunning ? 'Executing Pipeline...' : 'Run Full Pipeline'}
          </button>
        </div>
      </div>

      {/* 4 Oversized Interactive Stage Cards */}
      <div className="studio-stages">
        {TOOL_ORDER.map((key) => {
          const item = TOOL_META[key];
          const isSelected = activeTool === key;
          const st = stageStates[key];
          return (
            <button
              key={key}
              className={`stage-card ${isSelected ? 'active' : ''} ${st === 'RUNNING' ? 'running' : ''}`}
              onClick={() => setActiveTool(key)}
            >
              <div className="stage-card-top">
                <span className="stage-num">{item.num}</span>
                <span className={`stage-pill ${st.toLowerCase()}`}>
                  {st === 'PASSED' && <CheckCircle2 size={11} />}
                  {st}
                </span>
              </div>
              <div className="stage-card-mid">
                <span className="stage-kicker">{item.stage}</span>
                <h3>{item.name}</h3>
                <p>{item.role}</p>
              </div>
              <div className="stage-progress-track">
                <span
                  className="stage-progress-fill"
                  style={{ width: st === 'PASSED' ? '100%' : st === 'RUNNING' ? '60%' : '20%' }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Expanded 2-Column Workbench */}
      <div className="studio-workbench">
        {/* Left: Resource Explorer */}
        <div className="studio-explorer">
          <div className="se-head">
            <span className="se-badge">
              {meta.num} / {meta.stage}
            </span>
            <h3>{meta.name} Inspector</h3>
          </div>
          <p className="se-summary">{meta.summary}</p>

          <div className="se-meta-row">
            <div>
              <span>Source File</span>
              <code>{meta.configPath}</code>
            </div>
            <div>
              <span>Target</span>
              <b>{apiTool?.provider || apiTool?.playbook || apiTool?.manifest || apiTool?.type || 'Active'}</b>
            </div>
          </div>

          <div className="se-resources">
            <span className="se-label">Managed Resources &amp; Checks (click to inspect)</span>
            <div className="se-pill-grid">
              {targets.map((t) => (
                <button
                  key={t}
                  className={`se-res-pill ${selectedResource === t ? 'active' : ''}`}
                  onClick={() => setSelectedResource(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="se-res-detail">
              <strong>{selectedResource || 'Select a resource'}</strong>
              <p>{resourceNote}</p>
            </div>
          </div>
        </div>

        {/* Right: Multi-Mode Terminal & Config Viewer */}
        <div className="studio-console">
          <div className="sc-bar">
            <div className="sc-tabs">
              <button
                className={`sc-tab ${consoleTab === 'terminal' ? 'active' : ''}`}
                onClick={() => setConsoleTab('terminal')}
              >
                <Terminal size={13} /> Live Console
              </button>
              <button
                className={`sc-tab ${consoleTab === 'config' ? 'active' : ''}`}
                onClick={() => setConsoleTab('config')}
              >
                <Code2 size={13} /> {meta.configPath}
              </button>
            </div>
            <div className="sc-actions">
              <button
                className="mini-btn"
                onClick={() => copyText(consoleTab === 'config' ? meta.configSnippet : meta.command, 'copy')}
              >
                {copiedKey === 'copy' ? <Check size={12} /> : <Copy size={12} />}
                {copiedKey === 'copy' ? 'Copied' : consoleTab === 'config' ? 'Copy File' : 'Copy CLI'}
              </button>
              <button
                className="mini-btn accent"
                onClick={() => runDryCheck(activeTool)}
                disabled={running || pipelineRunning}
              >
                {running ? <RotateCcw size={12} className="spin" /> : <Play size={12} />}
                {running ? 'Running...' : 'Run Dry-Check'}
              </button>
            </div>
          </div>

          <div className="sc-body">
            {consoleTab === 'config' ? (
              <pre className="sc-code">{meta.configSnippet}</pre>
            ) : logs.length === 0 ? (
              <div className="term-placeholder">
                <div>$ {meta.command}</div>
                <span className="term-muted">
                  # Click "Run Dry-Check" for {meta.name}, or "Run Full Pipeline" to execute all 4 stages.
                </span>
              </div>
            ) : (
              logs.map((line, i) => (
                <div
                  key={i}
                  className={`term-line ${
                    line.startsWith('$') || line.startsWith('\n>>>')
                      ? 'cmd'
                      : line.includes('ok=') || line.includes('matches state') || line.includes('No serious') || line.includes('Applied catalog')
                      ? 'ok'
                      : ''
                  }`}
                >
                  {line}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
