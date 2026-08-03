const WATCHMODE_BASE_URL = "https://api.watchmode.com/v1";

export interface WatchmodeTitleItem {
  id: number;
  title: string;
  year: number;
  imdb_id: string | null;
  tmdb_id: number | null;
  tmdb_type: "movie" | "tv";
  type: "movie" | "tv_series" | "anime";
}

export interface WatchmodeTitleDetails {
  id: number;
  title: string;
  original_title: string;
  plot_overview: string;
  type: string;
  runtime_minutes: number | null;
  year: number;
  release_date: string;
  imdb_id: string | null;
  tmdb_id: number | null;
  tmdb_type: string;
  genres: number[];
  genre_names: string[];
  user_rating: number | null;
  critic_score: number | null;
  us_rating: string | null;
  poster: string | null;
  posterMedium: string | null;
  posterLarge: string | null;
  backdrop: string | null;
}

// Load non-empty Watchmode keys from env
const getWatchmodeKeys = () => [
  process.env.NEXT_PUBLIC_WATCHMODE_API_KEY || "",
  process.env.NEXT_PUBLIC_WATCHMODE_API_KEY_BACKUP || "",
  process.env.NEXT_PUBLIC_WATCHMODE_API_KEY_BACKUP_2 || ""
].filter(Boolean);

let activeKeyIndex = 0;

const getActiveKey = () => {
  const keys = getWatchmodeKeys();
  if (keys.length === 0) return "";
  return keys[activeKeyIndex % keys.length];
};

const rotateKey = () => {
  const keys = getWatchmodeKeys();
  if (keys.length <= 1) return;
  activeKeyIndex = (activeKeyIndex + 1) % keys.length;
  console.log(`Watchmode API rotated to key: ${getActiveKey().substring(0, 4)}...`);
};

// Memory cache for Watchmode details to avoid hitting credit limits
const watchmodeDetailsCache: Record<number, WatchmodeTitleDetails> = {};

/**
 * Fetch list-titles with key rotation support and optional sorting
 */
async function fetchFromWatchmode(
  type: "movie" | "tv_series" | "anime",
  limit: number,
  sortBy?: string
): Promise<WatchmodeTitleItem[]> {
  const keys = getWatchmodeKeys();
  if (keys.length === 0) {
    throw new Error("Watchmode API keys are not configured in your environment (.env.local).");
  }

  const watchmodeType = type === "anime" ? "tv_series" : type;
  let attempts = 0;

  while (attempts < keys.length) {
    const activeKey = getActiveKey();
    const sortByParam = sortBy ? `&sort_by=${sortBy}` : "";
    const url = `${WATCHMODE_BASE_URL}/list-titles/?apiKey=${activeKey}&types=${watchmodeType}&limit=${limit * 2}${sortByParam}`;
    
    try {
      const res = await fetch(url);
      if (!res.ok) {
        rotateKey();
        attempts++;
        continue;
      }
      const data = await res.json();
      const rawTitles = data.titles || [];

      // Filter to ensure items have a valid IMDb ID
      const resolvedList: WatchmodeTitleItem[] = rawTitles
        .filter((item: any) => item.imdb_id && item.imdb_id.startsWith("tt"))
        .map((item: any) => ({
          id: item.id,
          title: item.title,
          year: item.year,
          imdb_id: item.imdb_id,
          tmdb_id: item.tmdb_id || null,
          tmdb_type: item.tmdb_type || (type === "movie" ? "movie" : "tv"),
          type: type === "tv_series" ? "tv_series" : (type === "anime" ? "anime" : "movie")
        }))
        .slice(0, limit);

      if (resolvedList.length === 0) {
        rotateKey();
        attempts++;
        continue;
      }

      return resolvedList;
    } catch (error) {
      console.warn(`Watchmode fetch error with key index ${activeKeyIndex}:`, error);
      rotateKey();
      attempts++;
    }
  }
  throw new Error("All Watchmode API keys are rate-limited or exhausted.");
}

/**
 * Fetch detailed information for a specific Watchmode ID with key rotation
 */
async function fetchDetailsFromWatchmode(titleId: number): Promise<WatchmodeTitleDetails> {
  const keys = getWatchmodeKeys();
  if (keys.length === 0) {
    throw new Error("Watchmode API keys are not configured in your environment (.env.local).");
  }

  let attempts = 0;

  while (attempts < keys.length) {
    const activeKey = getActiveKey();
    const url = `${WATCHMODE_BASE_URL}/title/${titleId}/details/?apiKey=${activeKey}`;

    try {
      const res = await fetch(url);
      if (!res.ok) {
        rotateKey();
        attempts++;
        continue;
      }
      const data = await res.json();
      return data as WatchmodeTitleDetails;
    } catch (error) {
      console.warn(`Watchmode details fetch error with key index ${activeKeyIndex}:`, error);
      rotateKey();
      attempts++;
    }
  }
  throw new Error("All Watchmode API keys are rate-limited or exhausted.");
}

export const watchmodeApi = {
  /**
   * Fetch titles (movies or series) from Watchmode API, resolving strictly via live queries
   */
  async getTitles(type: "movie" | "tv_series" | "anime", limit = 10, sortBy?: string): Promise<WatchmodeTitleItem[]> {
    try {
      return await fetchFromWatchmode(type, limit, sortBy);
    } catch (error) {
      console.error("Watchmode API call failed:", error);
      return []; // Return empty array on final failure (no mock fallbacks)
    }
  },

  /**
   * Fetch detailed information for a specific title from Watchmode API (uses memory caching)
   */
  async getDetails(titleId: number): Promise<WatchmodeTitleDetails | null> {
    if (watchmodeDetailsCache[titleId]) {
      return watchmodeDetailsCache[titleId];
    }
    try {
      const details = await fetchDetailsFromWatchmode(titleId);
      if (details) {
        watchmodeDetailsCache[titleId] = details;
        return details;
      }
      return null;
    } catch (error) {
      console.error(`Watchmode API getDetails failed for ID ${titleId}:`, error);
      return null;
    }
  },

  /**
   * Search titles via Watchmode autocomplete API
   */
  async autocompleteSearch(query: string): Promise<any[]> {
    const keys = getWatchmodeKeys();
    if (keys.length === 0) return [];
    
    let attempts = 0;
    while (attempts < keys.length) {
      const activeKey = getActiveKey();
      const url = `${WATCHMODE_BASE_URL}/autocomplete-search/?apiKey=${activeKey}&search_value=${encodeURIComponent(query)}&search_type=1`;
      
      try {
        const res = await fetch(url);
        if (!res.ok) {
          rotateKey();
          attempts++;
          continue;
        }
        const data = await res.json();
        return data.results || [];
      } catch (error) {
        console.warn(`Watchmode autocomplete fetch error with key index ${activeKeyIndex}:`, error);
        rotateKey();
        attempts++;
      }
    }
    return [];
  }
};
