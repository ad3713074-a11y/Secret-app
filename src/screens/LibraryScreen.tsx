import React, { useState } from 'react';
import { Clock, Disc, ListMusic, Plus, Trash2, User } from 'lucide-react';
import type { AlbumSummary, Track, UserPlaylist } from '../types/music';
import { useLibrary } from '../context/LibraryContext';
import { Artwork } from '../components/Artwork';
import { TrackRow } from '../components/TrackRow';

interface LibraryScreenProps {
  onOpenArtist: (artistId: string, artistName: string) => void;
  onOpenAlbum: (album: AlbumSummary) => void;
  onOpenPlaylist: (playlist: UserPlaylist) => void;
  onAddToPlaylist: (track: Track) => void;
}

type LibraryTab = 'playlists' | 'albums' | 'artists' | 'history';

export const LibraryScreen: React.FC<LibraryScreenProps> = ({
  onOpenArtist,
  onOpenAlbum,
  onOpenPlaylist,
  onAddToPlaylist,
}) => {
  const {
    playlists,
    createPlaylist,
    deletePlaylist,
    savedAlbums,
    followedArtists,
    history,
    clearHistory,
  } = useLibrary();

  const [tab, setTab] = useState<LibraryTab>('playlists');
  const [creating, setCreating] = useState(false);
  const [playlistName, setPlaylistName] = useState('');
  const [playlistDesc, setPlaylistDesc] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playlistName.trim()) return;
    createPlaylist(playlistName, playlistDesc);
    setPlaylistName('');
    setPlaylistDesc('');
    setCreating(false);
  };

  return (
    <div className="space-y-8 pb-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Your Library</h1>
          <p className="text-sm text-[#9C91B5] mt-1">
            {playlists.length} playlists · {savedAlbums.length} albums · {followedArtists.length} artists
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setTab('playlists');
            setCreating((c) => !c);
          }}
          className="h-11 px-4 rounded-xl bg-[#9D5CFF] hover:bg-[#AE74FF] text-sm font-semibold text-white inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>New Playlist</span>
        </button>
      </header>

      {/* Segmented Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#120D1F] border border-white/[0.07] overflow-x-auto max-w-full">
        {(
          [
            ['playlists', 'Playlists'],
            ['albums', 'Saved Albums'],
            ['artists', 'Artists'],
            ['history', 'Listening History'],
          ] as [LibraryTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`h-9 px-4 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              tab === id
                ? 'bg-[#9D5CFF] text-white'
                : 'text-[#A89EC2] hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Create Playlist Form */}
      {creating && tab === 'playlists' && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-[#130E22] border border-white/[0.09] p-5 space-y-3 max-w-xl"
        >
          <h2 className="text-base font-semibold text-white">Create Custom Playlist</h2>
          <input
            type="text"
            value={playlistName}
            onChange={(e) => setPlaylistName(e.target.value)}
            placeholder="Playlist name"
            maxLength={60}
            required
            className="w-full h-11 px-3.5 rounded-xl bg-[#090612] border border-white/[0.1] text-sm text-white placeholder:text-[#74698D] focus:outline-none focus:border-[#9D5CFF]"
          />
          <input
            type="text"
            value={playlistDesc}
            onChange={(e) => setPlaylistDesc(e.target.value)}
            placeholder="Short description (optional)"
            maxLength={160}
            className="w-full h-11 px-3.5 rounded-xl bg-[#090612] border border-white/[0.1] text-sm text-white placeholder:text-[#74698D] focus:outline-none focus:border-[#9D5CFF]"
          />
          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="h-10 px-4 rounded-xl bg-[#9D5CFF] hover:bg-[#AE74FF] text-sm font-semibold text-white"
            >
              Create Playlist
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="h-10 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-sm text-[#CFC6E4]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Playlists Tab */}
      {tab === 'playlists' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {playlists.map((pl) => {
            const cover = pl.tracks[0]?.artwork;
            return (
              <div
                key={pl.id}
                className="group relative rounded-2xl p-4 bg-[#110D1B] hover:bg-[#191229] border border-white/[0.06] transition-colors flex items-center gap-4"
              >
                <button
                  type="button"
                  onClick={() => onOpenPlaylist(pl)}
                  className="flex items-center gap-4 flex-1 min-w-0 text-left"
                >
                  {cover ? (
                    <Artwork src={cover} alt={pl.name} className="w-16 h-16" rounded="rounded-xl" />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-[#351B61] to-[#130C22] border border-white/[0.08] flex items-center justify-center text-[#C69EFF] shrink-0">
                      <ListMusic className="w-6 h-6" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-white truncate">{pl.name}</h3>
                    <p className="text-xs text-[#9C91B5] truncate mt-0.5">
                      {pl.description || 'Custom playlist'}
                    </p>
                    <p className="text-xs text-[#7E7398] font-mono tabular-nums mt-1">
                      {pl.tracks.length} {pl.tracks.length === 1 ? 'track' : 'tracks'}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => deletePlaylist(pl.id)}
                  aria-label={`Delete playlist ${pl.name}`}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#7E7398] hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Saved Albums Tab */}
      {tab === 'albums' && (
        <>
          {savedAlbums.length === 0 ? (
            <div className="rounded-2xl bg-[#110D1B] border border-white/[0.06] p-10 text-center">
              <Disc className="w-8 h-8 text-[#8B80A3] mx-auto mb-3" />
              <p className="text-base font-semibold text-white">No saved albums yet</p>
              <p className="text-sm text-[#9C91B5] mt-1">
                Open any album from Home, Search, or Explore and tap Save Album.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {savedAlbums.map((album) => (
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
                  <p className="text-xs text-[#9C91B5] truncate mt-0.5">{album.artist}</p>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Followed Artists Tab */}
      {tab === 'artists' && (
        <>
          {followedArtists.length === 0 ? (
            <div className="rounded-2xl bg-[#110D1B] border border-white/[0.06] p-10 text-center">
              <User className="w-8 h-8 text-[#8B80A3] mx-auto mb-3" />
              <p className="text-base font-semibold text-white">No followed artists yet</p>
              <p className="text-sm text-[#9C91B5] mt-1">
                Tap any artist name to open their profile and follow their catalog.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {followedArtists.map((artist) => (
                <button
                  key={artist.id}
                  type="button"
                  onClick={() => onOpenArtist(artist.id, artist.name)}
                  className="rounded-2xl p-4 bg-[#110D1B] hover:bg-[#191229] border border-white/[0.06] text-center transition-colors"
                >
                  <Artwork
                    src={artist.artwork}
                    alt={artist.name}
                    className="w-24 h-24 mx-auto mb-3"
                    rounded="rounded-full"
                  />
                  <p className="text-sm font-semibold text-white truncate">{artist.name}</p>
                  <p className="text-xs text-[#8B80A3] truncate mt-0.5">{artist.genre}</p>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* History Tab */}
      {tab === 'history' && (
        <div className="space-y-4">
          {history.length > 0 && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#9C91B5] font-mono tabular-nums">
                {history.length} recently streamed tracks
              </p>
              <button
                type="button"
                onClick={clearHistory}
                className="text-xs font-medium text-rose-300 hover:text-rose-200"
              >
                Clear History
              </button>
            </div>
          )}

          {history.length === 0 ? (
            <div className="rounded-2xl bg-[#110D1B] border border-white/[0.06] p-10 text-center">
              <Clock className="w-8 h-8 text-[#8B80A3] mx-auto mb-3" />
              <p className="text-base font-semibold text-white">No listening history yet</p>
              <p className="text-sm text-[#9C91B5] mt-1">
                Tracks you play will appear here unless Private Session is enabled.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#100B1A]/85 border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
              {history.map((entry, idx) => (
                <TrackRow
                  key={`${entry.track.id}-${entry.playedAt}`}
                  track={entry.track}
                  trackList={history.map((h) => h.track)}
                  index={idx}
                  onOpenArtist={onOpenArtist}
                  onOpenAlbum={(albumId, albumTitle, artistName) =>
                    onOpenAlbum({
                      id: albumId,
                      source: entry.track.source,
                      title: albumTitle,
                      artist: artistName,
                      artistId: entry.track.artistId,
                      artwork: entry.track.artwork,
                      genre: entry.track.genre,
                      releaseYear: entry.track.releaseYear,
                    })
                  }
                  onAddToPlaylist={onAddToPlaylist}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
