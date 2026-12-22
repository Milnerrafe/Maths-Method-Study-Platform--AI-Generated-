import { useEffect, useRef, useState } from 'react';
import { Button, IconButton, InlineNotification, Slider, Tile, Toggle } from '@carbon/react';
import { BareMetalServer, LogoYoutube, Maximize, Pause, Play, VolumeMute, VolumeUp } from '@carbon/icons-react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function formatTime(value) {
  if (!Number.isFinite(value) || value < 0) return '0:00';
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function SourceLabel({ icon: Icon, children }) {
  return <span className="toggle-icon-label"><Icon size={16} />{children}</span>;
}

function PlaybackSpeedControl({ lessonCode, playbackRate, updatePlaybackRate, schedulePlaybackRateSave, savePlaybackRate }) {
  return (
    <div className="player-speed-control-wrap">
      <span className="player-speed-label">Speed</span>
      <Slider
        id={`speed-${lessonCode}`}
        className="player-speed-control"
        labelText="Playback speed"
        hideLabel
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
  );
}

export default function VideoPlayer({ lesson, onProgress, onComplete }) {
  const { playbackRate, playbackRateError, updatePlaybackRate, savePlaybackRate, schedulePlaybackRateSave } = useAuth();
  const [source, setSource] = useState(null);
  const [error, setError] = useState('');
  const [useYouTube, setUseYouTube] = useState(false);
  const [offlineUrl, setOfflineUrl] = useState(null);
  const [cached, setCached] = useState(false);
  const [saving, setSaving] = useState(false);
  const [offlineMessage, setOfflineMessage] = useState('');
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const videoRef = useRef(null);
  const youtubeRef = useRef(null);
  const playerShellRef = useRef(null);
  const offlineUrlRef = useRef(null);
  const lastSaved = useRef(0);
  const youtube = useYouTube || source?.mode === 'youtube';

  useEffect(() => {
    let cancelled = false;
    const offline = window.StudyMathsOffline;
    setSource(null);
    setError('');
    setUseYouTube(false);
    setOfflineMessage('');
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setMuted(false);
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
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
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

  const sendYouTubeMessage = (message) => {
    const frame = youtubeRef.current;
    if (frame?.contentWindow) {
      frame.contentWindow.postMessage(JSON.stringify(message), 'https://www.youtube.com');
    }
  };
  const youtubeCommand = (func, args = []) => sendYouTubeMessage({ event: 'command', func, args });

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = playbackRate;
    if (youtube) youtubeCommand('setPlaybackRate', [playbackRate]);
  }, [playbackRate, source, offlineUrl, youtube]);

  const saveTime = (time) => {
    if (!Number.isFinite(time)) return;
    if (Math.abs(time - lastSaved.current) < 5) return;
    lastSaved.current = time;
    onProgress?.(time);
  };

  const togglePlay = () => {
    const element = videoRef.current;
    if (!element) return;
    if (element.paused) element.play().catch(() => setOfflineMessage('This video could not be played.'));
    else element.pause();
  };

  const seek = (event) => {
    const element = videoRef.current;
    if (!element) return;
    const time = Number(event.target.value);
    element.currentTime = time;
    setCurrentTime(time);
    saveTime(time);
  };

  const toggleMute = () => {
    const element = videoRef.current;
    if (!element) return;
    element.muted = !element.muted;
    setMuted(element.muted);
  };

  const toggleFullscreen = () => {
    playerShellRef.current?.requestFullscreen?.();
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

  const embedUrl = new URL(source.embedUrl || lesson.video.embedUrl);
  embedUrl.searchParams.set('enablejsapi', '1');
  embedUrl.searchParams.set('origin', window.location.origin);
  embedUrl.searchParams.set('rel', '0');
  const watchUrl = source.watchUrl || lesson.video.watchUrl;
  const streamUrl = offlineUrl || source.streamUrl;
  const speedControl = <PlaybackSpeedControl lessonCode={lesson.code} playbackRate={playbackRate} updatePlaybackRate={updatePlaybackRate} schedulePlaybackRateSave={schedulePlaybackRateSave} savePlaybackRate={savePlaybackRate} />;

  return (
    <section className="video-section" aria-labelledby="video-heading">
      <div className="section-heading-row video-heading-row">
        <h2 id="video-heading">Video</h2>
        <Toggle
          id={`playback-source-${lesson.code}`}
          className="playback-source-toggle"
          size="sm"
          labelText="Playback source"
          labelA={<SourceLabel icon={BareMetalServer}>Server</SourceLabel>}
          labelB={<SourceLabel icon={LogoYoutube}>YouTube</SourceLabel>}
          toggled={youtube}
          disabled={source.mode === 'youtube'}
          onToggle={(checked) => setUseYouTube(checked)}
        />
      </div>
      <p className="video-title">{source.title || lesson.video.title}</p>
      {youtube ? (
        <>
          <Tile className="video-tile">
            <div className="video-player-shell">
              <div className="video-frame">
                <iframe
                  ref={youtubeRef}
                  src={embedUrl.toString()}
                  title={`${lesson.video.title} by Eddie Woo`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  onLoad={() => {
                    sendYouTubeMessage({ event: 'listening' });
                    youtubeCommand('setPlaybackRate', [playbackRate]);
                  }}
                />
              </div>
              <div className="player-control-bar youtube-player-bar">
                <a className="text-link player-watch-link" href={watchUrl} target="_blank" rel="noreferrer">Open on YouTube</a>
                {speedControl}
              </div>
            </div>
          </Tile>
          {source.mode === 'local' && <InlineNotification kind="info" title="Playback failed" subtitle="Trying YouTube." lowContrast />}
          {!navigator.onLine && <InlineNotification kind="info" title="Offline" subtitle="YouTube requires an internet connection." lowContrast />}
        </>
      ) : (
        <>
          <Tile className="video-tile">
            <div className="video-player-shell" ref={playerShellRef}>
              <div className="video-frame">
                <video
                  ref={videoRef}
                  key={streamUrl}
                  preload="metadata"
                  playsInline
                  data-testid="local-video"
                  aria-label="Local lesson video"
                  onLoadedMetadata={(event) => {
                    event.currentTarget.playbackRate = playbackRate;
                    setDuration(event.currentTarget.duration);
                    setCurrentTime(event.currentTarget.currentTime);
                  }}
                  onDurationChange={(event) => setDuration(event.currentTarget.duration)}
                  onTimeUpdate={(event) => {
                    setCurrentTime(event.currentTarget.currentTime);
                    saveTime(event.currentTarget.currentTime);
                  }}
                  onPlay={() => setPlaying(true)}
                  onPause={(event) => {
                    setPlaying(false);
                    saveTime(event.currentTarget.currentTime);
                  }}
                  onEnded={() => {
                    setPlaying(false);
                    onComplete?.();
                  }}
                  onError={() => {
                    if (!offlineUrl && navigator.onLine) setUseYouTube(true);
                    else setOfflineMessage('This video could not be played offline.');
                  }}
                >
                  <source src={streamUrl} type="video/mp4" />
                  Your browser does not support video.
                </video>
              </div>
              <div className="player-control-bar">
                <IconButton kind="ghost" size="sm" className="player-icon-button" label={playing ? 'Pause' : 'Play'} onClick={togglePlay}>
                  {playing ? <Pause size={20} /> : <Play size={20} />}
                </IconButton>
                <input
                  className="player-seek"
                  type="range"
                  aria-label="Seek video"
                  min={0}
                  max={duration || 0}
                  step={0.1}
                  value={Math.min(currentTime, duration || 0)}
                  onChange={seek}
                />
                <span className="player-time">{formatTime(currentTime)} / {formatTime(duration)}</span>
                <IconButton kind="ghost" size="sm" className="player-icon-button" label={muted ? 'Unmute' : 'Mute'} onClick={toggleMute}>
                  {muted ? <VolumeMute size={20} /> : <VolumeUp size={20} />}
                </IconButton>
                <IconButton kind="ghost" size="sm" className="player-icon-button" label="Enter fullscreen" onClick={toggleFullscreen}>
                  <Maximize size={20} />
                </IconButton>
                {speedControl}
              </div>
            </div>
          </Tile>
          <div className="offline-actions">
            {!cached && (
              <Button kind="ghost" size="sm" onClick={saveOffline} disabled={saving || !navigator.onLine || !window.StudyMathsOffline}>
                {saving ? 'Saving…' : 'Save for offline'}
              </Button>
            )}
            {cached && <Button kind="ghost" size="sm" onClick={removeOffline}>Remove offline copy</Button>}
          </div>
        </>
      )}
      {playbackRateError && <InlineNotification kind="info" title="Playback speed" subtitle={playbackRateError} lowContrast />}
      {offlineMessage && <InlineNotification kind="info" title="Offline playback" subtitle={offlineMessage} lowContrast />}
    </section>
  );
}
