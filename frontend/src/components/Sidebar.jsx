import React from 'react';
import {
  LayoutDashboard,
  MessageSquare,
  TrendingUp,
  Boxes,
  Truck,
  Factory,
  GitBranch,
  FileText,
  CheckSquare,
  Settings,
  X
} from 'lucide-react';

export const NAV_SECTIONS = [
  {
    group: null,
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'copilot', label: 'Copilot', icon: MessageSquare }
    ]
  },
  {
    group: 'Operations',
    items: [
      { id: 'forecasting', label: 'Demand forecast', icon: TrendingUp },
      { id: 'inventory', label: 'Inventory', icon: Boxes },
      { id: 'logistics', label: 'Shipments', icon: Truck },
      { id: 'suppliers', label: 'Suppliers', icon: Factory }
    ]
  },
  {
    group: 'Planning',
    items: [
      { id: 'optimization', label: 'Scenario planner', icon: GitBranch },
      { id: 'knowledge', label: 'Contracts & SOPs', icon: FileText },
      { id: 'actions', label: 'Approvals', icon: CheckSquare }
    ]
  }
];

export function LogoMark({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#18181B" />
      <path d="M9.5 8.5H8a3.5 3.5 0 0 0 0 7h1.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <path d="M14.5 8.5H16a3.5 3.5 0 0 1 0 7h-1.5" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" />
      <path d="M9.5 12h5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  pendingActionsCount = 0,
  mobileOpen = false,
  onCloseMobile
}) {
  const handleSelect = (id) => {
    setActiveTab(id);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onCloseMobile} />}
      <aside className={`app-sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-brand-row">
          <button className="sidebar-brand" onClick={() => handleSelect('overview')}>
            <LogoMark />
            <span className="sidebar-brand-name">ChainMind</span>
          </button>
          {mobileOpen && (
            <button className="btn-icon-close sidebar-mobile-close" onClick={onCloseMobile} aria-label="Close navigation">
              <X size={16} />
            </button>
          )}
        </div>

        <div className="sidebar-workspace">
          <span className="ws-avatar">IN</span>
          <div className="ws-text">
            <span className="ws-name">India network</span>
            <span className="ws-meta">4 hubs · 30 SKUs</span>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_SECTIONS.map((sec, si) => (
            <div key={sec.group || si} className="sidebar-group">
              {sec.group && <span className="sidebar-group-label">{sec.group}</span>}
              {sec.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const badge = item.id === 'actions' && pendingActionsCount > 0 ? pendingActionsCount : null;
                return (
                  <button
                    key={item.id}
                    id={`nav-btn-${item.id}`}
                    className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleSelect(item.id)}
                  >
                    <Icon size={16} strokeWidth={1.75} className="sidebar-nav-icon" />
                    <span className="sidebar-nav-label">{item.label}</span>
                    {badge && <span className="sidebar-nav-badge">{badge}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <span className="user-avatar">OM</span>
            <div className="user-text">
              <span className="user-name">Ops Manager</span>
              <span className="user-role">Demo account</span>
            </div>
            <button className="icon-btn" aria-label="Settings" title="Settings">
              <Settings size={15} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
