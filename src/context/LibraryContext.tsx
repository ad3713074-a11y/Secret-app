import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AlbumSummary,
  ArtistSummary,
  DownloadedTrackMeta,
  HistoryEntry,
  Track,
  UserPlaylist,
  UserProfile,
} from '../types/music';
import { offlineStore } from '../services/offlineStore';

const STORAGE_KEYS = {
  favorites: 'secret_music_favorites_v1',
  playlists: 'secret_music_playlists_v1',
  savedAlbums: 'secret_music_albums_v1',
  followedArtists: 'secret_music_artists_v1',
  history: 'secret_music_history_v1',
  downloads: 'secret_music_downloads_v1',
  recentSearches: 'secret_music_recent_searches_v1',
  profile: 'secret_music_profile_v1',
};

const DEFAULT_PROFILE: UserProfile = {
  displayName: 'Midnight Listener',
  handle: '@secret_member',
  bio: 'Curating late-night lo-fi, velvet Bollywood, and studio acoustics.',
  isPremium: true,
  premiumPlan: 'studio',
  audioQuality: 'high',
  crossfadeSeconds: 0,
  normalizeVolume: true,
  privateSession: false,
  recordHistory: true,
  allowExplicit: true,
  dataSaver: false,
};

const DEFAULT_PLAYLISTS: UserPlaylist[] = [
  {
    id: 'pl-midnight-velvet',
    name: 'Midnight Velvet',
    description: 'Atmospheric late-night vocals and deep acoustic cuts.',
    createdAt: Date.now() - 86400000 * 3,
    updatedAt: Date.now() - 86400000,
    tracks: [],
  },
  {
    id: 'pl-deep-focus',
    name: 'Obsidian Focus',
    description: 'Instrumental beats and classical piano for uninterrupted flow.',
    createdAt: Date.now() - 86400000 * 2,
    updatedAt: Date.now() - 86400000,
    tracks: [],
  },
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

interface LibraryContextValue {
  favorites: Track[];
  isFavorite: (trackId: string) => boolean;
  toggleFavorite: (track: Track) => void;

  playlists: UserPlaylist[];
  createPlaylist: (name: string, description?: string) => UserPlaylist;
  deletePlaylist: (playlistId: string) => void;
  addTrackToPlaylist: (playlistId: string, track: Track) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;

  savedAlbums: AlbumSummary[];
  isAlbumSaved: (albumId: string) => boolean;
  toggleSaveAlbum: (album: AlbumSummary) => void;

  followedArtists: ArtistSummary[];
  isArtistFollowed: (artistId: string) => boolean;
  toggleFollowArtist: (artist: ArtistSummary) => void;

  history: HistoryEntry[];
  recordPlay: (track: Track) => void;
  clearHistory: () => void;

  downloads: DownloadedTrackMeta[];
  downloadingIds: Record<string, number>;
  isDownloaded: (trackId: string) => boolean;
  downloadTrack: (track: Track) => Promise<{ ok: boolean; message: string }>;
  removeDownload: (trackId: string) => Promise<void>;
  clearAllDownloads: () => Promise<void>;

  recentSearches: string[];
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;

  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;

  toastMessage: string | null;
  showToast: (message: string) => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [favorites, setFavorites] = useState<Track[]>(() =>
    readStorage<Track[]>(STORAGE_KEYS.favorites, []),
  );
  const [playlists, setPlaylists] = useState<UserPlaylist[]>(() =>
    readStorage<UserPlaylist[]>(STORAGE_KEYS.playlists, DEFAULT_PLAYLISTS),
  );
  const [savedAlbums, setSavedAlbums] = useState<AlbumSummary[]>(() =>
    readStorage<AlbumSummary[]>(STORAGE_KEYS.savedAlbums, []),
  );
  const [followedArtists, setFollowedArtists] = useState<ArtistSummary[]>(() =>
    readStorage<ArtistSummary[]>(STORAGE_KEYS.followedArtists, []),
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    readStorage<HistoryEntry[]>(STORAGE_KEYS.history, []),
  );
  const [downloads, setDownloads] = useState<DownloadedTrackMeta[]>(() =>
    readStorage<DownloadedTrackMeta[]>(STORAGE_KEYS.downloads, []),
  );
  const [downloadingIds, setDownloadingIds] = useState<Record<string, number>>({});
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.recentSearches, []),
  );
  const [profile, setProfile] = useState<UserProfile>(() =>
    readStorage<UserProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE),
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2800);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => writeStorage(STORAGE_KEYS.favorites, favorites), [favorites]);
  useEffect(() => writeStorage(STORAGE_KEYS.playlists, playlists), [playlists]);
  useEffect(() => writeStorage(STORAGE_KEYS.savedAlbums, savedAlbums), [savedAlbums]);
  useEffect(() => writeStorage(STORAGE_KEYS.followedArtists, followedArtists), [followedArtists]);
  useEffect(() => writeStorage(STORAGE_KEYS.history, history), [history]);
  useEffect(() => writeStorage(STORAGE_KEYS.downloads, downloads), [downloads]);
  useEffect(() => writeStorage(STORAGE_KEYS.recentSearches, recentSearches), [recentSearches]);
  useEffect(() => writeStorage(STORAGE_KEYS.profile, profile), [profile]);

  const favoriteIds = useMemo(() => new Set(favorites.map((t) => t.id)), [favorites]);
  const savedAlbumIds = useMemo(() => new Set(savedAlbums.map((a) => a.id)), [savedAlbums]);
  const followedArtistIds = useMemo(() => new Set(followedArtists.map((a) => a.id)), [followedArtists]);
  const downloadedIds = useMemo(() => new Set(downloads.map((d) => d.track.id)), [downloads]);

  const isFavorite = useCallback((id: string) => favoriteIds.has(id), [favoriteIds]);
  const isAlbumSaved = useCallback((id: string) => savedAlbumIds.has(id), [savedAlbumIds]);
  const isArtistFollowed = useCallback((id: string) => followedArtistIds.has(id), [followedArtistIds]);
  const isDownloaded = useCallback((id: string) => downloadedIds.has(id), [downloadedIds]);

  const toggleFavorite = useCallback(
    (track: Track) => {
      setFavorites((prev) => {
        const exists = prev.some((t) => t.id === track.id);
        if (exists) {
          showToast(`Removed "${track.title}" from Favorites`);
          return prev.filter((t) => t.id !== track.id);
        }
        showToast(`Added "${track.title}" to Favorites`);
        return [track, ...prev];
      });
    },
    [showToast],
  );

  const createPlaylist = useCallback(
    (name: string, description = ''): UserPlaylist => {
      const cleanName = name.trim().slice(0, 60) || 'Untitled Playlist';
      const now = Date.now();
      const created: UserPlaylist = {
        id: `pl-${now}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        description: description.trim().slice(0, 160),
        createdAt: now,
        updatedAt: now,
        tracks: [],
      };
      setPlaylists((prev) => [created, ...prev]);
      showToast(`Created playlist "${cleanName}"`);
      return created;
    },
    [showToast],
  );

  const deletePlaylist = useCallback(
    (playlistId: string) => {
      setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      showToast('Playlist deleted');
    },
    [showToast],
  );

  const addTrackToPlaylist = useCallback(
    (playlistId: string, track: Track) => {
      setPlaylists((prev) =>
        prev.map((p) => {
          if (p.id !== playlistId) return p;
          if (p.tracks.some((t) => t.id === track.id)) {
            showToast(`Already in "${p.name}"`);
            return p;
          }
          showToast(`Added to "${p.name}"`);
          return {
            ...p,
            updatedAt: Date.now(),
            tracks: [track, ...p.tracks],
          };
        }),
      );
    },
    [showToast],
  );

  const removeTrackFromPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((p) => {
          if (p.id !== playlistId) return p;
          return {
            ...p,
            updatedAt: Date.now(),
            tracks: p.tracks.filter((t) => t.id !== trackId),
          };
        }),
      );
      showToast('Removed from playlist');
    },
    [showToast],
  );

  const toggleSaveAlbum = useCallback(
    (album: AlbumSummary) => {
      setSavedAlbums((prev) => {
        const exists = prev.some((a) => a.id === album.id);
        if (exists) {
          showToast(`Removed "${album.title}" from Library`);
          return prev.filter((a) => a.id !== album.id);
        }
        showToast(`Saved "${album.title}" to Library`);
        return [album, ...prev];
      });
    },
    [showToast],
  );

  const toggleFollowArtist = useCallback(
    (artist: ArtistSummary) => {
      setFollowedArtists((prev) => {
        const exists = prev.some((a) => a.id === artist.id);
        if (exists) {
          showToast(`Unfollowed ${artist.name}`);
          return prev.filter((a) => a.id !== artist.id);
        }
        showToast(`Following ${artist.name}`);
        return [artist, ...prev];
      });
    },
    [showToast],
  );

  const recordPlay = useCallback(
    (track: Track) => {
      if (profile.privateSession || !profile.recordHistory) return;
      setHistory((prev) => {
        const filtered = prev.filter((item) => item.track.id !== track.id);
        return [{ track, playedAt: Date.now() }, ...filtered].slice(0, 60);
      });
    },
    [profile.privateSession, profile.recordHistory],
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    showToast('Listening history cleared');
  }, [showToast]);

  const downloadTrack = useCallback(
    async (track: Track): Promise<{ ok: boolean; message: string }> => {
      if (!track.downloadable || !track.downloadUrl) {
        const msg = 'Offline download is only available for artist-authorized tracks.';
        showToast(msg);
        return { ok: false, message: msg };
      }
      if (downloadedIds.has(track.id)) {
        return { ok: true, message: 'Already downloaded for offline playback.' };
      }

      setDownloadingIds((prev) => ({ ...prev, [track.id]: 15 }));
      try {
        const resp = await fetch(track.downloadUrl);
        if (!resp.ok) {
          throw new Error(`Rights verification or download failed (${resp.status}).`);
        }

        const totalBytes = Number(resp.headers.get('content-length') || 0);
        const contentType = resp.headers.get('content-type') || 'audio/mpeg';

        let blob: Blob;
        if (resp.body && totalBytes > 0) {
          const reader = resp.body.getReader();
          const chunks: Uint8Array[] = [];
          let received = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              chunks.push(value);
              received += value.length;
              const pct = Math.min(95, Math.max(15, Math.round((received / totalBytes) * 100)));
              setDownloadingIds((prev) => ({ ...prev, [track.id]: pct }));
            }
          }
          blob = new Blob(chunks as BlobPart[], { type: contentType });
        } else {
          setDownloadingIds((prev) => ({ ...prev, [track.id]: 60 }));
          blob = await resp.blob();
        }

        await offlineStore.saveTrackAudio(track.id, blob);
        const meta: DownloadedTrackMeta = {
          track,
          downloadedAt: Date.now(),
          sizeBytes: blob.size,
          mimeType: blob.type || contentType,
        };
        setDownloads((prev) => [meta, ...prev.filter((d) => d.track.id !== track.id)]);
        showToast(`Downloaded "${track.title}" for offline playback`);
        return { ok: true, message: 'Downloaded successfully.' };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Download failed.';
        showToast(msg);
        return { ok: false, message: msg };
      } finally {
        setDownloadingIds((prev) => {
          const next = { ...prev };
          delete next[track.id];
          return next;
        });
      }
    },
    [downloadedIds, showToast],
  );

  const removeDownload = useCallback(
    async (trackId: string) => {
      await offlineStore.deleteTrackAudio(trackId);
      setDownloads((prev) => prev.filter((d) => d.track.id !== trackId));
      showToast('Removed offline file');
    },
    [showToast],
  );

  const clearAllDownloads = useCallback(async () => {
    await offlineStore.clearAll();
    setDownloads([]);
    showToast('Cleared all offline downloads');
  }, [showToast]);

  const addRecentSearch = useCallback((query: string) => {
    const clean = query.trim();
    if (!clean) return;
    setRecentSearches((prev) => [clean, ...prev.filter((q) => q.toLowerCase() !== clean.toLowerCase())].slice(0, 8));
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  const value = useMemo<LibraryContextValue>(
    () => ({
      favorites,
      isFavorite,
      toggleFavorite,
      playlists,
      createPlaylist,
      deletePlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      savedAlbums,
      isAlbumSaved,
      toggleSaveAlbum,
      followedArtists,
      isArtistFollowed,
      toggleFollowArtist,
      history,
      recordPlay,
      clearHistory,
      downloads,
      downloadingIds,
      isDownloaded,
      downloadTrack,
      removeDownload,
      clearAllDownloads,
      recentSearches,
      addRecentSearch,
      clearRecentSearches,
      profile,
      updateProfile,
      toastMessage,
      showToast,
    }),
    [
      favorites,
      isFavorite,
      toggleFavorite,
      playlists,
      createPlaylist,
      deletePlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      savedAlbums,
      isAlbumSaved,
      toggleSaveAlbum,
      followedArtists,
      isArtistFollowed,
      toggleFollowArtist,
      history,
      recordPlay,
      clearHistory,
      downloads,
      downloadingIds,
      isDownloaded,
      downloadTrack,
      removeDownload,
      clearAllDownloads,
      recentSearches,
      addRecentSearch,
      clearRecentSearches,
      profile,
      updateProfile,
      toastMessage,
      showToast,
    ],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
};

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used within LibraryProvider');
  return ctx;
}
