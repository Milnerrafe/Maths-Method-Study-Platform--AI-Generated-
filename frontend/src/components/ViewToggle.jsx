import { Button } from '@carbon/react';

export default function ViewToggle({ view, onChange, label = 'View' }) {
  const isList = view === 'list';
  return (
    <Button
      kind="ghost"
      size="sm"
      className="view-toggle"
      aria-label={`${label}: ${isList ? 'card' : 'list'} view`}
      onClick={() => onChange(isList ? 'card' : 'list')}
    >
      {isList ? 'Card view' : 'List view'}
    </Button>
  );
}
