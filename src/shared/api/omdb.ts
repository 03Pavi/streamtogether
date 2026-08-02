const OMDB_API_KEY = process.env.NEXT_PUBLIC_OMDB_API_KEY || "69659271";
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

// Memory cache for movie details to avoid hitting OMDB rate limit (1000/day)
const detailCache: Record<string, MovieDetail> = {};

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
      // Map to ensure uniform keys (e.g. show_title -> title)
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
      let url = `${OMDB_BASE_URL}?s=${encodeURIComponent(query)}&page=${page}&apikey=${OMDB_API_KEY}`;
      if (type) {
        url += `&type=${type}`;
      }
      const res = await fetch(url);
      if (!res.ok) throw new Error("OMDB Search failed");
      const data = await res.json();
      if (data.Response === "True") {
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
    
    // Normalize id (apiplayer sometimes returns it without tt prefix if it is TMDB)
    const cacheKey = id.startsWith("tt") ? id : `tt_tmdb_${id}`;
    if (detailCache[cacheKey]) {
      return detailCache[cacheKey];
    }

    try {
      // Ensure we query using the correct parameter
      const param = id.startsWith("tt") ? `i=${id}` : `t=${encodeURIComponent(id)}`;
      const res = await fetch(`${OMDB_BASE_URL}?${param}&plot=full&apikey=${OMDB_API_KEY}`);
      if (!res.ok) throw new Error("OMDB Details fetch failed");
      const data = await res.json();
      if (data.Response === "True") {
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
      const res = await fetch(`${OMDB_BASE_URL}?i=${imdbID}&Season=${season}&apikey=${OMDB_API_KEY}`);
      if (!res.ok) throw new Error("OMDB Season fetch failed");
      const data = await res.json();
      if (data.Response === "True") {
        return data.Episodes || [];
      }
      return [];
    } catch (error) {
      console.error("Error in getSeasonEpisodes:", error);
      return [];
    }
  },

  /**
   * Utility to resolve movie posters to higher quality if they originate from TMDB.
   * If OMDB poster is N/A, we can return a fallback.
   */
  getHighResImage(url: string | null | undefined, fallbackTitle = "Movie"): string {
    if (!url || url === "N/A" || url.includes("null")) {
      return `https://images.unsplash.com/photo-1594909122845-11baa439b7bf?q=80&w=600&auto=format&fit=crop`;
    }
    // If it's a TMDB image, we can request a higher quality version
    if (url.includes("image.tmdb.org")) {
      return url.replace("/w342/", "/original/").replace("/w185/", "/original/").replace("/w500/", "/original/");
    }
    return url;
  }
};
