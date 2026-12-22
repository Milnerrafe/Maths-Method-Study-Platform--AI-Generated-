(function (global) {
  'use strict';

  const DB_NAME = 'study-maths-offline';
  const DB_VERSION = 1;
  const MAX_VIDEO_BYTES = 300 * 1024 * 1024;
  let databasePromise;
  let syncPromise;

  function openDatabase() {
    if (!global.indexedDB) return Promise.reject(new Error('IndexedDB is unavailable'));
    if (databasePromise) return databasePromise;
    databasePromise = new Promise((resolve, reject) => {
      const request = global.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains('progress')) {
          database.createObjectStore('progress', { keyPath: ['userId', 'lessonCode'] });
        }
        if (!database.objectStoreNames.contains('videos')) {
          database.createObjectStore('videos', { keyPath: 'lessonCode' });
        }
        if (!database.objectStoreNames.contains('lessons')) {
          database.createObjectStore('lessons', { keyPath: 'code' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        databasePromise = null;
        reject(request.error);
      };
    });
    return databasePromise;
  }

  function transaction(storeName, mode, operation) {
    return openDatabase().then((database) => new Promise((resolve, reject) => {
      const tx = database.transaction(storeName, mode);
      let result;
      const request = operation(tx.objectStore(storeName));
      if (request) request.onsuccess = () => { result = request.result; };
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
    }));
  }

  function put(storeName, value) {
    return transaction(storeName, 'readwrite', (store) => store.put(value));
  }

  function get(storeName, key) {
    return transaction(storeName, 'readonly', (store) => store.get(key));
  }

  function getAll(storeName) {
    return transaction(storeName, 'readonly', (store) => store.getAll());
  }

  function remove(storeName, key) {
    return transaction(storeName, 'readwrite', (store) => store.delete(key));
  }

  async function queueProgress({ userId, lessonCode, payload }) {
    if (!userId || !lessonCode || !payload) throw new Error('Progress details are missing');
    const record = { userId, lessonCode, payload, updatedAt: Date.now() };
    await put('progress', record);
    requestSync().catch(() => {});
    return record;
  }

  async function removeQueuedProgress(userId, lessonCode) {
    return remove('progress', [userId, lessonCode]);
  }

  async function queuedProgress() {
    return getAll('progress');
  }

  async function syncProgress() {
    if (syncPromise) return syncPromise;
    syncPromise = (async () => {
      const pendingBefore = (await queuedProgress()).length;
      if (global.navigator && global.navigator.onLine === false) {
        return { synced: 0, pending: pendingBefore };
      }
      const meResponse = await fetch('/api/auth/me', { credentials: 'same-origin' });
      if (!meResponse.ok) return { synced: 0, pending: pendingBefore };
      const me = await meResponse.json();
      if (!me.user) return { synced: 0, pending: pendingBefore };
      const records = (await queuedProgress()).filter((record) => record.userId === me.user.id);
      let synced = 0;
      for (const record of records) {
        const response = await fetch(`/api/progress/${encodeURIComponent(record.lessonCode)}`, {
          method: 'PUT',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(record.payload),
        });
        if (!response.ok) {
          if (response.status === 401) break;
          continue;
        }
        await removeQueuedProgress(record.userId, record.lessonCode);
        synced += 1;
      }
      return { synced, pending: (await queuedProgress()).length };
    })().catch((error) => ({ synced: 0, pending: 0, error: error.message })).finally(() => {
      syncPromise = null;
    });
    return syncPromise;
  }

  async function requestSync() {
    if (!global.navigator?.serviceWorker) return;
    const registration = await global.navigator.serviceWorker.ready;
    if (registration.sync) await registration.sync.register('study-maths-progress');
  }

  async function cacheVideo(lessonCode, streamUrl) {
    const response = await fetch(streamUrl, { credentials: 'same-origin' });
    if (!response.ok) throw new Error(`Video download failed (${response.status})`);
    const blob = await response.blob();
    if (blob.size > MAX_VIDEO_BYTES) throw new Error('Video is too large for offline storage');
    const record = {
      lessonCode,
      blob,
      contentType: response.headers.get('Content-Type') || 'video/mp4',
      cachedAt: Date.now(),
      size: blob.size,
    };
    await put('videos', record);
    return record;
  }

  async function getCachedVideo(lessonCode) {
    const record = await get('videos', lessonCode);
    return record?.blob || null;
  }

  async function removeCachedVideo(lessonCode) {
    return remove('videos', lessonCode);
  }

  function cleanLesson(lesson) {
    const copy = { ...lesson };
    delete copy.progress;
    return copy;
  }

  async function cacheLessons(lessons) {
    const database = await openDatabase();
    const clean = lessons.map(cleanLesson);
    await new Promise((resolve, reject) => {
      const tx = database.transaction('lessons', 'readwrite');
      const store = tx.objectStore('lessons');
      clean.forEach((lesson) => {
        const request = store.get(lesson.code);
        request.onsuccess = () => {
          const existing = request.result;
          if (existing?.interactive && !lesson.interactive) {
            store.put({
              ...lesson,
              interactive: existing.interactive,
              workedExample: existing.workedExample,
              questions: existing.questions,
            });
          } else {
            store.put(lesson);
          }
        };
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Could not cache lessons'));
    });
    return clean.length;
  }

  async function cacheLesson(lesson) {
    return cacheLessons([lesson]);
  }

  async function getCachedLesson(lessonCode) {
    const lesson = await get('lessons', lessonCode);
    return lesson || null;
  }

  async function getCachedLessons() {
    const lessons = await getAll('lessons');
    return lessons.sort((a, b) => a.position - b.position);
  }

  async function cacheLessonFromServer(lessonCode) {
    const response = await fetch(`/api/lessons/${encodeURIComponent(lessonCode)}`, { credentials: 'same-origin' });
    if (!response.ok) throw new Error('Lesson could not be cached');
    const data = await response.json();
    await cacheLesson(data.lesson);
    return data.lesson;
  }

  global.StudyMathsOffline = {
    queueProgress,
    removeQueuedProgress,
    queuedProgress,
    syncProgress,
    requestSync,
    cacheVideo,
    getCachedVideo,
    removeCachedVideo,
    cacheLessons,
    cacheLesson,
    getCachedLesson,
    getCachedLessons,
    cacheLessonFromServer,
  };
})(typeof self !== 'undefined' ? self : this);
