import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import './Layout.css';

const NAV_ITEMS = [
  { path: '/', icon: '⬆️', label: 'Upload Resume', exact: true },
  { path: '/dashboard', icon: '📊', label: 'Dashboard' },
  { path: '/analysis', icon: '🔍', label: 'Resume Analysis' },
  { path: '/job-preferences', icon: '⚙️', label: 'Job Preferences' },
  { path: '/jobs', icon: '💼', label: 'Job Matches' },
  { path: '/saved-jobs', icon: '🔖', label: 'Saved Jobs' },
  { path: '/interview', icon: '🎤', label: 'Mock Interview' },
  { path: '/progress', icon: '📈', label: 'Career Progress' },
];

export default function Layout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const { addToast } = useApp();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/auth');
    } catch {
      addToast('Failed to logout', 'error');
    }
  };

  const displayName = user?.displayName || user?.email?.split('@')[0] || 'User';
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <div className="app-layout">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''} ${mobileOpen ? 'sidebar--mobile-open' : ''}`}>
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <path d="M14 2L25 8V20L14 26L3 20V8L14 2Z" fill="url(#logoGrad)" />
              <path d="M9 14L12.5 17.5L19 11" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <defs>
                <linearGradient id="logoGrad" x1="3" y1="2" x2="25" y2="26" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#7c6fff"/>
                  <stop offset="1" stopColor="#00d4aa"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          {!collapsed && <span className="sidebar-logo-text">CareerAI</span>}
          <button
            className="sidebar-collapse-btn"
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Toggle sidebar"
            id="sidebar-collapse-btn"
          >
            {collapsed ? '→' : '←'}
          </button>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.exact}
              className={({ isActive }) =>
                `sidebar-nav-item ${isActive ? 'sidebar-nav-item--active' : ''}`
              }
              onClick={() => setMobileOpen(false)}
              title={collapsed ? item.label : ''}
            >
              <span className="sidebar-nav-icon">{item.icon}</span>
              {!collapsed && <span className="sidebar-nav-label">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Bottom: Profile + Logout */}
        <div className="sidebar-footer">
          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `sidebar-profile ${isActive ? 'sidebar-nav-item--active' : ''}`
            }
            onClick={() => setMobileOpen(false)}
          >
            <div className="sidebar-avatar">{initials}</div>
            {!collapsed && (
              <div className="sidebar-profile-info">
                <div className="sidebar-profile-name">{displayName}</div>
                <div className="sidebar-profile-email">{user?.email}</div>
              </div>
            )}
          </NavLink>
          <button
            className="sidebar-logout-btn"
            onClick={handleLogout}
            title="Logout"
            id="sidebar-logout-btn"
          >
            🚪
          </button>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="mobile-header">
        <button
          className="mobile-menu-btn"
          onClick={() => setMobileOpen(!mobileOpen)}
          id="mobile-menu-btn"
        >
          ☰
        </button>
        <div className="mobile-logo">
          <span>CareerAI</span>
        </div>
        <NavLink to="/profile" className="mobile-avatar">{initials}</NavLink>
      </header>

      {/* Main content */}
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
