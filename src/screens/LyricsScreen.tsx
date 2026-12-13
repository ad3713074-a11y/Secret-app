import React, { useEffect, useRef } from 'react';
import { Loader2, Mic2, Pause, Play } from 'lucide-react';
import type { AppScreen } from '../types/music';
import { usePlayer } from '../context/PlayerContext';
import { Artwork } from '../components/Artwork';
import { formatDuration } from '../services/musicApi';

interface LyricsScreenProps {
  onNavigate: (screen: AppScreen) => void;
}

export const LyricsScreen: React.FC<LyricsScreenProps> = ({ onNavigate }) => {
  const {
    currentTrack,
    isPlaying,
    togglePlay,
    lyrics,
    lyricsLoading,
    activeLyricIndex,
    seekTo,
  } = usePlayer();

  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (activeLineRef.current) {
      activeLineRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeLyricIndex]);

  if (!currentTrack) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
        <div className="w-16 h-16 rounded-2xl bg-[#161026] border border-white/[0.08] flex items-center justify-center text-[#B47CFF] mb-4">
          <Mic2 className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold text-white">Synchronized Lyrics</h1>
        <p className="text-sm text-[#9C91B5] max-w-md mt-2">
          Start playing any song from Home, Search, or Explore to view live time-synced lyrics when licensed and available.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="mt-5 h-11 px-5 rounded-xl bg-[#9D5CFF] hover:bg-[#AE74FF] text-sm font-semibold text-white transition-colors"
        >
          Browse Music
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8 max-w-4xl mx-auto">
      {/* Track Header */}
      <div className="rounded-3xl bg-[#130E22]/90 border border-white/[0.08] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <Artwork src={currentTrack.artwork} alt={currentTrack.title} className="w-16 h-16" rounded="rounded-xl" />
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-white truncate">{currentTrack.title}</h1>
            <p className="text-sm text-[#A99EC2] truncate mt-0.5">
              {currentTrack.artist} · {currentTrack.album}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={togglePlay}
          className="h-11 px-5 rounded-xl bg-[#9D5CFF] hover:bg-[#AE74FF] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
        >
          {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white" />}
          <span>{isPlaying ? 'Pause' : 'Play'}</span>
        </button>
      </div>

      {/* Lyrics Body */}
      <div className="rounded-3xl bg-gradient-to-b from-[#170F2C]/90 via-[#100B1D]/95 to-[#0B0814] border border-white/[0.08] p-6 sm:p-10 min-h-[420px]">
        {lyricsLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-[#9C91B5]">
            <Loader2 className="w-6 h-6 animate-spin text-[#B47CFF]" />
            <p className="text-sm">Searching synchronized lyrics...</p>
          </div>
        ) : lyrics?.synced && lyrics.lines.length > 0 ? (
          <div className="space-y-4">
            <p className="text-xs text-[#9C91B5] mb-6">
              Tap any line to seek playback · {lyrics.attribution}
            </p>
            <div className="space-y-3">
              {lyrics.lines.map((line, index) => {
                const isActive = index === activeLyricIndex;
                const isPast = activeLyricIndex > -1 && index < activeLyricIndex;
                return (
                  <button
                    key={`${line.time}-${index}`}
                    ref={isActive ? activeLineRef : null}
                    type="button"
                    onClick={() => seekTo(line.time)}
                    className={`w-full text-left flex items-baseline gap-4 py-1.5 rounded-xl px-2 transition-all duration-200 ${
                      isActive
                        ? 'text-white text-xl sm:text-2xl font-bold bg-[#9D5CFF]/15'
                        : isPast
                          ? 'text-[#7A7094] text-base sm:text-lg font-medium hover:text-[#B8AED0]'
                          : 'text-[#B8AED0] text-base sm:text-lg font-medium hover:text-white'
                    }`}
                  >
                    <span className="text-[11px] font-mono tabular-nums text-[#74698D] shrink-0 w-10">
                      {formatDuration(line.time)}
                    </span>
                    <span className="leading-snug">{line.text}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : lyrics?.plainLyrics ? (
          <div className="space-y-4">
            <p className="text-xs text-[#9C91B5] mb-4">
              Unsynced lyrics · {lyrics.attribution}
            </p>
            <div className="whitespace-pre-line text-base sm:text-lg leading-relaxed text-[#E3DCF5] font-medium">
              {lyrics.plainLyrics}
            </div>
          </div>
        ) : (
          <div className="py-16 text-center space-y-2">
            <Mic2 className="w-7 h-7 text-[#7E7398] mx-auto mb-2" />
            <h2 className="text-lg font-semibold text-white">Lyrics not available for this track</h2>
            <p className="text-sm text-[#9C91B5] max-w-md mx-auto">
              Synchronized lyrics appear automatically whenever licensed lyrics exist in the open LRCLIB catalog. Instrumental and independent tracks may not include lyrics.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
