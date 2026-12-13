import React from 'react';
import {
  ChevronUp,
  Heart,
  ListMusic,
  Loader2,
  Mic2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { formatDuration } from '../services/musicApi';
import { Artwork } from './Artwork';

interface PlayerBarProps {
  onOpenLyrics: () => void;
  onOpenArtist: (artistId: string, artistName: string) => void;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({ onOpenLyrics, onOpenArtist }) => {
  const {
    currentTrack,
    isPlaying,
    isBuffering,
    isPlayingOffline,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    isQueueOpen,
    togglePlay,
    playNext,
    playPrevious,
    seekTo,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    openFullPlayer,
    setQueueOpen,
  } = usePlayer();

  const { isFavorite, toggleFavorite } = useLibrary();

  if (!currentTrack) return null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const liked = isFavorite(currentTrack.id);

  return (
    <>
      {/* Mobile Mini Player (floating above mobile bottom nav) */}
      <div className="lg:hidden fixed left-3 right-3 bottom-[68px] z-30 rounded-2xl bg-[#161026]/92 backdrop-blur-xl border border-white/[0.12] shadow-2xl shadow-black/70 overflow-hidden">
        <div className="h-[2px] w-full bg-white/[0.08]">
          <div
            className="h-full bg-[#9D5CFF] transition-all duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="flex items-center gap-3 px-3 py-2">
          <button
            type="button"
            onClick={openFullPlayer}
            className="flex items-center gap-3 flex-1 min-w-0 text-left"
          >
            <Artwork
              src={currentTrack.artworkSmall || currentTrack.artwork}
              alt={currentTrack.title}
              className="w-11 h-11"
              rounded="rounded-xl"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{currentTrack.title}</p>
              <p className="text-xs text-[#A99EC2] truncate">
                {currentTrack.artist}
                {isPlayingOffline ? ' · Offline' : ''}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => toggleFavorite(currentTrack)}
            aria-label={liked ? 'Remove from Favorites' : 'Save to Favorites'}
            className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl ${
              liked ? 'text-[#C69EFF]' : 'text-[#A99EC2]'
            }`}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-[#C69EFF]' : ''}`} />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="w-11 h-11 rounded-xl bg-[#9D5CFF] text-white flex items-center justify-center shrink-0"
          >
            {isBuffering ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-5 h-5 fill-white" />
            ) : (
              <Play className="w-5 h-5 fill-white ml-0.5" />
            )}
          </button>
        </div>
      </div>

      {/* Desktop Docked Player Bar */}
      <footer className="hidden lg:grid fixed bottom-0 left-0 right-0 z-30 h-[84px] grid-cols-12 items-center gap-4 px-6 bg-[#0D0918]/92 backdrop-blur-2xl border-t border-white/[0.08]">
        {/* Track Info */}
        <div className="col-span-4 flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={openFullPlayer}
            aria-label="Open full-screen player"
            className="group relative shrink-0 rounded-xl overflow-hidden"
          >
            <Artwork
              src={currentTrack.artworkSmall || currentTrack.artwork}
              alt={currentTrack.title}
              className="w-13 h-13"
              rounded="rounded-xl"
            />
            <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
              <ChevronUp className="w-5 h-5 text-white" />
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={openFullPlayer}
              className="block text-sm font-semibold text-white hover:underline truncate text-left max-w-full"
            >
              {currentTrack.title}
            </button>
            <div className="flex items-center gap-1.5 text-xs text-[#9C91B5] truncate mt-0.5">
              <button
                type="button"
                onClick={() => onOpenArtist(currentTrack.artistId, currentTrack.artist)}
                className="hover:text-white hover:underline truncate"
              >
                {currentTrack.artist}
              </button>
              {isPlayingOffline && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#C69EFF] shrink-0">Offline</span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => toggleFavorite(currentTrack)}
            aria-label={liked ? 'Remove from Favorites' : 'Add to Favorites'}
            className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl transition-colors ${
              liked ? 'text-[#C69EFF]' : 'text-[#8B80A3] hover:text-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-[#C69EFF]' : ''}`} />
          </button>
        </div>

        {/* Center Transport & Scrubber */}
        <div className="col-span-5 flex flex-col items-center justify-center gap-1.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Toggle shuffle"
              className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg transition-colors ${
                shuffle ? 'text-[#B47CFF]' : 'text-[#8B80A3] hover:text-white'
              }`}
            >
              <Shuffle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={playPrevious}
              aria-label="Previous track"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#D8CFF0] hover:text-white transition-colors"
            >
              <SkipBack className="w-4 h-4 fill-current" />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-10 h-10 rounded-full bg-[#9D5CFF] hover:bg-[#AE74FF] text-white flex items-center justify-center shadow-lg shadow-[#9D5CFF]/30 transition-colors"
            >
              {isBuffering ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-5 h-5 fill-white" />
              ) : (
                <Play className="w-5 h-5 fill-white ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={playNext}
              aria-label="Next track"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#D8CFF0] hover:text-white transition-colors"
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>
            <button
              type="button"
              onClick={cycleRepeat}
              aria-label="Cycle repeat mode"
              className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg transition-colors ${
                repeatMode !== 'off' ? 'text-[#B47CFF]' : 'text-[#8B80A3] hover:text-white'
              }`}
            >
              {repeatMode === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
            </button>
          </div>

          <div className="w-full max-w-lg flex items-center gap-2.5">
            <span className="text-[11px] font-mono tabular-nums text-[#8B80A3] w-9 text-right">
              {formatDuration(currentTime)}
            </span>
            <div className="relative flex-1 h-4 flex items-center">
              <div className="w-full h-1 rounded-full bg-white/[0.12] overflow-hidden">
                <div
                  className="h-full bg-[#9D5CFF]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={duration || 1}
                step={0.1}
                value={currentTime}
                onChange={(e) => seekTo(Number(e.target.value))}
                aria-label="Seek audio position"
                className="secret-slider absolute inset-0 w-full h-full"
              />
            </div>
            <span className="text-[11px] font-mono tabular-nums text-[#8B80A3] w-9">
              {formatDuration(duration)}
            </span>
          </div>
        </div>

        {/* Right Utility Controls */}
        <div className="col-span-3 flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={onOpenLyrics}
            aria-label="Open synchronized lyrics"
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[#9C91B5] hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <Mic2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setQueueOpen(!isQueueOpen)}
            aria-label="Toggle playback queue"
            className={`min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg transition-colors ${
              isQueueOpen
                ? 'text-[#C69EFF] bg-[#9D5CFF]/15'
                : 'text-[#9C91B5] hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <ListMusic className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5 ml-1">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#9C91B5] hover:text-white"
            >
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <div className="relative w-20 h-4 flex items-center">
              <div className="w-full h-1 rounded-full bg-white/[0.12] overflow-hidden">
                <div
                  className="h-full bg-[#C69EFF]"
                  style={{ width: `${(isMuted ? 0 : volume) * 100}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Volume"
                className="secret-slider absolute inset-0 w-full h-full"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={openFullPlayer}
            aria-label="Expand player"
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[#9C91B5] hover:text-white hover:bg-white/[0.06]"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </>
  );
};
