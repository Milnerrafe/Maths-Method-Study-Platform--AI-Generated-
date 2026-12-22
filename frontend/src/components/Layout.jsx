import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Header,
  HeaderGlobalAction,
  HeaderName,
  SkipToContent,
  Button,
  Search,
  Tag,
} from '@carbon/react';
import { Download, Login, Logout, User, WifiOff } from '@carbon/icons-react';
import { useAuth } from '../AuthContext';
import ContextMenu from './ContextMenu';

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
    if (location.pathname === '/curriculum') {
      setSearchQuery(new URLSearchParams(location.search).get('q') || '');
    }
  }, [location.pathname, location.search]);

  const updateSearch = (event) => {
    const value = event.target.value;
    setSearchQuery(value);
    navigate(value ? `/curriculum?q=${encodeURIComponent(value)}` : '/curriculum', { replace: true });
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
          <Link to="/curriculum?year=11">Year 11</Link>
          <Link to="/curriculum?year=12">Year 12</Link>
        </nav>
        <Search
          className="header-search"
          labelText="Search lessons"
          placeholder="Search"
          size="sm"
          closeButtonLabelText="Clear search"
          value={searchQuery}
          onChange={updateSearch}
        />
        <div className="header-actions">
          {!online && <Tag type="red" size="sm"><WifiOff size={14} /> Offline</Tag>}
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
      <footer className="app-footer">
        <div><strong>Study Maths</strong><span>Years 11–12</span></div>
        <div className="footer-links">
          <a href="https://www.youtube.com/channel/UCq0EGvLTyy-LLT1oUSO_0FQ" target="_blank" rel="noreferrer">Eddie Woo videos</a>
          <Link to="/curriculum">Lessons</Link>
        </div>
      </footer>
      <ContextMenu />
    </div>
  );
}
