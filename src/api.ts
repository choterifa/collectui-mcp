/**
 * Cliente de acceso directo a la API PostgREST de Supabase para Collect UI.
 * Consulta las tablas públicas 'collectui_posts' y 'collectui_categories'
 * con latencia ultrabaja (<150ms) y cero consumo de memoria headless.
 */

import {
  CollectUiCategory,
  CollectUiPostDetail,
  CollectUiPostSummary,
  SearchOptions,
  VideoVariant,
  CollectUiAuthor
} from './types.js';

const SUPABASE_URL = 'https://tuzpqmdnxvlzwqthgseg.supabase.co/rest/v1';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR1enBxbWRueHZsendxdGhnc2VnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzUxOTY4MjYsImV4cCI6MjA1MDc3MjgyNn0.rIjO0FCY9rPgsJXCxBho3sCRiepy3s319_BoK6DPZ-U';

const HEADERS = {
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  Accept: 'application/json',
  'User-Agent': 'CollectUI-MCP/1.0.0'
};

/**
 * Realiza una petición GET segura a Supabase PostgREST
 */
async function getJson<T>(path: string): Promise<T> {
  const url = `${SUPABASE_URL}/${path}`;
  const response = await fetch(url, { headers: HEADERS });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Error en API Supabase (${response.status}): ${errorText}`);
  }

  return (await response.json()) as T;
}

/**
 * Obtiene todas las categorías disponibles en Collect UI
 */
export async function listCategories(): Promise<CollectUiCategory[]> {
  const path = 'collectui_categories?select=id,name,slug,description,group,icon,featured&order=name.asc';
  return getJson<CollectUiCategory[]>(path);
}

/**
 * Busca diseños móviles en Collect UI con soporte de filtros y paginación
 */
export async function searchPosts(options: SearchOptions = {}): Promise<{
  results: CollectUiPostSummary[];
  totalReturned: number;
  offset: number;
  hasMore: boolean;
}> {
  const {
    query,
    category = 'mobile-app',
    limit = 10,
    offset = 0,
    sortBy = 'order'
  } = options;

  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const safeOffset = Math.max(offset, 0);

  const params = new URLSearchParams();
  params.set(
    'select',
    'id,title,media_type,media_url,thumbnail,categories,designer_username,source_url,published_at,order'
  );

  if (category && category.trim() !== '') {
    params.set('categories', `cs.{${category.trim()}}`);
  }

  if (query && query.trim() !== '') {
    params.set('title', `ilike.*${query.trim()}*`);
  }

  params.set('order', `${sortBy}.desc`);
  params.set('limit', String(safeLimit));
  params.set('offset', String(safeOffset));

  const path = `collectui_posts?${params.toString()}`;
  const results = await getJson<CollectUiPostSummary[]>(path);

  return {
    results,
    totalReturned: results.length,
    offset: safeOffset,
    hasMore: results.length === safeLimit
  };
}

/**
 * Obtiene la ficha técnica completa de un diseño por su identificador UUID
 */
export async function getDesignById(id: string): Promise<CollectUiPostDetail | null> {
  const params = new URLSearchParams();
  params.set('id', `eq.${id}`);
  params.set('select', '*');

  const path = `collectui_posts?${params.toString()}`;
  const items = await getJson<Record<string, unknown>[]>(path);

  if (!items || items.length === 0) {
    return null;
  }

  const raw = items[0];
  const metadata = (raw.metadata as Record<string, unknown>) || {};
  const authorData = (metadata.author as Record<string, unknown>) || {};
  const entities = (metadata.entities as Record<string, unknown>) || {};
  const mediaList = (entities.media as Record<string, unknown>[]) || [];
  const firstMedia = mediaList[0] || {};
  const videoInfo = (firstMedia.video_info as Record<string, unknown>) || {};
  const variantsRaw = (videoInfo.variants as VideoVariant[]) || [];

  const author: CollectUiAuthor = {
    name: String(authorData.name || raw.designer_username || 'Desconocido'),
    username: String(authorData.username || raw.designer_username || ''),
    bio: authorData.bio ? String(authorData.bio) : undefined,
    profile_image_url: authorData.profile_image_url
      ? String(authorData.profile_image_url)
      : undefined,
    url: authorData.url ? String(authorData.url) : undefined,
    followers_count:
      authorData.statistics && typeof authorData.statistics === 'object'
        ? Number((authorData.statistics as Record<string, unknown>).followersCount || 0)
        : undefined
  };

  const videoVariants: VideoVariant[] = variantsRaw.map((v) => ({
    url: v.url,
    content_type: v.content_type,
    bitrate: v.bitrate
  }));

  const detail: CollectUiPostDetail = {
    id: String(raw.id),
    title: String(raw.title || ''),
    media_type: String(raw.media_type || 'video'),
    media_url: String(raw.media_url || ''),
    thumbnail: String(raw.thumbnail || ''),
    categories: Array.isArray(raw.categories) ? (raw.categories as string[]) : [],
    designer_username: String(raw.designer_username || ''),
    source_url: raw.source_url ? String(raw.source_url) : undefined,
    published_at: raw.published_at ? String(raw.published_at) : undefined,
    created_at: String(raw.created_at || ''),
    featured: Boolean(raw.featured),
    status: String(raw.status || ''),
    type: String(raw.type || 'design'),
    order: typeof raw.order === 'number' ? raw.order : undefined,
    author,
    video_variants: videoVariants.length > 0 ? videoVariants : undefined,
    aspect_ratio: Array.isArray(videoInfo.aspect_ratio)
      ? (videoInfo.aspect_ratio as [number, number])
      : undefined,
    duration_millis:
      typeof videoInfo.duration_millis === 'number'
        ? videoInfo.duration_millis
        : undefined,
    static_poster_url: firstMedia.media_url_https
      ? String(firstMedia.media_url_https)
      : undefined
  };

  return detail;
}

/**
 * Obtiene diseños aleatorios o curados para inspiración rápida
 */
export async function getRandomInspiration(
  count = 5,
  category = 'mobile-app'
): Promise<CollectUiPostSummary[]> {
  const safeCount = Math.min(Math.max(count, 1), 20);

  // Seleccionamos un offset aleatorio entre 0 y 50 para variedad táctica
  const randomOffset = Math.floor(Math.random() * 40);

  const { results } = await searchPosts({
    category,
    limit: safeCount,
    offset: randomOffset,
    sortBy: 'order'
  });

  return results;
}
