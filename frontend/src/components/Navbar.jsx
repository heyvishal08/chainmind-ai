import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Search, Bell, MessageSquare, CornerDownLeft } from 'lucide-react';
import { NAV_SECTIONS } from './Sidebar';

const ALL_ITEMS = NAV_SECTIONS.flatMap((s) => s.items.map((i) => ({ ...i, group: s.group || 'General' })));

function CommandPalette({ open, onClose, onSelect, onAsk }) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setIndex(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = ALL_ITEMS.filter((i) => !q || i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q))
      .map((i) => ({ type: 'page', ...i }));
    return q ? [...pages, { type: 'ask', id: 'ask', label: `Ask Copilot: “${query.trim()}”` }] : pages;
  }, [query]);

  if (!open) return null;

  const run = (r) => {
    if (!r) return;
    if (r.type === 'ask') onAsk();
    else onSelect(r.id);
    onClose();
  };

  return (
    <div className="cmdk-overlay" onMouseDown={onClose}>
      <div className="cmdk" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Search">
        <div className="cmdk-input-row">
          <Search size={16} strokeWidth={1.75} />
          <input
            ref={inputRef}
            value={query}
            placeholder="Jump to a page or ask Copilot…"
            onChange={(e) => { setQuery(e.target.value); setIndex(0); }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(i + 1, results.length - 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)); }
              if (e.key === 'Enter') run(results[index]);
              if (e.key === 'Escape') onClose();
            }}
          />
          <kbd>Esc</kbd>
        </div>
        <div className="cmdk-list">
          {results.map((r, i) => {
            const Icon = r.icon || MessageSquare;
            return (
              <button
                key={r.id}
                className={`cmdk-item ${i === index ? 'selected' : ''}`}
                onMouseEnter={() => setIndex(i)}
                onClick={() => run(r)}
              >
                <Icon size={15} strokeWidth={1.75} />
                <span>{r.label}</span>
                {r.type === 'page' && <span className="cmdk-group">{r.group}</span>}
                {i === index && <CornerDownLeft size={13} className="cmdk-enter" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function Navbar({
  activeTab,
  onNavigate,
  onOpenCopilot,
  onOpenMobileMenu,
  pendingActionsCount = 0
}) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const current = ALL_ITEMS.find((i) => i.id === activeTab) || ALL_ITEMS[0];

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        onOpenCopilot();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onOpenCopilot]);

  const isMac = typeof navigator !== 'undefined' && /Mac/.test(navigator.platform);
  const mod = isMac ? '⌘' : 'Ctrl';

  return (
    <header className="app-topbar">
      <div className="topbar-left">
        <button className="icon-btn mobile-menu-btn" onClick={onOpenMobileMenu} aria-label="Open menu">
          <Menu size={18} />
        </button>
        <div className="topbar-breadcrumb">
          {current.group !== 'General' && <span className="crumb-root">{current.group}</span>}
          {current.group !== 'General' && <span className="crumb-sep">/</span>}
          <span className="crumb-current">{current.label}</span>
        </div>
      </div>

      <div className="topbar-right">
        <button className="search-trigger hide-sm" onClick={() => setPaletteOpen(true)}>
          <Search size={14} strokeWidth={1.75} />
          <span>Search…</span>
          <kbd>{mod} K</kbd>
        </button>

        <button
          className="icon-btn bell-btn"
          aria-label={`${pendingActionsCount} approvals waiting`}
          title={`${pendingActionsCount} approvals waiting`}
          onClick={() => onNavigate('actions')}
        >
          <Bell size={16} strokeWidth={1.75} />
          {pendingActionsCount > 0 && <span className="bell-dot" />}
        </button>

        <button id="open-copilot-drawer-btn" className="btn btn-secondary btn-sm" onClick={onOpenCopilot}>
          <MessageSquare size={14} strokeWidth={1.75} />
          <span>Ask Copilot</span>
          <kbd className="hide-sm">{mod} J</kbd>
        </button>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onSelect={onNavigate}
        onAsk={onOpenCopilot}
      />
    </header>
  );
}
