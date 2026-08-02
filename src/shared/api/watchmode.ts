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

// Load non-empty Watchmode keys from env
const getWatchmodeKeys = () => [
  process.env.NEXT_PUBLIC_WATCHMODE_API_KEY || "",
  process.env.NEXT_PUBLIC_WATCHMODE_API_KEY_BACKUP || ""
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

/**
 * Fetch list-titles with key rotation support
 */
async function fetchFromWatchmode(type: "movie" | "tv_series" | "anime", limit: number): Promise<WatchmodeTitleItem[]> {
  const keys = getWatchmodeKeys();
  if (keys.length === 0) {
    throw new Error("Watchmode API keys are not configured in your environment (.env.local).");
  }

  const watchmodeType = type === "anime" ? "tv_series" : type;
  let attempts = 0;

  while (attempts < keys.length) {
    const activeKey = getActiveKey();
    const url = `${WATCHMODE_BASE_URL}/list-titles/?apiKey=${activeKey}&types=${watchmodeType}&limit=${limit * 2}`;
    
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

export const watchmodeApi = {
  /**
   * Fetch titles (movies or series) from Watchmode API, resolving strictly via live queries
   */
  async getTitles(type: "movie" | "tv_series" | "anime", limit = 10): Promise<WatchmodeTitleItem[]> {
    try {
      return await fetchFromWatchmode(type, limit);
    } catch (error) {
      console.error("Watchmode API call failed:", error);
      return []; // Return empty array on final failure (no mock fallbacks)
    }
  }
};
