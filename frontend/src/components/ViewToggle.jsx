import { useId } from 'react';
import { Toggle } from '@carbon/react';
import { Grid, List } from '@carbon/icons-react';

function ToggleLabel({ icon: Icon, children }) {
  return <span className="toggle-icon-label"><Icon size={16} />{children}</span>;
}

export default function ViewToggle({ view, onChange, label = 'View' }) {
  const id = useId().replace(/:/g, '');
  const isList = view === 'list';
  return (
    <Toggle
      id={id}
      className="view-toggle"
      size="sm"
      labelText={label}
      labelA={<ToggleLabel icon={Grid}>Grid</ToggleLabel>}
      labelB={<ToggleLabel icon={List}>List</ToggleLabel>}
      toggled={isList}
      onToggle={(checked) => onChange(checked ? 'list' : 'card')}
    />
  );
}
