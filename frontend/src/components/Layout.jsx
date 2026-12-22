import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Header,
  HeaderGlobalAction,
  HeaderName,
  SkipToContent,
  Button,
  Search,
} from '@carbon/react';
import { Download, Home, List, Login, Logout, Play, Search as SearchIcon, User, WifiOff } from '@carbon/icons-react';
import { useAuth } from '../AuthContext';
import ContextMenu from './ContextMenu';
import packageJson from '../../package.json';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [online, setOnline] = useState(navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine);
    const captureInstall = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    window.addEventListener('beforeinstallprompt', captureInstall);
    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
      window.removeEventListener('beforeinstallprompt', captureInstall);
    };
  }, []);

  useEffect(() => {
    if (location.pathname === '/curriculum' || location.pathname === '/search') {
      setSearchQuery(new URLSearchParams(location.search).get('q') || '');
    }
  }, [location.pathname, location.search]);

  const updateSearch = (event) => {
    const value = event.target.value;
    setSearchQuery(value);
    navigate(value ? `/search?q=${encodeURIComponent(value)}` : '/search', { replace: true });
  };

  const openSearch = () => {
    navigate('/search');
    window.setTimeout(() => document.getElementById('lesson-search')?.focus(), 150);
  };

  const install = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  const signOut = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="app-shell">
      <SkipToContent skipText="Skip to content" />
      <Header aria-label="Study Maths" className="app-header">
        <HeaderName href="/" prefix="SCSA">Maths Methods</HeaderName>
        <nav className="app-nav" aria-label="Main navigation">
          <Link to="/curriculum">Lessons</Link>
          <Link to="/continue">Continue</Link>
          <Link to="/curriculum?year=11">Year 11</Link>
          <Link to="/curriculum?year=12">Year 12</Link>
        </nav>
        <Search
          className="header-search"
          aria-label="Header lesson search"
          labelText="Header lesson search"
          placeholder="Search"
          size="sm"
          closeButtonLabelText="Clear search"
          value={searchQuery}
          onChange={updateSearch}
        />
        <div className="header-actions">
          {!online && <span className="offline-indicator"><WifiOff size={14} /> Offline</span>}
          {installPrompt && <Button kind="ghost" size="sm" onClick={install} renderIcon={Download}>Install</Button>}
          {user ? (
            <>
              <span className="header-user" title={user.email}><User size={16} />{user.email}</span>
              <HeaderGlobalAction aria-label="Log out" onClick={signOut}><Logout /></HeaderGlobalAction>
            </>
          ) : (
            <HeaderGlobalAction aria-label="Log in" onClick={() => navigate('/login')}><Login /></HeaderGlobalAction>
          )}
        </div>
      </Header>
      <main id="main-content" className="main-content">{children}</main>
      <nav className="mobile-tab-bar" aria-label="Mobile navigation">
        <Button kind="ghost" size="sm" renderIcon={Home} aria-current={location.pathname === '/' ? 'page' : undefined} onClick={() => navigate('/')}>Home</Button>
        <Button kind="ghost" size="sm" renderIcon={List} aria-current={location.pathname === '/curriculum' ? 'page' : undefined} onClick={() => navigate('/curriculum')}>Lessons</Button>
        <Button kind="ghost" size="sm" renderIcon={Play} aria-current={location.pathname === '/continue' || location.pathname.startsWith('/lesson') ? 'page' : undefined} onClick={() => navigate('/continue')}>Continue</Button>
        <Button kind="ghost" size="sm" renderIcon={SearchIcon} aria-current={location.pathname === '/search' ? 'page' : undefined} onClick={openSearch}>Search</Button>
      </nav>
      <footer className="app-footer">
        <div><strong>Study Maths</strong><span>Years 11–12 · <span data-testid="app-version">v{packageJson.version}</span></span></div>
        <div className="footer-links">
          <a href="https://www.youtube.com/channel/UCq0EGvLTyy-LLT1oUSO_0FQ" target="_blank" rel="noreferrer">Eddie Woo videos</a>
          <Link to="/curriculum">Lessons</Link>
        </div>
      </footer>
      <ContextMenu />
    </div>
  );
}
