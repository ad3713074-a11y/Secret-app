import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Download,
  Heart,
  ListMusic,
  Loader2,
  Mic2,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
} from 'lucide-react';
import type { AudioQuality, Track } from '../types/music';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { formatDuration } from '../services/musicApi';
import { Artwork } from './Artwork';

interface FullScreenPlayerProps {
  onAddToPlaylist: (track: Track) => void;
  onOpenArtist: (artistId: string, artistName: string) => void;
}

type SideTab = 'lyrics' | 'queue';

const QUALITY_LABELS: Record<AudioQuality, string> = {
  low: '96 kbps',
  standard: '160 kbps',
  high: '320 kbps',
  lossless: 'Lossless',
};

export const FullScreenPlayer: React.FC<FullScreenPlayerProps> = ({
  onAddToPlaylist,
  onOpenArtist,
}) => {
  const {
    currentTrack,
    queue,
    currentIndex,
    isPlaying,
    isBuffering,
    isPlayingOffline,
    error,
    currentTime,
    duration,
    shuffle,
    repeatMode,
    isFullPlayerOpen,
    lyrics,
    lyricsLoading,
    activeLyricIndex,
    closeFullPlayer,
    togglePlay,
    playNext,
    playPrevious,
    playTrack,
    seekTo,
    toggleShuffle,
    cycleRepeat,
  } = usePlayer();

  const {
    isFavorite,
    toggleFavorite,
    isDownloaded,
    downloadingIds,
    downloadTrack,
    profile,
    updateProfile,
    showToast,
  } = useLibrary();

  const [sideTab, setSideTab] = useState<SideTab>('lyrics');
  const [showQualityPicker, setShowQualityPicker] = useState(false);
  const activeLyricRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (isFullPlayerOpen && sideTab === 'lyrics' && activeLyricRef.current) {
      activeLyricRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeLyricIndex, isFullPlayerOpen, sideTab]);

  useEffect(() => {
    if (!isFullPlayerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeFullPlayer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullPlayerOpen, closeFullPlayer]);

  if (!isFullPlayerOpen || !currentTrack) return null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const liked = isFavorite(currentTrack.id);
  const downloaded = isDownloaded(currentTrack.id);
  const dlPct = downloadingIds[currentTrack.id];

  return (
    <div className="fixed inset-0 z-50 bg-[#07050D] text-white flex flex-col overflow-hidden">
      {/* Ambient Blurred Album Background */}
      {currentTrack.artwork && (
        <div
          className="absolute inset-0 bg-cover bg-center scale-110 blur-3xl opacity-25 pointer-events-none"
          style={{ backgroundImage: `url(${currentTrack.artwork})` }}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-[#160D2A]/85 via-[#090612]/92 to-[#06040A] pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-5 sm:px-8 h-16 shrink-0">
        <button
          type="button"
          onClick={closeFullPlayer}
          aria-label="Minimize player"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#D8CFF0] hover:text-white hover:bg-white/[0.08] transition-colors"
        >
          <ChevronDown className="w-6 h-6" />
        </button>

        <div className="text-center min-w-0 px-3">
          <p className="text-xs font-medium text-[#C69EFF] truncate">
            {isPlayingOffline ? 'Playing Offline' : 'Now Playing'} · {QUALITY_LABELS[profile.audioQuality]}
          </p>
          <p className="text-xs text-[#9C91B5] truncate">{currentTrack.album}</p>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowQualityPicker((s) => !s)}
            aria-label="Audio quality settings"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#D8CFF0] hover:text-white hover:bg-white/[0.08] transition-colors"
          >
            <Sliders className="w-5 h-5" />
          </button>

          {showQualityPicker && (
            <div className="absolute right-0 top-12 w-52 rounded-2xl bg-[#161026]/95 backdrop-blur-xl border border-white/[0.12] p-2 shadow-2xl z-30">
              <p className="px-3 py-1.5 text-xs font-semibold text-[#C69EFF]">Audio Quality</p>
              {(['low', 'standard', 'high', 'lossless'] as AudioQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    updateProfile({ audioQuality: q });
                    showToast(`Streaming quality: ${QUALITY_LABELS[q]}`);
                    setShowQualityPicker(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors ${
                    profile.audioQuality === q
                      ? 'bg-[#9D5CFF]/20 text-white font-semibold'
                      : 'text-[#CFC6E4] hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="capitalize">{q}</span>
                  <span className="font-mono text-[#9C91B5]">{QUALITY_LABELS[q]}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="relative z-10 flex-1 overflow-y-auto px-5 sm:px-10 pb-8">
        <div className="max-w-6xl mx-auto h-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left: Artwork & Playback Controls */}
          <div className="lg:col-span-6 flex flex-col items-center max-w-md mx-auto w-full">
            <div className="w-full max-w-[340px] sm:max-w-[380px] aspect-square rounded-3xl overflow-hidden shadow-2xl shadow-black/70 border border-white/[0.1] mb-7">
              <Artwork
                src={currentTrack.artwork}
                alt={currentTrack.title}
                className="w-full h-full"
                rounded="rounded-3xl"
              />
            </div>

            <div className="w-full flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold text-white truncate">
                  {currentTrack.title}
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    closeFullPlayer();
                    onOpenArtist(currentTrack.artistId, currentTrack.artist);
                  }}
                  className="text-sm text-[#B8AED0] hover:text-white hover:underline truncate block mt-0.5"
                >
                  {currentTrack.artist}
                </button>
                <p className="text-xs text-[#8B80A3] mt-1 truncate">{currentTrack.licenseLabel}</p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleFavorite(currentTrack)}
                  aria-label={liked ? 'Remove from Favorites' : 'Add to Favorites'}
                  className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl transition-colors ${
                    liked ? 'text-[#C69EFF]' : 'text-[#B8AED0] hover:text-white'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${liked ? 'fill-[#C69EFF]' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => onAddToPlaylist(currentTrack)}
                  aria-label="Add to playlist"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#B8AED0] hover:text-white"
                >
                  <Plus className="w-5 h-5" />
                </button>
                {currentTrack.downloadable && (
                  <button
                    type="button"
                    onClick={() => downloadTrack(currentTrack)}
                    disabled={downloaded || typeof dlPct === 'number'}
                    aria-label={downloaded ? 'Downloaded offline' : 'Download for offline playback'}
                    className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl ${
                      downloaded ? 'text-[#C69EFF]' : 'text-[#B8AED0] hover:text-white'
                    }`}
                  >
                    {typeof dlPct === 'number' ? (
                      <Loader2 className="w-5 h-5 animate-spin text-[#C69EFF]" />
                    ) : downloaded ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      <Download className="w-5 h-5" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {error && (
              <p className="w-full mt-3 text-xs text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3.5 py-2">
                {error}
              </p>
            )}

            {/* Seek Scrubber */}
            <div className="w-full mt-6">
              <div className="relative w-full h-5 flex items-center">
                <div className="w-full h-1.5 rounded-full bg-white/[0.14] overflow-hidden">
                  <div className="h-full bg-[#9D5CFF]" style={{ width: `${progressPct}%` }} />
                </div>
                <input
                  type="range"
                  min={0}
                  max={duration || 1}
                  step={0.1}
                  value={currentTime}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  aria-label="Seek track progress"
                  className="secret-slider absolute inset-0 w-full h-full"
                />
              </div>
              <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#9C91B5] mt-1">
                <span>{formatDuration(currentTime)}</span>
                <span>{formatDuration(duration)}</span>
              </div>
            </div>

            {/* Transport Buttons */}
            <div className="w-full mt-5 flex items-center justify-between">
              <button
                type="button"
                onClick={toggleShuffle}
                aria-label="Toggle shuffle"
                className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl transition-colors ${
                  shuffle ? 'text-[#C69EFF] bg-[#9D5CFF]/15' : 'text-[#9C91B5] hover:text-white'
                }`}
              >
                <Shuffle className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={playPrevious}
                aria-label="Previous song"
                className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full text-white hover:bg-white/[0.08] transition-colors"
              >
                <SkipBack className="w-6 h-6 fill-white" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="w-16 h-16 rounded-full bg-[#9D5CFF] hover:bg-[#AE74FF] text-white flex items-center justify-center shadow-xl shadow-[#9D5CFF]/35 transition-transform active:scale-95"
              >
                {isBuffering ? (
                  <Loader2 className="w-7 h-7 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-7 h-7 fill-white" />
                ) : (
                  <Play className="w-7 h-7 fill-white ml-1" />
                )}
              </button>

              <button
                type="button"
                onClick={playNext}
                aria-label="Next song"
                className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full text-white hover:bg-white/[0.08] transition-colors"
              >
                <SkipForward className="w-6 h-6 fill-white" />
              </button>

              <button
                type="button"
                onClick={cycleRepeat}
                aria-label="Cycle repeat"
                className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl transition-colors ${
                  repeatMode !== 'off'
                    ? 'text-[#C69EFF] bg-[#9D5CFF]/15'
                    : 'text-[#9C91B5] hover:text-white'
                }`}
              >
                {repeatMode === 'one' ? <Repeat1 className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Right: Live Synced Lyrics & Up Next Queue Panel */}
          <div className="lg:col-span-6 rounded-3xl bg-white/[0.04] backdrop-blur-xl border border-white/[0.08] p-5 sm:p-6 flex flex-col h-[420px] lg:h-[560px]">
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/30 self-start mb-4">
              <button
                type="button"
                onClick={() => setSideTab('lyrics')}
                className={`h-9 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  sideTab === 'lyrics' ? 'bg-[#9D5CFF] text-white' : 'text-[#A99EC2] hover:text-white'
                }`}
              >
                <Mic2 className="w-3.5 h-3.5" />
                <span>Lyrics</span>
              </button>
              <button
                type="button"
                onClick={() => setSideTab('queue')}
                className={`h-9 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  sideTab === 'queue' ? 'bg-[#9D5CFF] text-white' : 'text-[#A99EC2] hover:text-white'
                }`}
              >
                <ListMusic className="w-3.5 h-3.5" />
                <span>Up Next ({Math.max(0, queue.length - currentIndex - 1)})</span>
              </button>
            </div>

            {sideTab === 'lyrics' ? (
              <div className="flex-1 overflow-y-auto pr-2 space-y-2.5">
                {lyricsLoading ? (
                  <div className="h-full flex items-center justify-center gap-2 text-sm text-[#A99EC2]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#C69EFF]" />
                    <span>Loading lyrics...</span>
                  </div>
                ) : lyrics?.synced && lyrics.lines.length > 0 ? (
                  lyrics.lines.map((line, idx) => {
                    const isActive = idx === activeLyricIndex;
                    return (
                      <button
                        key={`${line.time}-${idx}`}
                        ref={isActive ? activeLyricRef : null}
                        type="button"
                        onClick={() => seekTo(line.time)}
                        className={`block w-full text-left py-1 rounded-lg px-2 transition-all ${
                          isActive
                            ? 'text-white text-lg sm:text-xl font-bold bg-[#9D5CFF]/15'
                            : 'text-[#9C91B5] hover:text-white text-sm sm:text-base font-medium'
                        }`}
                      >
                        {line.text}
                      </button>
                    );
                  })
                ) : lyrics?.plainLyrics ? (
                  <p className="whitespace-pre-line text-sm sm:text-base leading-relaxed text-[#E2D9F5]">
                    {lyrics.plainLyrics}
                  </p>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center px-4">
                    <Mic2 className="w-6 h-6 text-[#7E7398] mb-2" />
                    <p className="text-sm font-medium text-white">No synchronized lyrics available</p>
                    <p className="text-xs text-[#9C91B5] mt-1">
                      Lyrics display automatically when licensed timestamps exist for this track.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                {queue.map((item, idx) => {
                  const isCurr = idx === currentIndex;
                  return (
                    <button
                      key={`${item.id}-${idx}`}
                      type="button"
                      onClick={() => playTrack(item, queue)}
                      className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors ${
                        isCurr ? 'bg-[#9D5CFF]/20' : 'hover:bg-white/[0.06]'
                      }`}
                    >
                      <Artwork src={item.artworkSmall || item.artwork} alt={item.title} className="w-10 h-10" rounded="rounded-lg" />
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-medium truncate ${isCurr ? 'text-[#D6B8FF]' : 'text-white'}`}>
                          {item.title}
                        </p>
                        <p className="text-xs text-[#9C91B5] truncate">{item.artist}</p>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-[#8B80A3]">
                        {formatDuration(item.duration)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
