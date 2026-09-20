/**
 * Tipos e interfaces de datos para el servidor MCP de Collect UI.
 */

export interface CollectUiCategory {
  id: number | string;
  name: string;
  slug: string;
  description: string | null;
  group?: string;
  icon?: string;
  featured?: boolean;
}

export interface VideoVariant {
  url: string;
  content_type: string;
  bitrate?: number;
}

export interface CollectUiAuthor {
  name: string;
  username: string;
  bio?: string;
  profile_image_url?: string;
  url?: string;
  followers_count?: number;
}

export interface CollectUiPostSummary {
  id: string;
  title: string;
  media_type: string;
  media_url: string;
  thumbnail: string;
  categories: string[];
  designer_username: string;
  source_url?: string;
  published_at?: string;
  order?: number;
}

export interface CollectUiPostDetail extends CollectUiPostSummary {
  created_at: string;
  featured: boolean;
  status: string;
  type: string;
  author?: CollectUiAuthor;
  video_variants?: VideoVariant[];
  aspect_ratio?: [number, number];
  duration_millis?: number;
  static_poster_url?: string;
}

export interface SearchOptions {
  query?: string;
  category?: string;
  limit?: number;
  offset?: number;
  sortBy?: 'order' | 'published_at';
}
