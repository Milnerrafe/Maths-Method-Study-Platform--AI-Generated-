importScripts('/offline-queue.js');

const WIDGET_TAGS = ['study-progress', 'study-quick-actions'];
const widgetsSupported = 'widgets' in self;

async function renderWidget(widget) {
  if (!widgetsSupported || !widget?.definition) return;
  const definition = widget.definition;
  const [templateResponse, dataResponse] = await Promise.all([
    fetch(definition.msAcTemplate, { cache: 'no-cache' }),
    fetch(definition.data, { credentials: 'same-origin', cache: 'no-store' }),
  ]);
  if (!templateResponse.ok || !dataResponse.ok) throw new Error('Widget content could not be loaded');
  const [template, data] = await Promise.all([templateResponse.text(), dataResponse.text()]);
  await self.widgets.updateByTag(definition.tag, { template, data });
}

async function updateWidgets() {
  if (!widgetsSupported) return;
  for (const tag of WIDGET_TAGS) {
    const widget = await self.widgets.getByTag(tag);
    if (widget) await renderWidget(widget);
  }
}

async function openApp(path) {
  const target = new URL(path, self.registration.scope).href;
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (clients.length) {
    try {
      const client = clients[0];
      await client.navigate(target);
      return client.focus();
    } catch {
      // Fall through to opening a new app window.
    }
  }
  return self.clients.openWindow(target);
}

async function handleWidgetAction(action) {
  if (action === 'continue-learning') {
    try {
      const response = await fetch('/api/continue', { credentials: 'same-origin' });
      const data = response.ok ? await response.json() : null;
      return openApp(data?.lesson?.code ? `/lesson/${data.lesson.code}` : '/');
    } catch {
      return openApp('/');
    }
  }
  const destinations = {
    'browse-lessons': '/curriculum',
    'open-year-11': '/curriculum?year=11',
    'open-year-12': '/curriculum?year=12',
    'open-search': '/curriculum',
  };
  return openApp(destinations[action] || '/');
}

if (widgetsSupported) {
  self.addEventListener('widgetinstall', (event) => {
    event.waitUntil(renderWidget(event.widget));
    if (self.registration.periodicSync) {
      self.registration.periodicSync.register('study-maths-widgets', { minInterval: 60 * 60 * 1000 }).catch(() => {});
    }
  });
  self.addEventListener('widgetclick', (event) => {
    event.waitUntil(handleWidgetAction(event.action));
  });
  self.addEventListener('periodicsync', (event) => {
    if (event.tag === 'study-maths-widgets') event.waitUntil(updateWidgets());
  });
}

self.addEventListener('activate', (event) => {
  if (widgetsSupported) event.waitUntil(updateWidgets());
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'study-maths-progress') {
    event.waitUntil(self.StudyMathsOffline.syncProgress());
  }
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'UPDATE_WIDGETS') {
    event.waitUntil(updateWidgets());
    return;
  }
  if (event.data?.type === 'SYNC_PROGRESS') {
    event.waitUntil(self.StudyMathsOffline.syncProgress().then((result) => {
      event.source?.postMessage({ type: 'PROGRESS_SYNCED', result });
    }));
  }
});
