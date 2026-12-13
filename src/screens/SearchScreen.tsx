import React, { useEffect, useState } from 'react';
import { Clock, ListMusic, Search, X } from 'lucide-react';
import type { AlbumSummary, ArtistSummary, Track, UserPlaylist } from '../types/music';
import { musicApi, type SearchResponse } from '../services/musicApi';
import { MUSIC_CATEGORIES, SEARCH_SUGGESTIONS } from '../data/categories';
import { useLibrary } from '../context/LibraryContext';
import { TrackRow } from '../components/TrackRow';
import { Artwork } from '../components/Artwork';

interface SearchScreenProps {
  onSelectCategory: (categoryId: string) => void;
  onOpenArtist: (artistId: string, artistName: string) => void;
  onOpenAlbum: (album: AlbumSummary) => void;
  onOpenPlaylist: (playlist: UserPlaylist) => void;
  onAddToPlaylist: (track: Track) => void;
}

type SearchFilter = 'all' | 'songs' | 'artists' | 'albums' | 'playlists';

export const SearchScreen: React.FC<SearchScreenProps> = ({
  onSelectCategory,
  onOpenArtist,
  onOpenAlbum,
  onOpenPlaylist,
  onAddToPlaylist,
}) => {
  const { recentSearches, addRecentSearch, clearRecentSearches, playlists } = useLibrary();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      musicApi
        .search(trimmed, controller.signal)
        .then((res) => {
          if (!controller.signal.aborted) {
            setResults(res);
            setLoading(false);
            addRecentSearch(trimmed);
          }
        })
        .catch((err) => {
          if (!controller.signal.aborted) {
            setError(err instanceof Error ? err.message : 'Search failed.');
            setLoading(false);
          }
        });
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, addRecentSearch]);

  const matchingPlaylists = query.trim()
    ? playlists.filter(
        (p) =>
          p.name.toLowerCase().includes(query.trim().toLowerCase()) ||
          p.description.toLowerCase().includes(query.trim().toLowerCase()),
      )
    : [];

  const handlePickSuggestion = (term: string) => {
    setQuery(term);
  };

  return (
    <div className="space-y-8 pb-8">
      <header className="space-y-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Search</h1>
        <div className="relative max-w-2xl">
          <Search className="w-5 h-5 text-[#9C91B5] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search songs, Hindi & English artists, albums, or playlists..."
            className="w-full h-13 pl-12 pr-12 rounded-2xl bg-[#130E22] border border-white/[0.1] text-sm sm:text-base text-white placeholder:text-[#786D91] focus:outline-none focus:border-[#9D5CFF] focus:ring-2 focus:ring-[#9D5CFF]/25 transition-all"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#9C91B5] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {query.trim() && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(
              [
                ['all', 'All'],
                ['songs', 'Songs'],
                ['artists', 'Artists'],
                ['albums', 'Albums'],
                ['playlists', 'Playlists'],
              ] as [SearchFilter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`h-9 px-4 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  filter === id
                    ? 'bg-[#9D5CFF] text-white'
                    : 'bg-white/[0.05] text-[#B8AED0] hover:bg-white/[0.1] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Idle State: Recent Searches, Suggestions & Categories */}
      {!query.trim() && (
        <div className="space-y-8">
          {recentSearches.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold text-white">Recent Searches</h2>
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="text-xs text-[#9C91B5] hover:text-white"
                >
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => handlePickSuggestion(term)}
                    className="h-10 px-4 rounded-xl bg-[#130E22] hover:bg-[#1C1430] border border-white/[0.07] text-sm text-[#E4DDF5] inline-flex items-center gap-2 transition-colors"
                  >
                    <Clock className="w-3.5 h-3.5 text-[#8B80A3]" />
                    <span>{term}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="text-base font-semibold text-white mb-3">Suggested Searches</h2>
            <div className="flex flex-wrap gap-2">
              {SEARCH_SUGGESTIONS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => handlePickSuggestion(term)}
                  className="h-10 px-4 rounded-xl bg-white/[0.04] hover:bg-[#9D5CFF]/20 border border-white/[0.06] text-sm text-[#D8CFF0] hover:text-white transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-base font-semibold text-white mb-4">Explore Categories</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {MUSIC_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  style={{
                    backgroundImage: `linear-gradient(135deg, ${cat.accentFrom}, ${cat.accentTo})`,
                  }}
                  className="relative h-24 rounded-2xl p-4 text-left border border-white/[0.08] hover:border-[#B47CFF]/45 overflow-hidden transition-all"
                >
                  <span className="block text-sm font-semibold text-white">{cat.name}</span>
                  <span className="block text-xs text-white/65 mt-1 line-clamp-2">{cat.subtitle}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="space-y-3" aria-label="Searching catalog">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-[#110D1B] animate-pulse" />
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-2xl bg-[#161026] border border-white/[0.08] p-5 text-sm text-[#C4BAD9]">
          {error}
        </div>
      )}

      {/* Search Results */}
      {!loading && results && query.trim() && (
        <div className="space-y-9">
          {results.songs.length === 0 &&
            results.artists.length === 0 &&
            results.albums.length === 0 &&
            matchingPlaylists.length === 0 && (
              <div className="rounded-2xl bg-[#110D1B] border border-white/[0.06] p-8 text-center">
                <p className="text-base font-semibold text-white">No matches for &ldquo;{query}&rdquo;</p>
                <p className="text-sm text-[#9C91B5] mt-1">
                  Try searching another artist name, regional language, or song title.
                </p>
              </div>
            )}

          {(filter === 'all' || filter === 'songs') && results.songs.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-white mb-3">Songs</h2>
              <div className="rounded-2xl bg-[#100B1A]/85 border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
                {results.songs.slice(0, filter === 'songs' ? 30 : 8).map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    trackList={results.songs}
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
            </section>
          )}

          {(filter === 'all' || filter === 'artists') && results.artists.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-white mb-3">Artists</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {results.artists.map((artist: ArtistSummary) => (
                  <button
                    key={artist.id}
                    type="button"
                    onClick={() => onOpenArtist(artist.id, artist.name)}
                    className="group rounded-2xl p-4 bg-[#110D1B] hover:bg-[#191229] border border-white/[0.06] text-left transition-colors"
                  >
                    <Artwork
                      src={artist.artwork}
                      alt={artist.name}
                      className="w-24 h-24 mx-auto mb-3 shadow-lg shadow-black/40"
                      rounded="rounded-full"
                    />
                    <p className="text-sm font-semibold text-white text-center truncate">{artist.name}</p>
                    <p className="text-xs text-[#8B80A3] text-center truncate mt-0.5">{artist.genre}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {(filter === 'all' || filter === 'albums') && results.albums.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-white mb-3">Albums</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {results.albums.map((album) => (
                  <button
                    key={album.id}
                    type="button"
                    onClick={() => onOpenAlbum(album)}
                    className="group rounded-2xl p-3 bg-[#110D1B] hover:bg-[#191229] border border-white/[0.06] text-left transition-colors"
                  >
                    <div className="aspect-square w-full mb-3 overflow-hidden rounded-xl">
                      <Artwork src={album.artwork} alt={album.title} className="w-full h-full" rounded="rounded-xl" />
                    </div>
                    <p className="text-sm font-semibold text-white truncate">{album.title}</p>
                    <p className="text-xs text-[#9C91B5] truncate mt-0.5">
                      {album.artist}
                      {album.releaseYear ? ` · ${album.releaseYear}` : ''}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {(filter === 'all' || filter === 'playlists') && matchingPlaylists.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-white mb-3">Your Playlists</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {matchingPlaylists.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => onOpenPlaylist(pl)}
                    className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#110D1B] hover:bg-[#191229] border border-white/[0.06] text-left transition-colors"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#22163A] flex items-center justify-center text-[#B47CFF] shrink-0">
                      <ListMusic className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{pl.name}</p>
                      <p className="text-xs text-[#8B80A3] truncate mt-0.5">
                        {pl.tracks.length} {pl.tracks.length === 1 ? 'track' : 'tracks'}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
