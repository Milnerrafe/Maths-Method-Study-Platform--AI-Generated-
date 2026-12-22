import { useEffect, useState } from 'react';
import { Menu, MenuItem } from '@carbon/react';
import { useLocation, useNavigate } from 'react-router-dom';

export default function ContextMenu() {
  const [menu, setMenu] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleContextMenu = (event) => {
      const link = event.target.closest('a[href^="/lesson/"], a[href^="/curriculum"]');
      if (!link) return;
      event.preventDefault();
      setMenu({
        url: link.getAttribute('href'),
        x: Math.max(0, Math.min(event.clientX, window.innerWidth - 260)),
        y: Math.max(0, Math.min(event.clientY, window.innerHeight - 190)),
      });
    };
    document.addEventListener('contextmenu', handleContextMenu);
    return () => document.removeEventListener('contextmenu', handleContextMenu);
  }, []);

  useEffect(() => setMenu(null), [location.pathname, location.search]);

  if (!menu) return null;
  const close = () => setMenu(null);
  const openNewTab = () => {
    window.open(new URL(menu.url, window.location.origin).href, '_blank', 'noopener,noreferrer');
    close();
  };
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(new URL(menu.url, window.location.origin).href);
    } catch {
      // Clipboard access can be denied without affecting the other actions.
    }
    close();
  };

  return (
    <Menu
      open
      x={menu.x}
      y={menu.y}
      onClose={close}
      label="Lesson actions"
      data-testid="context-menu"
    >
      <MenuItem label="Open" onClick={() => { navigate(menu.url); close(); }} />
      <MenuItem label="Open in new tab" onClick={openNewTab} />
      <MenuItem label="Copy link" onClick={copyLink} />
    </Menu>
  );
}
