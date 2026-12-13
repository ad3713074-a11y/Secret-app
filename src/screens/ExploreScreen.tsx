import React, { useEffect, useState } from 'react';
import { ArrowLeft, Play, Shuffle } from 'lucide-react';
import type { AlbumSummary, Track } from '../types/music';
import { MUSIC_CATEGORIES } from '../data/categories';
import { musicApi, type CategoryResponse } from '../services/musicApi';
import { usePlayer } from '../context/PlayerContext';
import { TrackRow } from '../components/TrackRow';
import { Artwork } from '../components/Artwork';

interface ExploreScreenProps {
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  onOpenArtist: (artistId: string, artistName: string) => void;
  onOpenAlbum: (album: AlbumSummary) => void;
  onAddToPlaylist: (track: Track) => void;
}

export const ExploreScreen: React.FC<ExploreScreenProps> = ({
  selectedCategoryId,
  onSelectCategory,
  onOpenArtist,
  onOpenAlbum,
  onAddToPlaylist,
}) => {
  const { playTrack } = usePlayer();

  const [data, setData] = useState<CategoryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeCategory = selectedCategoryId
    ? MUSIC_CATEGORIES.find((c) => c.id === selectedCategoryId) || null
    : null;

  useEffect(() => {
    if (!selectedCategoryId) {
      setData(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    musicApi
      .getCategory(selectedCategoryId, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Unable to load category.');
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [selectedCategoryId]);

  if (activeCategory) {
    return (
      <div className="space-y-8 pb-8">
        <button
          type="button"
          onClick={() => onSelectCategory(null)}
          className="inline-flex items-center gap-2 text-sm text-[#B8AED0] hover:text-white transition-colors min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Categories</span>
        </button>

        <section
          style={{
            backgroundImage: `linear-gradient(135deg, ${activeCategory.accentFrom}, ${activeCategory.accentTo})`,
          }}
          className="relative overflow-hidden rounded-3xl border border-white/[0.1] p-6 sm:p-10"
        >
          {activeCategory.coverImage && (
            <>
              <img
                src={activeCategory.coverImage}
                alt={activeCategory.name}
                className="absolute inset-0 w-full h-full object-cover opacity-35 mix-blend-luminosity"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#090612]/90 via-[#0C0818]/75 to-transparent" />
            </>
          )}
          <div className="relative z-10 max-w-xl">
            <p className="text-xs font-medium text-[#D0B3FF]">Curated Channel</p>
            <h1 className="text-3xl sm:text-4xl font-bold text-white mt-1">
              {activeCategory.name}
            </h1>
            <p className="text-sm text-[#CFC6E4] mt-2">{activeCategory.subtitle}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!data?.tracks?.length}
                onClick={() => data?.tracks?.length && playTrack(data.tracks[0], data.tracks)}
                className="h-11 px-5 rounded-xl bg-[#9D5CFF] hover:bg-[#AE74FF] disabled:opacity-45 text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Play All</span>
              </button>
              <button
                type="button"
                disabled={!data?.tracks?.length}
                onClick={() => {
                  if (!data?.tracks?.length) return;
                  const shuffled = [...data.tracks].sort(() => Math.random() - 0.5);
                  playTrack(shuffled[0], shuffled);
                }}
                className="h-11 px-5 rounded-xl bg-white/[0.1] hover:bg-white/[0.16] disabled:opacity-45 text-sm font-medium text-white inline-flex items-center gap-2 transition-colors"
              >
                <Shuffle className="w-4 h-4" />
                <span>Shuffle</span>
              </button>
            </div>
          </div>
        </section>

        {loading && (
          <div className="space-y-2.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-16 rounded-xl bg-[#110D1B] animate-pulse" />
            ))}
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-[#161026] border border-white/[0.08] p-6 text-sm text-[#C4BAD9]">
            {error}
          </div>
        )}

        {!loading && data && (
          <div className="space-y-8">
            <section>
              <h2 className="text-lg font-semibold text-white mb-3">
                Tracks · <span className="font-mono tabular-nums text-[#9C91B5]">{data.tracks.length}</span>
              </h2>
              <div className="rounded-2xl bg-[#100B1A]/85 border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
                {data.tracks.map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    trackList={data.tracks}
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

            {data.albums.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold text-white mb-4">Related Albums</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {data.albums.map((album) => (
                    <button
                      key={album.id}
                      type="button"
                      onClick={() => onOpenAlbum(album)}
                      className="group text-left rounded-2xl p-3 bg-[#110D1B] hover:bg-[#191229] border border-white/[0.06] transition-colors"
                    >
                      <div className="aspect-square w-full mb-3 overflow-hidden rounded-xl">
                        <Artwork src={album.artwork} alt={album.title} className="w-full h-full" rounded="rounded-xl" />
                      </div>
                      <p className="text-sm font-semibold text-white truncate">{album.title}</p>
                      <p className="text-xs text-[#9C91B5] truncate mt-0.5">{album.artist}</p>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-8">
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Explore</h1>
        <p className="text-sm text-[#9C91B5] mt-1">
          Regional Indian languages, global genres, moods, and real-time charts.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {MUSIC_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(cat.id)}
            style={{
              backgroundImage: `linear-gradient(140deg, ${cat.accentFrom}, ${cat.accentTo})`,
            }}
            className="group relative h-36 rounded-2xl p-5 text-left border border-white/[0.08] hover:border-[#B47CFF]/55 overflow-hidden transition-all flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D5CFF]"
          >
            {cat.coverImage && (
              <>
                <img
                  src={cat.coverImage}
                  alt=""
                  className="absolute right-0 bottom-0 w-28 h-28 object-cover opacity-45 group-hover:opacity-65 group-hover:scale-105 transition-all duration-300 rounded-tl-2xl"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0B0714]/85 via-[#0B0714]/45 to-transparent" />
              </>
            )}
            <div className="relative z-10 max-w-[78%]">
              <h2 className="text-lg font-bold text-white leading-tight">{cat.name}</h2>
              <p className="text-xs text-white/70 mt-1.5 line-clamp-2">{cat.subtitle}</p>
            </div>
            <span className="relative z-10 text-xs font-medium text-[#D2B7FF] group-hover:text-white transition-colors">
              Listen now
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
