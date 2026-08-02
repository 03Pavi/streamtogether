const OMDB_BASE_URL = "https://www.omdbapi.com/";
const PLAYER_BASE_URL = process.env.NEXT_PUBLIC_PLAYER_BASE_URL || "https://apiplayer.ru";

export interface MovieDetail {
  Title: string;
  Year: string;
  Rated: string;
  Released: string;
  Runtime: string;
  Genre: string;
  Director: string;
  Writer: string;
  Actors: string;
  Plot: string;
  Language: string;
  Country: string;
  Awards: string;
  Poster: string;
  Ratings: Array<{ Source: string; Value: string }>;
  Metascore: string;
  imdbRating: string;
  imdbVotes: string;
  imdbID: string;
  Type: "movie" | "series" | "episode";
  totalSeasons?: string;
  Response: string;
}

export interface ApiPlayerItem {
  imdb_id: string;
  tmdb_id?: number | string | null;
  title?: string;
  show_title?: string;
  year?: number | string | null;
  poster: string | null;
  embed_url_imdb?: string;
  embed_url_tmdb?: string;
  embed_url?: string;
}

// Memory cache for movie details to avoid hitting OMDB rate limit
const detailCache: Record<string, MovieDetail> = {};

// Load list of available OMDB API keys from environment variables
const getApiKeys = () => [
  process.env.NEXT_PUBLIC_OMDB_API_KEY || "69659271",
  process.env.NEXT_PUBLIC_OMDB_API_KEY_BACKUP || "db1b5853",
  process.env.NEXT_PUBLIC_OMDB_API_KEY_BACKUP_2 || "4a3b7118",
];

let activeKeyIndex = 0;

const getActiveKey = () => {
  const keys = getApiKeys();
  return keys[activeKeyIndex % keys.length];
};

const rotateApiKey = () => {
  const keys = getApiKeys();
  activeKeyIndex = (activeKeyIndex + 1) % keys.length;
  console.log(`OMDB API rotated to key: ${getActiveKey().substring(0, 4)}...`);
};

/**
 * Robust fetch wrapper that handles automatic key rotation and retries
 */
async function fetchFromOmdb(paramsString: string): Promise<any> {
  const keys = getApiKeys();
  let attempts = 0;

  while (attempts < keys.length) {
    const currentKey = getActiveKey();
    const url = `${OMDB_BASE_URL}?${paramsString}&apikey=${currentKey}`;
    try {
      const res = await fetch(url);
      if (!res.ok) {
        rotateApiKey();
        attempts++;
        continue;
      }
      const data = await res.json();
      
      // If OMDB says false, check if it's because of rate limiting or invalid key
      if (data.Response === "False" && (
        data.Error?.toLowerCase().includes("limit") ||
        data.Error?.toLowerCase().includes("key") ||
        data.Error?.toLowerCase().includes("denied")
      )) {
        console.warn(`OMDB Error with key ${currentKey.substring(0, 4)}...: ${data.Error}. Rotating key.`);
        rotateApiKey();
        attempts++;
        continue;
      }
      return data;
    } catch (error) {
      console.error(`Fetch failed with OMDB key index ${activeKeyIndex}:`, error);
      rotateApiKey();
      attempts++;
    }
  }
  throw new Error("All OMDB API keys are rate-limited or exhausted.");
}

export const omdbApi = {
  /**
   * Fetch latest movies listed on apiplayer.ru
   */
  async getLatestMovies(page = 1): Promise<ApiPlayerItem[]> {
    try {
      const res = await fetch(`${PLAYER_BASE_URL}/movies/latest/page-${page}.json`, {
        next: { revalidate: 3600 } // cache for 1 hour
      });
      if (!res.ok) throw new Error("Failed to fetch latest movies");
      const data = await res.json();
      return data.result || [];
    } catch (error) {
      console.error("Error in getLatestMovies:", error);
      return [];
    }
  },

  /**
   * Fetch latest TV shows listed on apiplayer.ru
   */
  async getLatestTVShows(page = 1): Promise<ApiPlayerItem[]> {
    try {
      const res = await fetch(`${PLAYER_BASE_URL}/tvshows/latest/page-${page}.json`, {
        next: { revalidate: 3600 }
      });
      if (!res.ok) throw new Error("Failed to fetch latest TV shows");
      const data = await res.json();
      return (data.result || []).map((item: any) => ({
        ...item,
        title: item.show_title || item.title,
      }));
    } catch (error) {
      console.error("Error in getLatestTVShows:", error);
      return [];
    }
  },

  /**
   * Search movies/series on OMDB API
   */
  async search(query: string, type?: "movie" | "series", page = 1): Promise<any[]> {
    try {
      if (!query || query.trim().length < 2) return [];
      let params = `s=${encodeURIComponent(query)}&page=${page}`;
      if (type) {
        params += `&type=${type}`;
      }
      const data = await fetchFromOmdb(params);
      if (data && data.Response === "True") {
        return data.Search || [];
      }
      return [];
    } catch (error) {
      console.error("Error in search:", error);
      return [];
    }
  },

  /**
   * Get complete details of a movie or TV show from OMDB (uses memory caching)
   */
  async getDetails(id: string): Promise<MovieDetail | null> {
    if (!id) return null;
    
    const cacheKey = id.startsWith("tt") ? id : `tt_tmdb_${id}`;
    if (detailCache[cacheKey]) {
      return detailCache[cacheKey];
    }

    try {
      const param = id.startsWith("tt") ? `i=${id}` : `t=${encodeURIComponent(id)}`;
      const data = await fetchFromOmdb(`${param}&plot=full`);
      if (data && data.Response === "True") {
        detailCache[cacheKey] = data as MovieDetail;
        return data as MovieDetail;
      }
      return null;
    } catch (error) {
      console.error("Error in getDetails:", error);
      return null;
    }
  },

  /**
   * Fetch TV Show Season Episodes from OMDB API
   */
  async getSeasonEpisodes(imdbID: string, season: number): Promise<any[]> {
    try {
      const data = await fetchFromOmdb(`i=${imdbID}&Season=${season}`);
      if (data && data.Response === "True") {
        return data.Episodes || [];
      }
      return [];
    } catch (error) {
      console.error("Error in getSeasonEpisodes:", error);
      return [];
    }
  },

  /**
   * Utility to resolve movie posters to higher quality.
   * If OMDB poster is N/A, we can return a fallback.
   */
  getHighResImage(url: string | null | undefined, fallbackTitle = "Movie"): string {
    if (!url || url === "N/A" || url.includes("null")) {
      return ""; // Handled in UI component as gradient fallback
    }
    if (url.includes("image.tmdb.org")) {
      return url.replace("/w342/", "/original/").replace("/w185/", "/original/").replace("/w500/", "/original/");
    }
    return url;
  }
};
