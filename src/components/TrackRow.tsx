import React, { useState } from 'react';
import {
  Check,
  Download,
  Heart,
  ListPlus,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Trash2,
  User,
  Disc,
  Loader2,
} from 'lucide-react';
import type { Track } from '../types/music';
import { formatDuration } from '../services/musicApi';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { Artwork } from './Artwork';

interface TrackRowProps {
  track: Track;
  trackList?: Track[];
  index?: number;
  onOpenArtist?: (artistId: string, artistName: string) => void;
  onOpenAlbum?: (albumId: string, albumTitle: string, artistName: string) => void;
  onAddToPlaylist?: (track: Track) => void;
  onRemoveFromPlaylist?: (trackId: string) => void;
  showDownloadButton?: boolean;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  track,
  trackList,
  index,
  onOpenArtist,
  onOpenAlbum,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  showDownloadButton = true,
}) => {
  const { currentTrack, isPlaying, playTrack, togglePlay, addToQueue, playTrackNext } = usePlayer();
  const { isFavorite, toggleFavorite, isDownloaded, downloadingIds, downloadTrack } = useLibrary();
  const [menuOpen, setMenuOpen] = useState(false);

  const isCurrent = currentTrack?.id === track.id;
  const liked = isFavorite(track.id);
  const downloaded = isDownloaded(track.id);
  const downloadProgress = downloadingIds[track.id];

  const handleRowPlay = () => {
    if (isCurrent) {
      togglePlay();
    } else {
      playTrack(track, trackList);
    }
  };

  return (
    <div
      className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors duration-150 ${
        isCurrent
          ? 'bg-[#9D5CFF]/[0.14]'
          : 'hover:bg-white/[0.045] active:bg-white/[0.07]'
      }`}
    >
      {typeof index === 'number' && (
        <span
          className={`hidden sm:inline-flex w-6 justify-center text-xs font-mono tabular-nums shrink-0 ${
            isCurrent ? 'text-[#B47CFF] font-medium' : 'text-[#8B80A3]'
          }`}
        >
          {index + 1}
        </span>
      )}

      <button
        type="button"
        onClick={handleRowPlay}
        className="relative shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D5CFF]"
        aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
      >
        <Artwork src={track.artworkSmall || track.artwork} alt={track.title} className="w-12 h-12" rounded="rounded-lg" />
        <span
          className={`absolute inset-0 rounded-lg flex items-center justify-center transition-opacity duration-150 ${
            isCurrent
              ? 'bg-black/55 opacity-100'
              : 'bg-black/50 opacity-0 group-hover:opacity-100'
          }`}
        >
          {isCurrent && isPlaying ? (
            <Pause className="w-5 h-5 text-white fill-white" />
          ) : (
            <Play className="w-5 h-5 text-white fill-white ml-0.5" />
          )}
        </span>
      </button>

      <div className="min-w-0 flex-1 cursor-pointer" onClick={handleRowPlay}>
        <p
          className={`text-sm font-semibold truncate ${
            isCurrent ? 'text-[#C69EFF]' : 'text-[#F4F1FA]'
          }`}
        >
          {track.title}
        </p>
        <div className="flex items-center gap-1.5 text-xs text-[#9C91B5] truncate mt-0.5">
          {onOpenArtist ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenArtist(track.artistId, track.artist);
              }}
              className="hover:text-[#F4F1FA] hover:underline truncate text-left"
            >
              {track.artist}
            </button>
          ) : (
            <span className="truncate">{track.artist}</span>
          )}
          <span aria-hidden="true" className="text-[#665C7D]">·</span>
          <span className="truncate hidden sm:inline">{track.album}</span>
          <span aria-hidden="true" className="text-[#665C7D] hidden sm:inline">·</span>
          <span className="shrink-0 text-[#8B80A3]">
            {track.isFullTrack ? 'Full Track' : 'Preview'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {showDownloadButton && track.downloadable && (
          <button
            type="button"
            onClick={() => downloadTrack(track)}
            disabled={typeof downloadProgress === 'number'}
            title={downloaded ? 'Available offline' : 'Download authorized track'}
            aria-label={downloaded ? 'Available offline' : `Download ${track.title}`}
            className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg transition-colors ${
              downloaded
                ? 'text-[#B47CFF]'
                : 'text-[#8B80A3] hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            {typeof downloadProgress === 'number' ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#B47CFF]" />
            ) : downloaded ? (
              <Check className="w-4 h-4" />
            ) : (
              <Download className="w-4 h-4" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => toggleFavorite(track)}
          aria-label={liked ? `Remove ${track.title} from Favorites` : `Add ${track.title} to Favorites`}
          className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg transition-colors ${
            liked
              ? 'text-[#B47CFF]'
              : 'text-[#8B80A3] hover:text-white hover:bg-white/[0.06]'
          }`}
        >
          <Heart className={`w-4 h-4 ${liked ? 'fill-[#B47CFF]' : ''}`} />
        </button>

        <span className="hidden md:inline-block w-11 text-right text-xs font-mono tabular-nums text-[#8B80A3]">
          {formatDuration(track.duration)}
        </span>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={`More options for ${track.title}`}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#8B80A3] hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-11 z-50 w-52 rounded-xl bg-[#161026]/95 backdrop-blur-xl border border-white/[0.1] shadow-2xl shadow-black/70 py-1.5 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    playTrackNext(track);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[#E8E2F4] hover:bg-white/[0.08] transition-colors"
                >
                  <Play className="w-4 h-4 text-[#B47CFF]" />
                  <span>Play Next</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addToQueue(track);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[#E8E2F4] hover:bg-white/[0.08] transition-colors"
                >
                  <ListPlus className="w-4 h-4 text-[#B47CFF]" />
                  <span>Add to Queue</span>
                </button>
                {onAddToPlaylist && (
                  <button
                    type="button"
                    onClick={() => {
                      onAddToPlaylist(track);
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[#E8E2F4] hover:bg-white/[0.08] transition-colors"
                  >
                    <Plus className="w-4 h-4 text-[#B47CFF]" />
                    <span>Add to Playlist</span>
                  </button>
                )}
                {onOpenArtist && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenArtist(track.artistId, track.artist);
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[#E8E2F4] hover:bg-white/[0.08] transition-colors"
                  >
                    <User className="w-4 h-4 text-[#9C91B5]" />
                    <span>View Artist</span>
                  </button>
                )}
                {onOpenAlbum && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAlbum(track.albumId, track.album, track.artist);
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[#E8E2F4] hover:bg-white/[0.08] transition-colors"
                  >
                    <Disc className="w-4 h-4 text-[#9C91B5]" />
                    <span>View Album</span>
                  </button>
                )}
                {onRemoveFromPlaylist && (
                  <button
                    type="button"
                    onClick={() => {
                      onRemoveFromPlaylist(track.id);
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-rose-300 hover:bg-rose-500/15 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Remove from Playlist</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
