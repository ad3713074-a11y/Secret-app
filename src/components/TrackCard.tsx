import React from 'react';
import { Heart, Pause, Play } from 'lucide-react';
import type { Track } from '../types/music';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { Artwork } from './Artwork';

interface TrackCardProps {
  track: Track;
  trackList?: Track[];
  onOpenArtist?: (artistId: string, artistName: string) => void;
}

export const TrackCard: React.FC<TrackCardProps> = ({ track, trackList, onOpenArtist }) => {
  const { currentTrack, isPlaying, playTrack, togglePlay } = usePlayer();
  const { isFavorite, toggleFavorite } = useLibrary();

  const isCurrent = currentTrack?.id === track.id;
  const liked = isFavorite(track.id);

  const handlePlay = () => {
    if (isCurrent) togglePlay();
    else playTrack(track, trackList);
  };

  return (
    <div
      onClick={handlePlay}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handlePlay();
        }
      }}
      className="group cursor-pointer rounded-2xl p-3 bg-[#110D1B]/80 hover:bg-[#191229] border border-white/[0.06] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D5CFF]"
    >
      <div className="relative aspect-square w-full mb-3 overflow-hidden rounded-xl">
        <Artwork src={track.artwork} alt={track.title} className="w-full h-full" rounded="rounded-xl" />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handlePlay();
          }}
          aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
          className={`absolute bottom-2.5 right-2.5 w-11 h-11 rounded-full bg-[#9D5CFF] hover:bg-[#AD73FF] text-white flex items-center justify-center shadow-lg shadow-black/50 transition-all duration-200 ${
            isCurrent
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'
          }`}
        >
          {isCurrent && isPlaying ? (
            <Pause className="w-5 h-5 fill-white" />
          ) : (
            <Play className="w-5 h-5 fill-white ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(track);
          }}
          aria-label={liked ? 'Remove from Favorites' : 'Save to Favorites'}
          className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-black/55 backdrop-blur-md flex items-center justify-center transition-opacity duration-150 ${
            liked ? 'opacity-100 text-[#C69EFF]' : 'opacity-0 group-hover:opacity-100 text-white/80 hover:text-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${liked ? 'fill-[#C69EFF]' : ''}`} />
        </button>
      </div>

      <h3
        className={`text-sm font-semibold truncate ${
          isCurrent ? 'text-[#C69EFF]' : 'text-[#F4F1FA]'
        }`}
      >
        {track.title}
      </h3>
      <div className="flex items-center gap-1.5 text-xs text-[#9C91B5] mt-1 truncate">
        {onOpenArtist ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenArtist(track.artistId, track.artist);
            }}
            className="hover:text-white hover:underline truncate text-left"
          >
            {track.artist}
          </button>
        ) : (
          <span className="truncate">{track.artist}</span>
        )}
        <span aria-hidden="true" className="text-[#5E5475]">·</span>
        <span className="shrink-0 text-[#7F7499]">
          {track.isFullTrack ? 'Full' : 'Preview'}
        </span>
      </div>
    </div>
  );
};
