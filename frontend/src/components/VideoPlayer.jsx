import { useEffect, useRef, useState } from 'react';
import { Button, InlineNotification, Slider, Tag, Tile } from '@carbon/react';
import { Play } from '@carbon/icons-react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function VideoPlayer({ lesson, onProgress, onComplete }) {
  const { playbackRate, playbackRateError, updatePlaybackRate, savePlaybackRate, schedulePlaybackRateSave } = useAuth();
  const [source, setSource] = useState(null);
  const [error, setError] = useState('');
  const [useYouTube, setUseYouTube] = useState(false);
  const [offlineUrl, setOfflineUrl] = useState(null);
  const [cached, setCached] = useState(false);
  const [saving, setSaving] = useState(false);
  const [offlineMessage, setOfflineMessage] = useState('');
  const videoRef = useRef(null);
  const offlineUrlRef = useRef(null);
  const lastSaved = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const offline = window.StudyMathsOffline;
    setSource(null);
    setError('');
    setUseYouTube(false);
    setOfflineMessage('');
    api(`/api/lessons/${lesson.code}/video`)
      .then(setSource)
      .catch(async (err) => {
        if (cancelled) return;
        const blob = offline ? await offline.getCachedVideo(lesson.code).catch(() => null) : null;
        if (blob) {
          setSource({ mode: 'local', streamUrl: 'cached', title: lesson.video.title });
        } else {
          setError(err.message);
        }
      });
    return () => { cancelled = true; };
  }, [lesson.code]);

  useEffect(() => {
    let cancelled = false;
    setOfflineUrl(null);
    setCached(false);
    const offline = window.StudyMathsOffline;
    if (source?.mode === 'local' && offline) {
      offline.getCachedVideo(lesson.code).then((blob) => {
        if (cancelled || !blob) return;
        if (offlineUrlRef.current) URL.revokeObjectURL(offlineUrlRef.current);
        const url = URL.createObjectURL(blob);
        offlineUrlRef.current = url;
        setOfflineUrl(url);
        setCached(true);
      }).catch(() => {});
    }
    return () => { cancelled = true; };
  }, [lesson.code, source?.mode, source?.streamUrl]);

  useEffect(() => () => {
    if (offlineUrlRef.current) URL.revokeObjectURL(offlineUrlRef.current);
  }, [lesson.code]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = playbackRate;
  }, [playbackRate, source, offlineUrl]);

  const saveTime = (event) => {
    const element = event.currentTarget;
    if (Math.abs(element.currentTime - lastSaved.current) < 5) return;
    lastSaved.current = element.currentTime;
    onProgress?.(element.currentTime);
  };

  const saveOffline = async () => {
    if (!source || source.mode !== 'local' || cached) return;
    setSaving(true);
    setOfflineMessage('');
    try {
      const record = await window.StudyMathsOffline.cacheVideo(lesson.code, source.streamUrl);
      if (offlineUrlRef.current) URL.revokeObjectURL(offlineUrlRef.current);
      const url = URL.createObjectURL(record.blob);
      offlineUrlRef.current = url;
      setOfflineUrl(url);
      setCached(true);
      setOfflineMessage('Saved for offline playback.');
    } catch (err) {
      setOfflineMessage(err.message || 'Could not save this video for offline playback.');
    } finally {
      setSaving(false);
    }
  };

  const removeOffline = async () => {
    await window.StudyMathsOffline.removeCachedVideo(lesson.code).catch(() => {});
    if (offlineUrlRef.current) URL.revokeObjectURL(offlineUrlRef.current);
    offlineUrlRef.current = null;
    setOfflineUrl(null);
    setCached(false);
    setOfflineMessage('Offline copy removed.');
  };

  if (error) return <InlineNotification kind="error" title="Video unavailable" subtitle={error} lowContrast />;
  if (!source) return <div className="video-placeholder"><Play size={32} /><span>Loading…</span></div>;

  const youtube = useYouTube || source.mode === 'youtube';
  const embedUrl = source.embedUrl || lesson.video.embedUrl;
  const watchUrl = source.watchUrl || lesson.video.watchUrl;
  const streamUrl = offlineUrl || source.streamUrl;

  return (
    <section className="video-section" aria-labelledby="video-heading">
      <div className="section-heading-row">
        <h2 id="video-heading">Video</h2>
        <Tag type={youtube ? 'blue' : 'green'} size="sm">{youtube ? 'YouTube fallback' : cached ? 'Offline video' : 'Local video'}</Tag>
      </div>
      <p className="video-title">{source.title || lesson.video.title}</p>
      {youtube ? (
        <>
          <Tile className="video-tile">
            <div className="video-frame"><iframe src={embedUrl} title={`${lesson.video.title} by Eddie Woo`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /></div>
          </Tile>
          {source.mode === 'local' && <InlineNotification kind="info" title="Playback failed" subtitle="Trying YouTube." lowContrast />}
          {!navigator.onLine && <InlineNotification kind="info" title="Offline" subtitle="YouTube requires an internet connection." lowContrast />}
          <a className="text-link" href={watchUrl} target="_blank" rel="noreferrer">Open on YouTube</a>
        </>
      ) : (
        <>
          <Tile className="video-tile">
            <div className="video-frame">
              <video
                ref={videoRef}
                key={streamUrl}
                controls
                preload="metadata"
                data-testid="local-video"
                aria-label="Local lesson video"
                onLoadedMetadata={(event) => { event.currentTarget.playbackRate = playbackRate; }}
                onTimeUpdate={saveTime}
                onPause={saveTime}
                onEnded={onComplete}
                onError={() => {
                  if (!offlineUrl && navigator.onLine) setUseYouTube(true);
                  else setOfflineMessage('This video could not be played offline.');
                }}
              >
                <source src={streamUrl} type="video/mp4" />
                Your browser does not support video.
              </video>
            </div>
          </Tile>
          <div className="player-controls">
            <Slider
              id={`speed-${lesson.code}`}
              labelText="Playback speed"
              ariaLabelInput="Playback speed"
              min={0.1}
              max={3}
              step={0.1}
              value={playbackRate}
              minLabel="0.1×"
              maxLabel="3×"
              formatLabel={(value) => `${value}×`}
              onChange={({ value }) => {
                updatePlaybackRate(value);
                schedulePlaybackRateSave(value);
              }}
              onRelease={({ value }) => savePlaybackRate(value)}
            />
          </div>
          {playbackRateError && <InlineNotification kind="info" title="Playback speed" subtitle={playbackRateError} lowContrast />}
          <div className="offline-actions">
            {!cached && (
              <Button kind="ghost" size="sm" onClick={saveOffline} disabled={saving || !navigator.onLine || !window.StudyMathsOffline}>
                {saving ? 'Saving…' : 'Save for offline'}
              </Button>
            )}
            {cached && <Button kind="ghost" size="sm" onClick={removeOffline}>Remove offline copy</Button>}
            <Button kind="ghost" size="sm" onClick={() => setUseYouTube(true)}>YouTube fallback</Button>
          </div>
          {offlineMessage && <InlineNotification kind="info" title="Offline video" subtitle={offlineMessage} lowContrast />}
        </>
      )}
    </section>
  );
}
