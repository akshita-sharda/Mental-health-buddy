import { CloudRain, Headphones, Leaf, MoonStar, Pause, Play, Volume2, VolumeX, Waves } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Soundscape } from '../../lib/audio';
import { SLEEP_TIMER_OPTIONS, type useAmbientSound } from '../../lib/useAmbientSound';

type Sound = ReturnType<typeof useAmbientSound>;

const sounds: { id: Soundscape; label: string; detail: string; Icon: LucideIcon }[] = [
  { id: 'rain', label: 'soft rain', detail: 'a gentle wash of sound', Icon: CloudRain },
  { id: 'forest', label: 'night forest', detail: 'soft air & distant tones', Icon: Leaf },
  { id: 'lofi', label: 'lo-fi drift', detail: 'a warm, unhurried chord', Icon: Headphones },
  { id: 'ocean', label: 'ocean hush', detail: 'slow waves, no hurry', Icon: Waves },
];

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export default function SoundPanel({ sound }: { sound: Sound }) {
  const { playing, toggle, volume, setVolume, error, sleepMinutes, setSleepMinutes, secondsLeft, timerActive } = sound;
  return (
    <div className="sound-panel glass">
      <div className="sound-heading">
        <span className="eyebrow">a softer background</span>
        <h2>turn down the world.</h2>
        <p>optional, on-device sound. pick one, or keep the quiet.</p>
      </div>
      <div className="sound-grid">
        {sounds.map(({ id, label, detail, Icon }) => (
          <button key={id} aria-pressed={playing === id} className={`sound-option ${playing === id ? 'selected' : ''}`} onClick={() => toggle(id)}>
            <Icon size={28} strokeWidth={1.3} />
            <b>{label}</b>
            <span>{detail}</span>
            <div className={`sound-wave ${playing === id ? 'playing' : ''}`} aria-hidden="true">
              {Array.from({ length: 15 }, (_, i) => <i key={i} style={{ height: 8 + ((i * 13) % 23), animationDelay: i * -0.16 + 's' }} />)}
            </div>
            <span className="sound-action">
              {playing === id ? <><Pause size={13} />playing · tap to pause</> : <><Play size={13} />tap to play</>}
            </span>
          </button>
        ))}
      </div>
      <label className="volume-control">
        <VolumeX size={16} />
        <span className="sr-only">Ambient sound volume</span>
        <input type="range" min="0" max="0.8" step="0.01" value={volume} onChange={e => setVolume(+e.target.value)} />
        <Volume2 size={17} />
      </label>

      <div className="sleep-timer">
        <div>
          <h3><MoonStar size={15} /> sleep wind-down</h3>
          <p>sound fades out by itself and the screen dims gently.</p>
        </div>
        <div className="segmented" role="group" aria-label="Sleep timer">
          {SLEEP_TIMER_OPTIONS.map(minutes => (
            <button key={minutes} aria-pressed={sleepMinutes === minutes} onClick={() => setSleepMinutes(minutes)}>
              {minutes === 0 ? 'off' : `${minutes} min`}
            </button>
          ))}
        </div>
        {timerActive && secondsLeft > 0 && (
          <p className="small-muted" role="status">fading out in {clock(secondsLeft)}. you can close your eyes whenever you like.</p>
        )}
      </div>

      <p className="small-muted">synthetic sound textures, generated in your browser. lo-fi drift is a sustained chord, not a music track.</p>
      {error && <p role="status" className="inline-notice">{error}</p>}
    </div>
  );
}
