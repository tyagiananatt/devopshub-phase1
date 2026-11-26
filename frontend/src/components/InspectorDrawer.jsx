import { Check, Copy, Play, Shield, Terminal, X } from 'lucide-react';
import { useState } from 'react';

export default function InspectorDrawer({ item, onClose, onVerify, onCopy }) {
  const [copied, setCopied] = useState(false);

  if (!item) return null;

  const handleCopy = (text) => {
    navigator.clipboard?.writeText(text);
    setCopied(true);
    onCopy?.(text);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()} aria-label="Resource Inspector">
        <div className="drawer-header">
          <div>
            <span className="drawer-eyebrow">{item.kind?.toUpperCase() || 'RESOURCE INSPECTOR'}</span>
            <h3>{item.title}</h3>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close inspector">
            <X size={16} />
          </button>
        </div>

        <div className="drawer-body">
          <div className="drawer-status-row">
            <span className="status-badge online">
              <i /> {item.status || 'ACTIVE'}
            </span>
            {item.subtitle && <span className="drawer-sub">{item.subtitle}</span>}
          </div>

          {item.description && <p className="drawer-desc">{item.description}</p>}

          {item.fields && (
            <div className="drawer-kv-grid">
              {item.fields.map((f) => (
                <div className="drawer-kv" key={f.label}>
                  <span>{f.label}</span>
                  <b>{f.value}</b>
                </div>
              ))}
            </div>
          )}

          {item.command && (
            <div className="drawer-cli-box">
              <div className="drawer-cli-head">
                <span>
                  <Terminal size={13} /> CLI Reference
                </span>
                <button className="mini-btn" onClick={() => handleCopy(item.command)}>
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <code>$ {item.command}</code>
            </div>
          )}

          {item.tags && item.tags.length > 0 && (
            <div className="drawer-tags">
              <span className="drawer-tags-label">
                <Shield size={12} /> Managed Targets
              </span>
              <div className="tag-wrap">
                {item.tags.map((t) => (
                  <span className="mono-tag" key={t}>
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="drawer-footer">
          {onVerify && (
            <button
              className="primary-btn"
              onClick={() => {
                onVerify(item);
              }}
            >
              <Play size={14} /> Run Live Verification
            </button>
          )}
          <button className="ghost-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </aside>
    </div>
  );
}
