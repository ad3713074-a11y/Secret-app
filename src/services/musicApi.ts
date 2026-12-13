import type {
  AlbumSummary,
  ArtistSummary,
  LyricsResponse,
  Track,
} from '../types/music';

export interface HomeFeedResponse {
  recommended: Track[];
  trending: Track[];
  newReleases: Track[];
  indianSpotlight: Track[];
  featuredAlbums: AlbumSummary[];
}

export interface CategoryResponse {
  categoryId: string;
  tracks: Track[];
  albums: AlbumSummary[];
}

export interface SearchResponse {
  query: string;
  songs: Track[];
  albums: AlbumSummary[];
  artists: ArtistSummary[];
}

export interface ArtistDetailResponse {
  artist: ArtistSummary;
  tracks: Track[];
  albums: AlbumSummary[];
}

export interface AlbumDetailResponse {
  album: AlbumSummary;
  tracks: Track[];
}

async function fetchApiJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody?.error) message = errBody.error;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

export const musicApi = {
  getHomeFeed(signal?: AbortSignal): Promise<HomeFeedResponse> {
    return fetchApiJson<HomeFeedResponse>('/api/music/home', signal);
  },

  getCategory(categoryId: string, signal?: AbortSignal): Promise<CategoryResponse> {
    return fetchApiJson<CategoryResponse>(
      `/api/music/category/${encodeURIComponent(categoryId)}`,
      signal,
    );
  },

  search(query: string, signal?: AbortSignal): Promise<SearchResponse> {
    return fetchApiJson<SearchResponse>(
      `/api/music/search?q=${encodeURIComponent(query)}`,
      signal,
    );
  },

  getDownloadable(query = '', signal?: AbortSignal): Promise<{ tracks: Track[] }> {
    const suffix = query ? `?q=${encodeURIComponent(query)}` : '';
    return fetchApiJson<{ tracks: Track[] }>(`/api/music/downloadable${suffix}`, signal);
  },

  getArtist(id: string, name: string, signal?: AbortSignal): Promise<ArtistDetailResponse> {
    const params = new URLSearchParams({ id, name });
    return fetchApiJson<ArtistDetailResponse>(`/api/music/artist?${params.toString()}`, signal);
  },

  getAlbum(
    id: string,
    title: string,
    artist: string,
    signal?: AbortSignal,
  ): Promise<AlbumDetailResponse> {
    const params = new URLSearchParams({ id, title, artist });
    return fetchApiJson<AlbumDetailResponse>(`/api/music/album?${params.toString()}`, signal);
  },

  getLyrics(
    title: string,
    artist: string,
    album = '',
    signal?: AbortSignal,
  ): Promise<LyricsResponse> {
    const params = new URLSearchParams({ title, artist });
    if (album) params.set('album', album);
    return fetchApiJson<LyricsResponse>(`/api/lyrics?${params.toString()}`, signal);
  },
};

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
