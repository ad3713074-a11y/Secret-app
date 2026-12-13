import React, { useEffect, useState } from 'react';
import { ChevronRight, Play, RefreshCw, Shuffle } from 'lucide-react';
import type { AlbumSummary, AppScreen, Track } from '../types/music';
import { musicApi, type HomeFeedResponse } from '../services/musicApi';
import { HERO_BANNER_IMAGE, MUSIC_CATEGORIES } from '../data/categories';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { TrackCard } from '../components/TrackCard';
import { TrackRow } from '../components/TrackRow';
import { Artwork } from '../components/Artwork';

interface HomeScreenProps {
  onNavigate: (screen: AppScreen) => void;
  onSelectCategory: (categoryId: string) => void;
  onOpenArtist: (artistId: string, artistName: string) => void;
  onOpenAlbum: (album: AlbumSummary) => void;
  onAddToPlaylist: (track: Track) => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onNavigate,
  onSelectCategory,
  onOpenArtist,
  onOpenAlbum,
  onAddToPlaylist,
}) => {
  const { playTrack } = usePlayer();
  const { history, profile } = useLibrary();

  const [feed, setFeed] = useState<HomeFeedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFeed = () => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    musicApi
      .getHomeFeed(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setFeed(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Unable to reach music catalog.');
          setLoading(false);
        }
      });
    return () => controller.abort();
  };

  useEffect(() => {
    return loadFeed();
  }, []);

  const handlePlayHeroMix = () => {
    if (!feed?.recommended?.length) return;
    playTrack(feed.recommended[0], feed.recommended);
  };

  const handleShuffleTrending = () => {
    if (!feed?.trending?.length) return;
    const shuffled = [...feed.trending].sort(() => Math.random() - 0.5);
    playTrack(shuffled[0], shuffled);
  };

  const quickCategories = MUSIC_CATEGORIES.slice(0, 6);

  return (
    <div className="space-y-10 pb-8">
      {/* Editorial Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#110C1D]">
        <img
          src={HERO_BANNER_IMAGE}
          alt="SECRET MUSIC dark obsidian studio soundscape"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#07050D] via-[#0A0614]/85 to-[#07050D]/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07050D]/90 via-transparent to-transparent" />

        <div className="relative z-10 px-6 py-8 sm:px-10 sm:py-12 max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#C69EFF] mb-2">
            {getGreeting()}, {profile.displayName}
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-[1.08]">
            Pure sound in the dark.
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#C4BAD9] max-w-lg leading-relaxed">
            Stream full-length independent releases, global previews, regional Indian classics, and synchronized lyrics with zero intrusive ads.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handlePlayHeroMix}
              disabled={!feed?.recommended?.length}
              className="h-12 px-6 rounded-xl bg-[#9D5CFF] hover:bg-[#AE74FF] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2.5 transition-colors whitespace-nowrap shrink-0 shadow-lg shadow-[#9D5CFF]/25"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Play Daily Mix</span>
            </button>
            <button
              type="button"
              onClick={handleShuffleTrending}
              disabled={!feed?.trending?.length}
              className="h-12 px-5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] backdrop-blur-md border border-white/[0.1] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Shuffle className="w-4 h-4" />
              <span>Shuffle Trending</span>
            </button>
          </div>
        </div>
      </section>

      {/* Quick Category Jump Strip */}
      <section aria-label="Quick Categories">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg sm:text-xl font-semibold text-white">Browse by Mood & Language</h2>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="text-xs font-medium text-[#C69EFF] hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>All 13 Categories</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              style={{
                backgroundImage: `linear-gradient(135deg, ${cat.accentFrom}, ${cat.accentTo})`,
              }}
              className="group relative h-20 rounded-2xl p-4 text-left border border-white/[0.07] hover:border-[#B47CFF]/45 transition-all overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D5CFF]"
            >
              <span className="relative z-10 block text-sm font-semibold text-white truncate">
                {cat.name}
              </span>
              <span className="relative z-10 block text-[11px] text-white/65 truncate mt-0.5">
                {cat.subtitle}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Recently Played */}
      {history.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg sm:text-xl font-semibold text-white">Recently Played</h2>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="text-xs font-medium text-[#9C91B5] hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Full History</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {history.slice(0, 5).map((entry) => (
              <TrackCard
                key={`recent-${entry.track.id}`}
                track={entry.track}
                trackList={history.map((h) => h.track)}
                onOpenArtist={onOpenArtist}
              />
            ))}
          </div>
        </section>
      )}

      {/* Error State */}
      {error && (
        <div className="rounded-2xl bg-[#161026] border border-white/[0.08] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-white">Couldn&apos;t load live music catalog</h3>
            <p className="text-sm text-[#9C91B5] mt-1">{error}</p>
          </div>
          <button
            type="button"
            onClick={loadFeed}
            className="h-11 px-4 rounded-xl bg-[#9D5CFF] hover:bg-[#AD73FF] text-sm font-medium text-white inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && !feed && (
        <div className="space-y-8" aria-label="Loading music feed">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="rounded-2xl p-3 bg-[#110D1B] border border-white/[0.05] animate-pulse">
                <div className="aspect-square rounded-xl bg-white/[0.06] mb-3" />
                <div className="h-4 w-3/4 rounded bg-white/[0.07] mb-2" />
                <div className="h-3 w-1/2 rounded bg-white/[0.05]" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommended for You */}
      {feed && feed.recommended.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-semibold text-white">Recommended for You</h2>
              <p className="text-xs text-[#8B80A3] mt-0.5">
                Full-length open streams blended with curated regional picks
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {feed.recommended.slice(0, 10).map((track) => (
              <TrackCard
                key={track.id}
                track={track}
                trackList={feed.recommended}
                onOpenArtist={onOpenArtist}
              />
            ))}
          </div>
        </section>
      )}

      {/* Trending Now & New Releases Split on Desktop */}
      {feed && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
          <section className="xl:col-span-7">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-semibold text-white">Trending Now</h2>
              <button
                type="button"
                onClick={() => onSelectCategory('trending')}
                className="text-xs font-medium text-[#9C91B5] hover:text-white inline-flex items-center gap-1"
              >
                <span>See all</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-2xl bg-[#100B1A]/80 border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
              {feed.trending.slice(0, 8).map((track, idx) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  trackList={feed.trending}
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

          <section className="xl:col-span-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-semibold text-white">New Releases</h2>
              <button
                type="button"
                onClick={() => onSelectCategory('new-releases')}
                className="text-xs font-medium text-[#9C91B5] hover:text-white inline-flex items-center gap-1"
              >
                <span>Explore</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-2xl bg-[#100B1A]/80 border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
              {feed.newReleases.slice(0, 8).map((track) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  trackList={feed.newReleases}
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
        </div>
      )}

      {/* Featured Albums */}
      {feed && feed.featuredAlbums.length > 0 && (
        <section>
          <h2 className="text-lg sm:text-xl font-semibold text-white mb-4">Featured Albums</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {feed.featuredAlbums.slice(0, 8).map((album) => (
              <button
                key={album.id}
                type="button"
                onClick={() => onOpenAlbum(album)}
                className="group text-left rounded-2xl p-3 bg-[#110D1B]/80 hover:bg-[#191229] border border-white/[0.06] transition-colors"
              >
                <div className="aspect-square w-full mb-3 overflow-hidden rounded-xl">
                  <Artwork src={album.artwork} alt={album.title} className="w-full h-full group-hover:scale-[1.03] transition-transform duration-300" rounded="rounded-xl" />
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
    </div>
  );
};
