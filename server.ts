import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const AUDIUS_APP_NAME = 'SECRET_MUSIC';

interface CachedValue<T> {
  value: T;
  expiresAt: number;
}

const cache = new Map<string, CachedValue<unknown>>();

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T, ttlMs = 5 * 60 * 1000): void {
  if (cache.size > 200) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

interface NormalizedTrack {
  id: string;
  source: 'audius' | 'itunes';
  sourceId: string;
  title: string;
  artist: string;
  artistId: string;
  album: string;
  albumId: string;
  artwork: string;
  artworkSmall: string;
  duration: number;
  streamUrl: string;
  downloadable: boolean;
  downloadUrl?: string;
  licenseLabel: string;
  genre: string;
  releaseYear?: number;
  isFullTrack: boolean;
  playCount?: number;
  externalUrl?: string;
}

interface NormalizedAlbum {
  id: string;
  source: 'audius' | 'itunes';
  title: string;
  artist: string;
  artistId: string;
  artwork: string;
  releaseYear?: number;
  genre: string;
  trackCount?: number;
}

interface NormalizedArtist {
  id: string;
  source: 'audius' | 'itunes';
  name: string;
  genre: string;
  artwork: string;
  bio?: string;
  followerCount?: number;
}

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

let cachedAudiusHost: { host: string; expiresAt: number } | null = null;

async function fetchJsonWithTimeout(url: string, timeoutMs = 8000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'SECRET-MUSIC/1.0 (https://secretmusic.app)',
      },
    });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} for ${url}`);
    }
    return await resp.json();
  } finally {
    clearTimeout(timer);
  }
}

async function getAudiusHost(): Promise<string | null> {
  if (cachedAudiusHost && Date.now() < cachedAudiusHost.expiresAt) {
    return cachedAudiusHost.host;
  }
  try {
    const data = (await fetchJsonWithTimeout('https://api.audius.co', 5000)) as {
      data?: string[];
    };
    const hosts = Array.isArray(data?.data) ? data.data : [];
    const selected = hosts.find((h) => typeof h === 'string' && h.startsWith('https://'));
    if (selected) {
      cachedAudiusHost = { host: selected.replace(/\/+$/, ''), expiresAt: Date.now() + 10 * 60 * 1000 };
      return cachedAudiusHost.host;
    }
  } catch {
    // Fallback to Audius public discovery endpoint
  }
  const fallback = 'https://discoveryprovider.audius.co';
  cachedAudiusHost = { host: fallback, expiresAt: Date.now() + 3 * 60 * 1000 };
  return fallback;
}

function upgradeItunesArtwork(url: string | undefined, size = 600): string {
  if (!url) return '';
  return url.replace(/\d+x\d+bb\./, `${size}x${size}bb.`);
}

function normalizeItunesTrack(raw: Record<string, unknown>): NormalizedTrack | null {
  const previewUrl = typeof raw.previewUrl === 'string' ? raw.previewUrl : '';
  const trackId = raw.trackId ? String(raw.trackId) : '';
  if (!previewUrl || !trackId) return null;

  const title = typeof raw.trackName === 'string' ? raw.trackName : 'Untitled';
  const artist = typeof raw.artistName === 'string' ? raw.artistName : 'Unknown Artist';
  const artistId = raw.artistId ? `itunes:${raw.artistId}` : `itunes:artist-${encodeURIComponent(artist)}`;
  const album = typeof raw.collectionName === 'string' ? raw.collectionName : title;
  const albumId = raw.collectionId ? `itunes:${raw.collectionId}` : `itunes:album-${trackId}`;
  const rawArt = typeof raw.artworkUrl100 === 'string' ? raw.artworkUrl100 : '';
  const releaseDate = typeof raw.releaseDate === 'string' ? raw.releaseDate : '';
  const releaseYear = releaseDate ? Number(releaseDate.slice(0, 4)) || undefined : undefined;
  const durationMs = typeof raw.trackTimeMillis === 'number' ? raw.trackTimeMillis : 30000;

  return {
    id: `itunes:${trackId}`,
    source: 'itunes',
    sourceId: trackId,
    title,
    artist,
    artistId,
    album,
    albumId,
    artwork: upgradeItunesArtwork(rawArt, 600),
    artworkSmall: upgradeItunesArtwork(rawArt, 150),
    duration: Math.max(15, Math.min(30, Math.round(durationMs / 1000) || 30)),
    streamUrl: previewUrl,
    downloadable: false,
    licenseLabel: 'Official Preview · Licensed Catalog',
    genre: typeof raw.primaryGenreName === 'string' ? raw.primaryGenreName : 'Music',
    releaseYear,
    isFullTrack: false,
    externalUrl: typeof raw.trackViewUrl === 'string' ? raw.trackViewUrl : undefined,
  };
}

function normalizeAudiusTrack(raw: Record<string, unknown>): NormalizedTrack | null {
  const id = typeof raw.id === 'string' ? raw.id : '';
  if (!id || !SAFE_ID_RE.test(id)) return null;

  const user = (raw.user && typeof raw.user === 'object' ? raw.user : {}) as Record<string, unknown>;
  const artworkObj = (raw.artwork && typeof raw.artwork === 'object' ? raw.artwork : {}) as Record<string, unknown>;
  const artLarge =
    (typeof artworkObj['1000x1000'] === 'string' && artworkObj['1000x1000']) ||
    (typeof artworkObj['480x480'] === 'string' && artworkObj['480x480']) ||
    (typeof artworkObj['150x150'] === 'string' && artworkObj['150x150']) ||
    '';
  const artSmall =
    (typeof artworkObj['150x150'] === 'string' && artworkObj['150x150']) ||
    (typeof artworkObj['480x480'] === 'string' && artworkObj['480x480']) ||
    artLarge;

  const duration = typeof raw.duration === 'number' && raw.duration > 0 ? Math.round(raw.duration) : 180;
  const isDownloadable = Boolean(raw.is_downloadable);
  const artistName = typeof user.name === 'string' ? user.name : 'Independent Artist';
  const artistId = typeof user.id === 'string' ? `audius:${user.id}` : `audius:user-${id}`;
  const releaseDate = typeof raw.release_date === 'string' ? raw.release_date : '';
  const releaseYear = releaseDate ? Number(releaseDate.slice(0, 4)) || undefined : undefined;
  const genre = typeof raw.genre === 'string' && raw.genre ? raw.genre : 'Electronic';

  return {
    id: `audius:${id}`,
    source: 'audius',
    sourceId: id,
    title: typeof raw.title === 'string' ? raw.title : 'Untitled Track',
    artist: artistName,
    artistId,
    album: typeof raw.mood === 'string' && raw.mood ? `${raw.mood} Sessions` : `${artistName} Singles`,
    albumId: `audius:single-${id}`,
    artwork: artLarge,
    artworkSmall: artSmall,
    duration,
    streamUrl: `/api/music/audius/stream/${encodeURIComponent(id)}`,
    downloadable: isDownloadable,
    downloadUrl: isDownloadable ? `/api/music/audius/download/${encodeURIComponent(id)}` : undefined,
    licenseLabel: isDownloadable
      ? 'Artist-Authorized Full Track · Offline Download Permitted'
      : 'Full-Length Open Stream · Artist Licensed',
    genre,
    releaseYear,
    isFullTrack: true,
    playCount: typeof raw.play_count === 'number' ? raw.play_count : undefined,
    externalUrl: typeof raw.permalink === 'string' ? `https://audius.co${raw.permalink}` : undefined,
  };
}

async function searchItunesSongs(term: string, country = 'US', limit = 16): Promise<NormalizedTrack[]> {
  const cacheKey = `itunes:songs:${country}:${limit}:${term.toLowerCase()}`;
  const cached = getCached<NormalizedTrack[]>(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({
    term,
    media: 'music',
    entity: 'song',
    country,
    limit: String(limit),
  });
  try {
    const data = (await fetchJsonWithTimeout(`https://itunes.apple.com/search?${params.toString()}`, 7000)) as {
      results?: Record<string, unknown>[];
    };
    const results = Array.isArray(data?.results) ? data.results : [];
    const seen = new Set<string>();
    const tracks: NormalizedTrack[] = [];
    for (const item of results) {
      const t = normalizeItunesTrack(item);
      if (t && !seen.has(t.id)) {
        seen.add(t.id);
        tracks.push(t);
      }
    }
    setCached(cacheKey, tracks);
    return tracks;
  } catch {
    return [];
  }
}

async function searchItunesAlbums(term: string, country = 'US', limit = 10): Promise<NormalizedAlbum[]> {
  const cacheKey = `itunes:albums:${country}:${limit}:${term.toLowerCase()}`;
  const cached = getCached<NormalizedAlbum[]>(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({
    term,
    media: 'music',
    entity: 'album',
    country,
    limit: String(limit),
  });
  try {
    const data = (await fetchJsonWithTimeout(`https://itunes.apple.com/search?${params.toString()}`, 7000)) as {
      results?: Record<string, unknown>[];
    };
    const results = Array.isArray(data?.results) ? data.results : [];
    const albums: NormalizedAlbum[] = results
      .filter((r) => r.collectionId && r.collectionName)
      .map((r) => ({
        id: `itunes:${r.collectionId}`,
        source: 'itunes' as const,
        title: String(r.collectionName),
        artist: String(r.artistName || 'Various Artists'),
        artistId: r.artistId ? `itunes:${r.artistId}` : `itunes:artist-${encodeURIComponent(String(r.artistName || ''))}`,
        artwork: upgradeItunesArtwork(typeof r.artworkUrl100 === 'string' ? r.artworkUrl100 : '', 600),
        releaseYear: typeof r.releaseDate === 'string' ? Number(r.releaseDate.slice(0, 4)) || undefined : undefined,
        genre: typeof r.primaryGenreName === 'string' ? r.primaryGenreName : 'Album',
        trackCount: typeof r.trackCount === 'number' ? r.trackCount : undefined,
      }));
    setCached(cacheKey, albums);
    return albums;
  } catch {
    return [];
  }
}

async function fetchAudiusTrending(genre?: string, limit = 16): Promise<NormalizedTrack[]> {
  const cacheKey = `audius:trending:${genre || 'all'}:${limit}`;
  const cached = getCached<NormalizedTrack[]>(cacheKey);
  if (cached) return cached;

  const host = await getAudiusHost();
  if (!host) return [];
  const params = new URLSearchParams({ app_name: AUDIUS_APP_NAME, limit: String(limit) });
  if (genre) params.set('genre', genre);

  try {
    const data = (await fetchJsonWithTimeout(`${host}/v1/tracks/trending?${params.toString()}`, 7000)) as {
      data?: Record<string, unknown>[];
    };
    const list = Array.isArray(data?.data) ? data.data : [];
    const tracks = list.map(normalizeAudiusTrack).filter((t): t is NormalizedTrack => t !== null);
    setCached(cacheKey, tracks);
    return tracks;
  } catch {
    return [];
  }
}

async function searchAudiusTracks(query: string, limit = 14): Promise<NormalizedTrack[]> {
  const cacheKey = `audius:search:${limit}:${query.toLowerCase()}`;
  const cached = getCached<NormalizedTrack[]>(cacheKey);
  if (cached) return cached;

  const host = await getAudiusHost();
  if (!host) return [];
  const params = new URLSearchParams({
    query,
    app_name: AUDIUS_APP_NAME,
    limit: String(limit),
  });
  try {
    const data = (await fetchJsonWithTimeout(`${host}/v1/tracks/search?${params.toString()}`, 7000)) as {
      data?: Record<string, unknown>[];
    };
    const list = Array.isArray(data?.data) ? data.data : [];
    const tracks = list.map(normalizeAudiusTrack).filter((t): t is NormalizedTrack => t !== null);
    setCached(cacheKey, tracks);
    return tracks;
  } catch {
    return [];
  }
}

function parseLrc(lrc: string): { time: number; text: string }[] {
  const lines: { time: number; text: string }[] = [];
  const regex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)/;
  for (const rawLine of lrc.split('\n')) {
    const match = rawLine.trim().match(regex);
    if (!match) continue;
    const min = Number(match[1]);
    const sec = Number(match[2]);
    const msStr = match[3] || '0';
    const frac = Number(msStr) / Math.pow(10, msStr.length);
    const text = (match[4] || '').trim();
    if (text) {
      lines.push({ time: min * 60 + sec + frac, text });
    }
  }
  return lines.sort((a, b) => a.time - b.time);
}

const CATEGORY_MAP: Record<string, { term: string; country: string; audiusGenre?: string; audiusQuery?: string }> = {
  hindi: { term: 'Arijit Singh Hindi songs', country: 'IN', audiusQuery: 'hindi' },
  english: { term: 'Top English Pop Hits', country: 'US', audiusGenre: 'Pop' },
  bollywood: { term: 'Bollywood hits', country: 'IN', audiusQuery: 'bollywood' },
  punjabi: { term: 'Diljit Dosanjh Punjabi hits', country: 'IN', audiusQuery: 'punjabi' },
  assamese: { term: 'Zubeen Garg Assamese songs', country: 'IN', audiusQuery: 'assamese' },
  romantic: { term: 'Romantic love songs Hindi English', country: 'IN', audiusQuery: 'romantic' },
  sad: { term: 'Sad acoustic heartbreak songs', country: 'IN', audiusQuery: 'sad acoustic' },
  lofi: { term: 'lofi chillhop study beats', country: 'US', audiusGenre: 'Lo-Fi', audiusQuery: 'lofi chill' },
  hiphop: { term: 'Hip Hop Rap hits', country: 'US', audiusGenre: 'Hip-Hop/Rap' },
  pop: { term: 'Pop music hits 2025', country: 'US', audiusGenre: 'Pop' },
  classical: { term: 'Classical piano orchestral violin', country: 'US', audiusGenre: 'Classical', audiusQuery: 'classical piano' },
  trending: { term: 'Top Global Trending hits', country: 'US' },
  'new-releases': { term: 'New music releases 2025', country: 'IN' },
};

async function createServer() {
  const app = express();
  app.use(express.json());

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'SECRET MUSIC API' });
  });

  // Home curated feed (recommended, trending full-length + regional, new releases)
  app.get('/api/music/home', async (_req: Request, res: Response) => {
    const cacheKey = 'music:home:v1';
    const cached = getCached<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    try {
      const [audiusTrending, hindiHits, englishHits, lofiFull, newReleases, featuredAlbums] = await Promise.all([
        fetchAudiusTrending(undefined, 12),
        searchItunesSongs('Arijit Singh Shreya Ghoshal Bollywood', 'IN', 12),
        searchItunesSongs('The Weeknd Dua Lipa Pop', 'US', 12),
        searchAudiusTracks('lofi chill beats', 10),
        searchItunesSongs('New Bollywood Punjabi 2025', 'IN', 12),
        searchItunesAlbums('Bollywood Romantic Hits', 'IN', 8),
      ]);

      const recommended = [
        ...audiusTrending.slice(0, 6),
        ...hindiHits.slice(0, 4),
        ...lofiFull.slice(0, 4),
      ];

      const trending = [
        ...audiusTrending.slice(0, 8),
        ...englishHits.slice(0, 6),
      ];

      const payload = {
        recommended,
        trending,
        newReleases: newReleases.slice(0, 12),
        indianSpotlight: hindiHits.slice(0, 10),
        featuredAlbums: featuredAlbums.slice(0, 8),
      };

      setCached(cacheKey, payload, 5 * 60 * 1000);
      res.json(payload);
    } catch (err) {
      res.status(502).json({
        error: 'Unable to load music catalog right now.',
        details: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  });

  // Category catalog endpoint
  app.get('/api/music/category/:categoryId', async (req: Request, res: Response) => {
    const rawCategory = String(req.params.categoryId || '').toLowerCase();
    const config = CATEGORY_MAP[rawCategory];
    if (!config) {
      res.status(404).json({ error: 'Unknown music category.' });
      return;
    }

    try {
      const [itunesTracks, audiusTracks, albums] = await Promise.all([
        searchItunesSongs(config.term, config.country, 18),
        config.audiusGenre
          ? fetchAudiusTrending(config.audiusGenre, 10)
          : config.audiusQuery
            ? searchAudiusTracks(config.audiusQuery, 8)
            : fetchAudiusTrending(undefined, 10),
        searchItunesAlbums(config.term, config.country, 8),
      ]);

      // Put region-authentic catalog first for Indian categories, and blend full-length Audius streams cleanly
      const isRegional = ['hindi', 'bollywood', 'punjabi', 'assamese', 'romantic', 'sad'].includes(rawCategory);
      const tracks = isRegional
        ? [...itunesTracks, ...audiusTracks.slice(0, 6)]
        : [...audiusTracks.slice(0, 8), ...itunesTracks];

      res.json({
        categoryId: rawCategory,
        tracks,
        albums,
      });
    } catch {
      res.status(502).json({ error: 'Failed to load category tracks.' });
    }
  });

  // Legally downloadable open-license tracks (strictly artist-authorized downloads)
  app.get('/api/music/downloadable', async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const cacheKey = `music:downloadable:${q.toLowerCase()}`;
    const cached = getCached<{ tracks: NormalizedTrack[] }>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    try {
      const batches = q
        ? await Promise.all([searchAudiusTracks(q, 24)])
        : await Promise.all([
            fetchAudiusTrending(undefined, 30),
            fetchAudiusTrending('Electronic', 20),
            fetchAudiusTrending('Lo-Fi', 20),
            fetchAudiusTrending('Hip-Hop/Rap', 20),
            searchAudiusTracks('free download instrumental chill', 20),
          ]);

      const seen = new Set<string>();
      const downloadableTracks: NormalizedTrack[] = [];

      for (const batch of batches) {
        for (const track of batch) {
          if (track.downloadable && !seen.has(track.id)) {
            seen.add(track.id);
            downloadableTracks.push(track);
          }
        }
      }

      const payload = { tracks: downloadableTracks.slice(0, 30) };
      setCached(cacheKey, payload, 5 * 60 * 1000);
      res.json(payload);
    } catch {
      res.status(502).json({ error: 'Unable to fetch authorized downloadable tracks.' });
    }
  });

  // Unified search (songs, artists, albums)
  app.get('/api/music/search', async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
    if (!q) {
      res.json({ songs: [], albums: [], artists: [] });
      return;
    }

    try {
      const [itunesSongsIN, itunesSongsUS, audiusSongs, albums] = await Promise.all([
        searchItunesSongs(q, 'IN', 14),
        searchItunesSongs(q, 'US', 12),
        searchAudiusTracks(q, 10),
        searchItunesAlbums(q, 'IN', 8),
      ]);

      const seenIds = new Set<string>();
      const songs: NormalizedTrack[] = [];
      for (const list of [audiusSongs.slice(0, 5), itunesSongsIN, itunesSongsUS, audiusSongs.slice(5)]) {
        for (const t of list) {
          if (!seenIds.has(t.id)) {
            seenIds.add(t.id);
            songs.push(t);
          }
        }
      }

      // Extract unique artists from song results
      const artistMap = new Map<string, NormalizedArtist>();
      for (const song of songs) {
        if (!artistMap.has(song.artistId)) {
          artistMap.set(song.artistId, {
            id: song.artistId,
            source: song.source,
            name: song.artist,
            genre: song.genre,
            artwork: song.artwork,
          });
        }
      }

      res.json({
        query: q,
        songs: songs.slice(0, 30),
        albums: albums.slice(0, 8),
        artists: Array.from(artistMap.values()).slice(0, 8),
      });
    } catch {
      res.status(502).json({ error: 'Search failed. Please try again.' });
    }
  });

  // Artist profile endpoint
  app.get('/api/music/artist', async (req: Request, res: Response) => {
    const id = typeof req.query.id === 'string' ? req.query.id : '';
    const name = typeof req.query.name === 'string' ? req.query.name.trim().slice(0, 80) : '';

    try {
      if (id.startsWith('audius:')) {
        const rawId = id.slice('audius:'.length);
        if (SAFE_ID_RE.test(rawId)) {
          const host = await getAudiusHost();
          if (host) {
            const [userResp, tracksResp] = await Promise.all([
              fetchJsonWithTimeout(`${host}/v1/users/${rawId}?app_name=${AUDIUS_APP_NAME}`, 6000) as Promise<{
                data?: Record<string, unknown>;
              }>,
              fetchJsonWithTimeout(`${host}/v1/users/${rawId}/tracks?app_name=${AUDIUS_APP_NAME}&limit=20`, 6000) as Promise<{
                data?: Record<string, unknown>[];
              }>,
            ]);
            const user = userResp?.data || {};
            const pic = (user.profile_picture && typeof user.profile_picture === 'object'
              ? user.profile_picture
              : {}) as Record<string, unknown>;
            const tracks = (Array.isArray(tracksResp?.data) ? tracksResp.data : [])
              .map(normalizeAudiusTrack)
              .filter((t): t is NormalizedTrack => t !== null);

            res.json({
              artist: {
                id,
                source: 'audius',
                name: typeof user.name === 'string' ? user.name : name || 'Independent Artist',
                genre: tracks[0]?.genre || 'Independent',
                artwork:
                  (typeof pic['480x480'] === 'string' && pic['480x480']) ||
                  (typeof pic['150x150'] === 'string' && pic['150x150']) ||
                  tracks[0]?.artwork ||
                  '',
                bio: typeof user.bio === 'string' ? user.bio : undefined,
                followerCount: typeof user.follower_count === 'number' ? user.follower_count : undefined,
              },
              tracks,
              albums: [],
            });
            return;
          }
        }
      }

      if (id.startsWith('itunes:') && /^\d+$/.test(id.slice('itunes:'.length))) {
        const numericId = id.slice('itunes:'.length);
        const [songsData, albumsData] = await Promise.all([
          fetchJsonWithTimeout(`https://itunes.apple.com/lookup?id=${numericId}&entity=song&limit=20`, 7000) as Promise<{
            results?: Record<string, unknown>[];
          }>,
          fetchJsonWithTimeout(`https://itunes.apple.com/lookup?id=${numericId}&entity=album&limit=10`, 7000) as Promise<{
            results?: Record<string, unknown>[];
          }>,
        ]);

        const songRows = Array.isArray(songsData?.results) ? songsData.results : [];
        const artistRow = songRows.find((r) => r.wrapperType === 'artist');
        const tracks = songRows
          .filter((r) => r.wrapperType === 'track')
          .map(normalizeItunesTrack)
          .filter((t): t is NormalizedTrack => t !== null);

        const albumRows = Array.isArray(albumsData?.results) ? albumsData.results : [];
        const albums: NormalizedAlbum[] = albumRows
          .filter((r) => r.wrapperType === 'collection' && r.collectionId)
          .map((r) => ({
            id: `itunes:${r.collectionId}`,
            source: 'itunes',
            title: String(r.collectionName || 'Album'),
            artist: String(r.artistName || artistRow?.artistName || name),
            artistId: id,
            artwork: upgradeItunesArtwork(typeof r.artworkUrl100 === 'string' ? r.artworkUrl100 : '', 600),
            releaseYear: typeof r.releaseDate === 'string' ? Number(r.releaseDate.slice(0, 4)) || undefined : undefined,
            genre: typeof r.primaryGenreName === 'string' ? r.primaryGenreName : 'Music',
            trackCount: typeof r.trackCount === 'number' ? r.trackCount : undefined,
          }));

        res.json({
          artist: {
            id,
            source: 'itunes',
            name: String(artistRow?.artistName || tracks[0]?.artist || name || 'Artist'),
            genre: String(artistRow?.primaryGenreName || tracks[0]?.genre || 'Music'),
            artwork: tracks[0]?.artwork || albums[0]?.artwork || '',
          },
          tracks,
          albums,
        });
        return;
      }

      // Fallback by artist name
      const searchName = name || 'Artist';
      const [tracks, albums] = await Promise.all([
        searchItunesSongs(searchName, 'IN', 18),
        searchItunesAlbums(searchName, 'IN', 8),
      ]);
      res.json({
        artist: {
          id: id || `itunes:artist-${encodeURIComponent(searchName)}`,
          source: 'itunes',
          name: searchName,
          genre: tracks[0]?.genre || 'Music',
          artwork: tracks[0]?.artwork || albums[0]?.artwork || '',
        },
        tracks,
        albums,
      });
    } catch {
      res.status(502).json({ error: 'Unable to load artist profile.' });
    }
  });

  // Album detail endpoint
  app.get('/api/music/album', async (req: Request, res: Response) => {
    const id = typeof req.query.id === 'string' ? req.query.id : '';
    const title = typeof req.query.title === 'string' ? req.query.title.trim().slice(0, 80) : '';
    const artist = typeof req.query.artist === 'string' ? req.query.artist.trim().slice(0, 80) : '';

    try {
      if (id.startsWith('itunes:') && /^\d+$/.test(id.slice('itunes:'.length))) {
        const numericId = id.slice('itunes:'.length);
        const data = (await fetchJsonWithTimeout(
          `https://itunes.apple.com/lookup?id=${numericId}&entity=song&limit=40`,
          7000,
        )) as { results?: Record<string, unknown>[] };

        const rows = Array.isArray(data?.results) ? data.results : [];
        const collectionRow = rows.find((r) => r.wrapperType === 'collection');
        const tracks = rows
          .filter((r) => r.wrapperType === 'track')
          .map(normalizeItunesTrack)
          .filter((t): t is NormalizedTrack => t !== null);

        res.json({
          album: {
            id,
            source: 'itunes',
            title: String(collectionRow?.collectionName || title || tracks[0]?.album || 'Album'),
            artist: String(collectionRow?.artistName || artist || tracks[0]?.artist || 'Artist'),
            artistId: collectionRow?.artistId
              ? `itunes:${collectionRow.artistId}`
              : tracks[0]?.artistId || '',
            artwork:
              upgradeItunesArtwork(typeof collectionRow?.artworkUrl100 === 'string' ? collectionRow.artworkUrl100 : '', 600) ||
              tracks[0]?.artwork ||
              '',
            releaseYear:
              typeof collectionRow?.releaseDate === 'string'
                ? Number(collectionRow.releaseDate.slice(0, 4)) || undefined
                : tracks[0]?.releaseYear,
            genre: String(collectionRow?.primaryGenreName || tracks[0]?.genre || 'Music'),
            trackCount: tracks.length,
          },
          tracks,
        });
        return;
      }

      const fallbackQuery = [title, artist].filter(Boolean).join(' ') || 'Top Hits';
      const tracks = await searchItunesSongs(fallbackQuery, 'IN', 15);
      res.json({
        album: {
          id: id || `itunes:album-${encodeURIComponent(fallbackQuery)}`,
          source: 'itunes',
          title: title || tracks[0]?.album || 'Collection',
          artist: artist || tracks[0]?.artist || 'Various Artists',
          artistId: tracks[0]?.artistId || '',
          artwork: tracks[0]?.artwork || '',
          releaseYear: tracks[0]?.releaseYear,
          genre: tracks[0]?.genre || 'Music',
          trackCount: tracks.length,
        },
        tracks,
      });
    } catch {
      res.status(502).json({ error: 'Unable to load album details.' });
    }
  });

  // Audius legal full-track audio stream proxy (supports Range seeking)
  app.get('/api/music/audius/stream/:trackId', async (req: Request, res: Response) => {
    const trackId = String(req.params.trackId || '');
    if (!SAFE_ID_RE.test(trackId)) {
      res.status(400).json({ error: 'Invalid track ID' });
      return;
    }

    try {
      const host = await getAudiusHost();
      if (!host) {
        res.status(503).json({ error: 'Streaming node unavailable' });
        return;
      }

      const headers: Record<string, string> = {
        'User-Agent': 'SECRET-MUSIC/1.0',
      };
      if (typeof req.headers.range === 'string') {
        headers.Range = req.headers.range;
      }

      const upstream = await fetch(`${host}/v1/tracks/${encodeURIComponent(trackId)}/stream?app_name=${AUDIUS_APP_NAME}`, {
        headers,
        redirect: 'follow',
      });

      if (!upstream.ok && upstream.status !== 206) {
        res.status(upstream.status).json({ error: 'Track stream unavailable' });
        return;
      }

      res.status(upstream.status);
      const passHeaders = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'cache-control'];
      for (const h of passHeaders) {
        const val = upstream.headers.get(h);
        if (val) res.setHeader(h, val);
      }
      if (!upstream.headers.get('content-type')) {
        res.setHeader('Content-Type', 'audio/mpeg');
      }

      if (!upstream.body) {
        res.end();
        return;
      }

      const reader = upstream.body.getReader();
      req.on('close', () => {
        reader.cancel().catch(() => {});
      });

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!res.writableEnded) {
          res.write(Buffer.from(value));
        }
      }
      if (!res.writableEnded) res.end();
    } catch {
      if (!res.headersSent) {
        res.status(502).json({ error: 'Audio stream interrupted' });
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Audius strictly artist-authorized legal download proxy
  app.get('/api/music/audius/download/:trackId', async (req: Request, res: Response) => {
    const trackId = String(req.params.trackId || '');
    if (!SAFE_ID_RE.test(trackId)) {
      res.status(400).json({ error: 'Invalid track ID' });
      return;
    }

    try {
      const host = await getAudiusHost();
      if (!host) {
        res.status(503).json({ error: 'Download node unavailable' });
        return;
      }

      // Verify license permission directly from Audius metadata before permitting download
      const meta = (await fetchJsonWithTimeout(
        `${host}/v1/tracks/${encodeURIComponent(trackId)}?app_name=${AUDIUS_APP_NAME}`,
        6000,
      )) as { data?: Record<string, unknown> };

      if (!meta?.data?.is_downloadable) {
        res.status(403).json({ error: 'Offline download is not licensed by the rights holder for this track.' });
        return;
      }

      const upstream = await fetch(`${host}/v1/tracks/${encodeURIComponent(trackId)}/stream?app_name=${AUDIUS_APP_NAME}`, {
        redirect: 'follow',
        headers: { 'User-Agent': 'SECRET-MUSIC/1.0' },
      });

      if (!upstream.ok || !upstream.body) {
        res.status(502).json({ error: 'Unable to retrieve licensed download file.' });
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'audio/mpeg';
      const contentLength = upstream.headers.get('content-length');
      res.setHeader('Content-Type', contentType);
      if (contentLength) res.setHeader('Content-Length', contentLength);
      res.setHeader('Cache-Control', 'private, max-age=3600');

      const reader = upstream.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!res.writableEnded) {
          res.write(Buffer.from(value));
        }
      }
      if (!res.writableEnded) res.end();
    } catch {
      if (!res.headersSent) {
        res.status(502).json({ error: 'Download failed.' });
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Synchronized Lyrics via open LRCLIB API
  app.get('/api/lyrics', async (req: Request, res: Response) => {
    const title = typeof req.query.title === 'string' ? req.query.title.trim().slice(0, 120) : '';
    const artist = typeof req.query.artist === 'string' ? req.query.artist.trim().slice(0, 120) : '';
    const album = typeof req.query.album === 'string' ? req.query.album.trim().slice(0, 120) : '';

    if (!title || !artist) {
      res.json({
        found: false,
        synced: false,
        lines: [],
        plainLyrics: null,
        source: 'LRCLIB',
        attribution: 'Open synced lyrics database (lrclib.net)',
      });
      return;
    }

    const cacheKey = `lyrics:${title.toLowerCase()}::${artist.toLowerCase()}`;
    const cached = getCached<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    // Clean parenthetical suffixes like "(From ...)" or "(feat. ...)" for better matching
    const cleanTitle = title.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s*\[[^\]]*\]\s*/g, ' ').trim();
    const cleanArtist = artist.split(',')[0].split('&')[0].trim();

    try {
      let record: Record<string, unknown> | null = null;

      try {
        const exactParams = new URLSearchParams({
          track_name: cleanTitle || title,
          artist_name: cleanArtist || artist,
        });
        if (album) exactParams.set('album_name', album);
        record = (await fetchJsonWithTimeout(`https://lrclib.net/api/get?${exactParams.toString()}`, 5000)) as Record<
          string,
          unknown
        >;
      } catch {
        // Fallback to search endpoint
        const searchParams = new URLSearchParams({
          q: `${cleanTitle || title} ${cleanArtist || artist}`,
        });
        const list = (await fetchJsonWithTimeout(`https://lrclib.net/api/search?${searchParams.toString()}`, 5000)) as
          | Record<string, unknown>[]
          | null;
        if (Array.isArray(list) && list.length > 0) {
          record = list.find((item) => typeof item.syncedLyrics === 'string' && item.syncedLyrics.length > 20) || list[0];
        }
      }

      const syncedRaw = typeof record?.syncedLyrics === 'string' ? record.syncedLyrics : '';
      const plainRaw = typeof record?.plainLyrics === 'string' ? record.plainLyrics : '';
      const lines = syncedRaw ? parseLrc(syncedRaw) : [];

      const payload = {
        found: lines.length > 0 || plainRaw.length > 0,
        synced: lines.length > 0,
        lines,
        plainLyrics: plainRaw || null,
        source: 'LRCLIB',
        attribution: 'Synchronized lyrics provided via LRCLIB open music lyrics catalog.',
      };

      setCached(cacheKey, payload, 15 * 60 * 1000);
      res.json(payload);
    } catch {
      res.json({
        found: false,
        synced: false,
        lines: [],
        plainLyrics: null,
        source: 'LRCLIB',
        attribution: 'Synchronized lyrics are not currently available for this track.',
      });
    }
  });

  // Mount Vite middleware in dev or serve built files in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SECRET MUSIC server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start SECRET MUSIC server:', err);
  process.exit(1);
});
