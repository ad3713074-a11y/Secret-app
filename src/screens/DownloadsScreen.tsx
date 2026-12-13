import React, { useEffect, useState } from 'react';
import { Check, Download, HardDrive, Loader2, Play, ShieldCheck, Trash2 } from 'lucide-react';
import type { AlbumSummary, Track } from '../types/music';
import { formatBytes, formatDuration, musicApi } from '../services/musicApi';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { Artwork } from '../components/Artwork';

interface DownloadsScreenProps {
  onOpenArtist: (artistId: string, artistName: string) => void;
  onOpenAlbum: (album: AlbumSummary) => void;
}

export const DownloadsScreen: React.FC<DownloadsScreenProps> = ({ onOpenArtist }) => {
  const {
    downloads,
    downloadingIds,
    isDownloaded,
    downloadTrack,
    removeDownload,
    clearAllDownloads,
  } = useLibrary();
  const { currentTrack, isPlaying, playTrack, togglePlay } = usePlayer();

  const [authorizedCatalog, setAuthorizedCatalog] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    musicApi
      .getDownloadable('', controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setAuthorizedCatalog(res.tracks || []);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Unable to fetch downloadable tracks.');
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, []);

  const totalBytes = downloads.reduce((sum, item) => sum + (item.sizeBytes || 0), 0);

  return (
    <div className="space-y-10 pb-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Downloads</h1>
          <p className="text-sm text-[#9C91B5] mt-1">
            Offline playback strictly for tracks where the artist and license permit downloads.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-[#B8AED0]">
          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
            <HardDrive className="w-4 h-4 text-[#B47CFF]" />
            {formatBytes(totalBytes)} stored offline
          </span>
          {downloads.length > 0 && (
            <button
              type="button"
              onClick={clearAllDownloads}
              className="text-rose-300 hover:text-rose-200 font-medium"
            >
              Clear All
            </button>
          )}
        </div>
      </header>

      {/* Licensing notice */}
      <div className="rounded-2xl bg-[#130E22] border border-white/[0.08] p-4 sm:p-5 flex items-start gap-3.5">
        <ShieldCheck className="w-5 h-5 text-[#B47CFF] shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-[#C4BAD9] leading-relaxed">
          <span className="font-semibold text-white">Copyright &amp; Licensing Integrity:</span>{' '}
          SECRET MUSIC verifies artist download authorization on the server before caching any audio file locally in IndexedDB. Licensed preview tracks are stream-only and never offer fake offline downloads.
        </div>
      </div>

      {/* Saved Offline Library */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">
            Saved Offline · <span className="font-mono tabular-nums text-[#9C91B5]">{downloads.length}</span>
          </h2>
          {downloads.length > 0 && (
            <button
              type="button"
              onClick={() =>
                playTrack(
                  downloads[0].track,
                  downloads.map((d) => d.track),
                )
              }
              className="h-10 px-4 rounded-xl bg-[#9D5CFF] hover:bg-[#AE74FF] text-xs font-semibold text-white inline-flex items-center gap-2 transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Play Offline Queue</span>
            </button>
          )}
        </div>

        {downloads.length === 0 ? (
          <div className="rounded-2xl bg-[#100B1A] border border-white/[0.06] p-8 text-center">
            <Download className="w-7 h-7 text-[#8B80A3] mx-auto mb-2.5" />
            <p className="text-sm font-semibold text-white">No offline tracks stored yet</p>
            <p className="text-xs text-[#9C91B5] mt-1">
              Download any artist-authorized track below to cache its audio locally for offline listening.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#100B1A]/85 border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
            {downloads.map((entry) => {
              const isCurrent = currentTrack?.id === entry.track.id;
              return (
                <div
                  key={entry.track.id}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.04] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() =>
                      isCurrent
                        ? togglePlay()
                        : playTrack(
                            entry.track,
                            downloads.map((d) => d.track),
                          )
                    }
                    className="relative shrink-0"
                  >
                    <Artwork
                      src={entry.track.artworkSmall || entry.track.artwork}
                      alt={entry.track.title}
                      className="w-12 h-12"
                      rounded="rounded-lg"
                    />
                  </button>
                  <div
                    className="min-w-0 flex-1 cursor-pointer"
                    onClick={() =>
                      isCurrent
                        ? togglePlay()
                        : playTrack(
                            entry.track,
                            downloads.map((d) => d.track),
                          )
                    }
                  >
                    <p className={`text-sm font-semibold truncate ${isCurrent ? 'text-[#C69EFF]' : 'text-white'}`}>
                      {entry.track.title}
                    </p>
                    <p className="text-xs text-[#9C91B5] truncate mt-0.5">
                      {entry.track.artist} · {formatBytes(entry.sizeBytes)} · Offline Ready
                    </p>
                  </div>
                  <span className="hidden sm:inline text-xs font-mono tabular-nums text-[#8B80A3]">
                    {formatDuration(entry.track.duration)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeDownload(entry.track.id)}
                    aria-label={`Remove offline download ${entry.track.title}`}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#8B80A3] hover:text-rose-300 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Browse Authorized Downloadable Tracks */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Authorized Downloadable Catalog</h2>
          <p className="text-xs text-[#9C91B5] mt-0.5">
            Full-length tracks released with explicit artist download permissions
          </p>
        </div>

        {loading && (
          <div className="space-y-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-16 rounded-xl bg-[#110D1B] animate-pulse" />
            ))}
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-[#161026] border border-white/[0.08] p-5 text-sm text-[#C4BAD9]">
            {error}
          </div>
        )}

        {!loading && !error && authorizedCatalog.length === 0 && (
          <div className="rounded-2xl bg-[#110D1B] border border-white/[0.06] p-8 text-center text-sm text-[#9C91B5]">
            No downloadable tracks returned right now. Please refresh in a moment.
          </div>
        )}

        {!loading && authorizedCatalog.length > 0 && (
          <div className="rounded-2xl bg-[#100B1A]/85 border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
            {authorizedCatalog.map((track) => {
              const downloaded = isDownloaded(track.id);
              const pct = downloadingIds[track.id];
              const isCurrent = currentTrack?.id === track.id;

              return (
                <div
                  key={track.id}
                  className="flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-white/[0.04] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => (isCurrent ? togglePlay() : playTrack(track, authorizedCatalog))}
                    className="shrink-0"
                  >
                    <Artwork src={track.artworkSmall || track.artwork} alt={track.title} className="w-12 h-12" rounded="rounded-lg" />
                  </button>

                  <div
                    className="min-w-0 flex-1 cursor-pointer"
                    onClick={() => (isCurrent ? togglePlay() : playTrack(track, authorizedCatalog))}
                  >
                    <p className={`text-sm font-semibold truncate ${isCurrent && isPlaying ? 'text-[#C69EFF]' : 'text-white'}`}>
                      {track.title}
                    </p>
                    <p className="text-xs text-[#9C91B5] truncate mt-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenArtist(track.artistId, track.artist);
                        }}
                        className="hover:text-white hover:underline"
                      >
                        {track.artist}
                      </button>
                      {' · '}
                      {track.genre}
                      {' · '}
                      <span className="font-mono tabular-nums">{formatDuration(track.duration)}</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={downloaded || typeof pct === 'number'}
                    onClick={() => downloadTrack(track)}
                    className={`h-10 px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                      downloaded
                        ? 'bg-[#9D5CFF]/15 text-[#C69EFF]'
                        : 'bg-white/[0.07] hover:bg-[#9D5CFF] text-white'
                    }`}
                  >
                    {typeof pct === 'number' ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span className="font-mono tabular-nums">{pct}%</span>
                      </>
                    ) : downloaded ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Saved</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
