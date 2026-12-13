export type AudioQuality = 'low' | 'standard' | 'high' | 'lossless';

export type RepeatMode = 'off' | 'all' | 'one';

export type MusicSource = 'audius' | 'itunes';

export type AppScreen =
  | 'home'
  | 'search'
  | 'explore'
  | 'library'
  | 'favorites'
  | 'downloads'
  | 'lyrics'
  | 'profile'
  | 'premium'
  | 'artist'
  | 'album'
  | 'playlist';

export interface Track {
  id: string;
  source: MusicSource;
  sourceId: string;
  title: string;
  artist: string;
  artistId: string;
  album: string;
  albumId: string;
  artwork: string;
  artworkSmall: string;
  duration: number; // seconds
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

export interface AlbumSummary {
  id: string;
  source: MusicSource;
  title: string;
  artist: string;
  artistId: string;
  artwork: string;
  releaseYear?: number;
  genre: string;
  trackCount?: number;
}

export interface ArtistSummary {
  id: string;
  source: MusicSource;
  name: string;
  genre: string;
  artwork: string;
  bio?: string;
  followerCount?: number;
}

export interface UserPlaylist {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  updatedAt: number;
  tracks: Track[];
}

export interface HistoryEntry {
  track: Track;
  playedAt: number;
}

export interface DownloadedTrackMeta {
  track: Track;
  downloadedAt: number;
  sizeBytes: number;
  mimeType: string;
}

export interface LyricLine {
  time: number; // seconds
  text: string;
}

export interface LyricsResponse {
  found: boolean;
  synced: boolean;
  lines: LyricLine[];
  plainLyrics: string | null;
  source: string;
  attribution: string;
}

export interface CategoryDefinition {
  id: string;
  name: string;
  subtitle: string;
  query: string;
  country?: string;
  accentFrom: string;
  accentTo: string;
  coverImage?: string;
}

export interface UserProfile {
  displayName: string;
  handle: string;
  bio: string;
  isPremium: boolean;
  premiumPlan: 'free' | 'individual' | 'duo' | 'studio';
  audioQuality: AudioQuality;
  crossfadeSeconds: number;
  normalizeVolume: boolean;
  privateSession: boolean;
  recordHistory: boolean;
  allowExplicit: boolean;
  dataSaver: boolean;
}
