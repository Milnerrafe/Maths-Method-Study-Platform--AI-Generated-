import { ContentSwitcher, IconSwitch } from '@carbon/react';
import { Grid, List } from '@carbon/icons-react';

export default function ViewToggle({ view, onChange, label = 'View' }) {
  const isList = view === 'list';
  return (
    <ContentSwitcher
      className="view-toggle"
      selectedIndex={isList ? 1 : 0}
      onChange={({ index }) => onChange(index === 1 ? 'list' : 'card')}
      aria-label={label}
    >
      <IconSwitch text="Grid view" name="grid"><Grid size={16} /></IconSwitch>
      <IconSwitch text="List view" name="list"><List size={16} /></IconSwitch>
    </ContentSwitcher>
  );
}
