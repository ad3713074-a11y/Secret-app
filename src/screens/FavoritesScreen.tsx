import React, { useMemo, useState } from 'react';
import { Heart, Play, Search, Shuffle } from 'lucide-react';
import type { AlbumSummary, AppScreen, Track } from '../types/music';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { TrackRow } from '../components/TrackRow';

interface FavoritesScreenProps {
  onNavigate: (screen: AppScreen) => void;
  onOpenArtist: (artistId: string, artistName: string) => void;
  onOpenAlbum: (album: AlbumSummary) => void;
  onAddToPlaylist: (track: Track) => void;
}

export const FavoritesScreen: React.FC<FavoritesScreenProps> = ({
  onNavigate,
  onOpenArtist,
  onOpenAlbum,
  onAddToPlaylist,
}) => {
  const { favorites } = useLibrary();
  const { playTrack } = usePlayer();
  const [filterText, setFilterText] = useState('');

  const filtered = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return favorites;
    return favorites.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q),
    );
  }, [favorites, filterText]);

  return (
    <div className="space-y-8 pb-8">
      <section className="rounded-3xl bg-gradient-to-br from-[#3C1B73] via-[#1C1034] to-[#0D0818] border border-white/[0.09] p-6 sm:p-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#9D5CFF]/25 border border-[#C69EFF]/30 flex items-center justify-center text-[#D8BEFF] shrink-0">
              <Heart className="w-9 h-9 fill-[#C69EFF]" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#D0B3FF]">Collection</p>
              <h1 className="text-3xl sm:text-4xl font-bold text-white mt-1">Liked Songs</h1>
              <p className="text-sm text-[#C4BAD9] mt-1 font-mono tabular-nums">
                {favorites.length} {favorites.length === 1 ? 'song' : 'songs'} saved
              </p>
            </div>
          </div>

          {favorites.length > 0 && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => playTrack(filtered[0] || favorites[0], filtered.length ? filtered : favorites)}
                className="h-11 px-5 rounded-xl bg-[#9D5CFF] hover:bg-[#AE74FF] text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Play All</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const list = [...favorites].sort(() => Math.random() - 0.5);
                  playTrack(list[0], list);
                }}
                className="h-11 px-4 rounded-xl bg-white/[0.09] hover:bg-white/[0.15] text-sm font-medium text-white inline-flex items-center gap-2 transition-colors"
              >
                <Shuffle className="w-4 h-4" />
                <span>Shuffle</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {favorites.length === 0 ? (
        <div className="rounded-2xl bg-[#110D1B] border border-white/[0.06] p-10 text-center space-y-3">
          <Heart className="w-8 h-8 text-[#8B80A3] mx-auto" />
          <h2 className="text-lg font-semibold text-white">Your Favorites list is empty</h2>
          <p className="text-sm text-[#9C91B5] max-w-md mx-auto">
            Tap the heart icon on any track while streaming or browsing to collect your favorite songs here.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="mt-2 h-11 px-5 rounded-xl bg-[#9D5CFF] hover:bg-[#AE74FF] text-sm font-semibold text-white transition-colors"
          >
            Explore Music
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#8B80A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter liked songs..."
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#130E22] border border-white/[0.08] text-sm text-white placeholder:text-[#74698D] focus:outline-none focus:border-[#9D5CFF]"
            />
          </div>

          <div className="rounded-2xl bg-[#100B1A]/85 border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
            {filtered.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                trackList={filtered}
                index={idx}
                onOpenArtist={onOpenArtist}
                onOpenAlbum={(albumId, albumTitle, artistName) =>
                  onOpenAlbum({
                    id: albumId,
                    source: track.source,
                    title: albumTitle,
                    artist: artistName,
                    artistId: track.artistId,
                    artwork: track.artwork,
                    genre: track.genre,
                    releaseYear: track.releaseYear,
                  })
                }
                onAddToPlaylist={onAddToPlaylist}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
