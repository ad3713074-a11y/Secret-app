import React, { useEffect, useState } from 'react';
import { ArrowLeft, Bookmark, Check, ListMusic, Play, Shuffle, UserCheck, UserPlus } from 'lucide-react';
import type { AlbumSummary, ArtistSummary, Track, UserPlaylist } from '../types/music';
import { musicApi, type AlbumDetailResponse, type ArtistDetailResponse } from '../services/musicApi';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { Artwork } from '../components/Artwork';
import { TrackRow } from '../components/TrackRow';

interface ArtistScreenProps {
  artistId: string;
  artistName: string;
  onBack: () => void;
  onOpenAlbum: (album: AlbumSummary) => void;
  onAddToPlaylist: (track: Track) => void;
}

export const ArtistDetailScreen: React.FC<ArtistScreenProps> = ({
  artistId,
  artistName,
  onBack,
  onOpenAlbum,
  onAddToPlaylist,
}) => {
  const { isArtistFollowed, toggleFollowArtist } = useLibrary();
  const { playTrack } = usePlayer();

  const [data, setData] = useState<ArtistDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    musicApi
      .getArtist(artistId, artistName, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Unable to load artist.');
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [artistId, artistName]);

  const artist: ArtistSummary = data?.artist || {
    id: artistId,
    source: artistId.startsWith('audius:') ? 'audius' : 'itunes',
    name: artistName,
    genre: 'Music',
    artwork: '',
  };
  const followed = isArtistFollowed(artist.id);

  return (
    <div className="space-y-8 pb-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#B8AED0] hover:text-white min-h-[40px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back</span>
      </button>

      <section className="rounded-3xl bg-gradient-to-br from-[#341A63] via-[#170F2B] to-[#0B0714] border border-white/[0.08] p-6 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center gap-6">
        <Artwork src={artist.artwork} alt={artist.name} className="w-28 h-28 sm:w-32 sm:h-32 shadow-2xl" rounded="rounded-full" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-[#D0B3FF]">Artist Profile · {artist.genre}</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mt-1 truncate">{artist.name}</h1>
          {artist.bio && <p className="text-sm text-[#C4BAD9] mt-2 line-clamp-2 max-w-2xl">{artist.bio}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!data?.tracks?.length}
              onClick={() => data?.tracks?.length && playTrack(data.tracks[0], data.tracks)}
              className="h-11 px-5 rounded-xl bg-[#9D5CFF] hover:bg-[#AE74FF] disabled:opacity-40 text-sm font-semibold text-white inline-flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Play Top Tracks</span>
            </button>
            <button
              type="button"
              onClick={() => toggleFollowArtist(artist)}
              className={`h-11 px-4 rounded-xl text-sm font-medium inline-flex items-center gap-2 border transition-colors ${
                followed
                  ? 'bg-[#9D5CFF]/15 border-[#9D5CFF]/50 text-[#D8BEFF]'
                  : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/[0.1] text-white'
              }`}
            >
              {followed ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              <span>{followed ? 'Following' : 'Follow'}</span>
            </button>
          </div>
        </div>
      </section>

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

      {!loading && data && (
        <>
          {data.tracks.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-white mb-3">Popular Songs</h2>
              <div className="rounded-2xl bg-[#100B1A]/85 border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
                {data.tracks.map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    trackList={data.tracks}
                    index={idx}
                    onOpenAlbum={(albumId, albumTitle, artName) =>
                      onOpenAlbum({
                        id: albumId,
                        source: track.source,
                        title: albumTitle,
                        artist: artName,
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

          {data.albums.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-white mb-4">Discography</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {data.albums.map((album) => (
                  <button
                    key={album.id}
                    type="button"
                    onClick={() => onOpenAlbum(album)}
                    className="text-left rounded-2xl p-3 bg-[#110D1B] hover:bg-[#191229] border border-white/[0.06] transition-colors"
                  >
                    <div className="aspect-square w-full mb-3 overflow-hidden rounded-xl">
                      <Artwork src={album.artwork} alt={album.title} className="w-full h-full" rounded="rounded-xl" />
                    </div>
                    <p className="text-sm font-semibold text-white truncate">{album.title}</p>
                    <p className="text-xs text-[#9C91B5] truncate mt-0.5">
                      {album.releaseYear || album.genre}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};

interface AlbumScreenProps {
  album: AlbumSummary;
  onBack: () => void;
  onOpenArtist: (artistId: string, artistName: string) => void;
  onAddToPlaylist: (track: Track) => void;
}

export const AlbumDetailScreen: React.FC<AlbumScreenProps> = ({
  album,
  onBack,
  onOpenArtist,
  onAddToPlaylist,
}) => {
  const { isAlbumSaved, toggleSaveAlbum } = useLibrary();
  const { playTrack } = usePlayer();

  const [data, setData] = useState<AlbumDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    musicApi
      .getAlbum(album.id, album.title, album.artist, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setData(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [album.id, album.title, album.artist]);

  const resolvedAlbum = data?.album || album;
  const saved = isAlbumSaved(resolvedAlbum.id);

  return (
    <div className="space-y-8 pb-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#B8AED0] hover:text-white min-h-[40px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back</span>
      </button>

      <section className="rounded-3xl bg-gradient-to-br from-[#32195E] via-[#150E26] to-[#0A0713] border border-white/[0.08] p-6 sm:p-10 flex flex-col sm:flex-row items-start sm:items-end gap-6">
        <Artwork src={resolvedAlbum.artwork} alt={resolvedAlbum.title} className="w-36 h-36 sm:w-44 sm:h-44 shadow-2xl" rounded="rounded-2xl" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-[#D0B3FF]">
            Album · {resolvedAlbum.genre}
            {resolvedAlbum.releaseYear ? ` · ${resolvedAlbum.releaseYear}` : ''}
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold text-white mt-1">{resolvedAlbum.title}</h1>
          <button
            type="button"
            onClick={() => onOpenArtist(resolvedAlbum.artistId, resolvedAlbum.artist)}
            className="text-sm font-medium text-[#C4BAD9] hover:text-white hover:underline mt-1"
          >
            {resolvedAlbum.artist}
          </button>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!data?.tracks?.length}
              onClick={() => data?.tracks?.length && playTrack(data.tracks[0], data.tracks)}
              className="h-11 px-5 rounded-xl bg-[#9D5CFF] hover:bg-[#AE74FF] disabled:opacity-40 text-sm font-semibold text-white inline-flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Play Album</span>
            </button>
            <button
              type="button"
              onClick={() => toggleSaveAlbum(resolvedAlbum)}
              className={`h-11 px-4 rounded-xl text-sm font-medium inline-flex items-center gap-2 border transition-colors ${
                saved
                  ? 'bg-[#9D5CFF]/15 border-[#9D5CFF]/50 text-[#D8BEFF]'
                  : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/[0.1] text-white'
              }`}
            >
              {saved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              <span>{saved ? 'Saved in Library' : 'Save Album'}</span>
            </button>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-[#110D1B] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-[#100B1A]/85 border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
          {(data?.tracks || []).map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              trackList={data?.tracks || []}
              index={idx}
              onOpenArtist={onOpenArtist}
              onAddToPlaylist={onAddToPlaylist}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface PlaylistDetailScreenProps {
  playlistId: string;
  onBack: () => void;
  onOpenArtist: (artistId: string, artistName: string) => void;
  onOpenAlbum: (album: AlbumSummary) => void;
  onAddToPlaylist: (track: Track) => void;
}

export const PlaylistDetailScreen: React.FC<PlaylistDetailScreenProps> = ({
  playlistId,
  onBack,
  onOpenArtist,
  onOpenAlbum,
  onAddToPlaylist,
}) => {
  const { playlists, removeTrackFromPlaylist } = useLibrary();
  const { playTrack } = usePlayer();

  const playlist: UserPlaylist | undefined = playlists.find((p) => p.id === playlistId);

  if (!playlist) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-[#B8AED0] hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Library</span>
        </button>
        <p className="text-sm text-[#9C91B5]">Playlist not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#B8AED0] hover:text-white min-h-[40px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Library</span>
      </button>

      <section className="rounded-3xl bg-gradient-to-br from-[#351A66] via-[#170F2B] to-[#0B0714] border border-white/[0.08] p-6 sm:p-10 flex flex-col sm:flex-row items-start sm:items-end gap-6">
        {playlist.tracks[0]?.artwork ? (
          <Artwork src={playlist.tracks[0].artwork} alt={playlist.name} className="w-32 h-32 sm:w-40 sm:h-40" rounded="rounded-2xl" />
        ) : (
          <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-2xl bg-[#22143D] border border-white/[0.08] flex items-center justify-center text-[#C69EFF]">
            <ListMusic className="w-12 h-12" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-[#D0B3FF]">Custom Playlist</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mt-1">{playlist.name}</h1>
          {playlist.description && <p className="text-sm text-[#C4BAD9] mt-2">{playlist.description}</p>}
          <p className="text-xs text-[#9C91B5] font-mono tabular-nums mt-2">
            {playlist.tracks.length} {playlist.tracks.length === 1 ? 'song' : 'songs'}
          </p>

          {playlist.tracks.length > 0 && (
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => playTrack(playlist.tracks[0], playlist.tracks)}
                className="h-11 px-5 rounded-xl bg-[#9D5CFF] hover:bg-[#AE74FF] text-sm font-semibold text-white inline-flex items-center gap-2"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Play</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const shuffled = [...playlist.tracks].sort(() => Math.random() - 0.5);
                  playTrack(shuffled[0], shuffled);
                }}
                className="h-11 px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-sm font-medium text-white inline-flex items-center gap-2"
              >
                <Shuffle className="w-4 h-4" />
                <span>Shuffle</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {playlist.tracks.length === 0 ? (
        <div className="rounded-2xl bg-[#110D1B] border border-white/[0.06] p-10 text-center">
          <p className="text-base font-semibold text-white">No tracks in this playlist yet</p>
          <p className="text-sm text-[#9C91B5] mt-1">
            Open the menu (&hellip;) on any song across Home, Search, or Explore and choose Add to Playlist.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#100B1A]/85 border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
          {playlist.tracks.map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              trackList={playlist.tracks}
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
              onRemoveFromPlaylist={(trackId) => removeTrackFromPlaylist(playlist.id, trackId)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
