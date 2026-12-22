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
  const videoRef = useRef(null);
  const lastSaved = useRef(0);

  useEffect(() => {
    setSource(null); setError(''); setUseYouTube(false);
    api(`/api/lessons/${lesson.code}/video`).then(setSource).catch((err) => setError(err.message));
  }, [lesson.code]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = playbackRate;
  }, [playbackRate, source]);

  const saveTime = (event) => {
    const element = event.currentTarget;
    if (Math.abs(element.currentTime - lastSaved.current) < 5) return;
    lastSaved.current = element.currentTime;
    onProgress?.(element.currentTime);
  };

  if (error) return <InlineNotification kind="error" title="Video unavailable" subtitle={error} lowContrast />;
  if (!source) return <div className="video-placeholder"><Play size={32} /><span>Loading…</span></div>;

  const youtube = useYouTube || source.mode === 'youtube';
  const embedUrl = source.embedUrl || lesson.video.embedUrl;
  const watchUrl = source.watchUrl || lesson.video.watchUrl;

  return (
    <section className="video-section" aria-labelledby="video-heading">
      <div className="section-heading-row">
        <h2 id="video-heading">Video</h2>
        <Tag type={youtube ? 'blue' : 'green'} size="sm">{youtube ? 'YouTube fallback' : 'Local video'}</Tag>
      </div>
      <p className="video-title">{source.title || lesson.video.title}</p>
      {youtube ? (
        <>
          <Tile className="video-tile">
            <div className="video-frame"><iframe src={embedUrl} title={`${lesson.video.title} by Eddie Woo`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /></div>
          </Tile>
          {source.mode === 'local' && <InlineNotification kind="info" title="Playback failed" subtitle="Trying YouTube." lowContrast />}
          <a className="text-link" href={watchUrl} target="_blank" rel="noreferrer">Open on YouTube</a>
        </>
      ) : (
        <>
          <Tile className="video-tile">
            <div className="video-frame">
              <video
                ref={videoRef}
                key={source.streamUrl}
                controls
                preload="metadata"
                data-testid="local-video"
                aria-label="Local lesson video"
                onLoadedMetadata={(event) => { event.currentTarget.playbackRate = playbackRate; }}
                onTimeUpdate={saveTime}
                onPause={saveTime}
                onEnded={onComplete}
                onError={() => setUseYouTube(true)}
              >
                <source src={source.streamUrl} type="video/mp4" />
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
          <Button kind="ghost" size="sm" onClick={() => setUseYouTube(true)}>YouTube fallback</Button>
        </>
      )}
    </section>
  );
}
