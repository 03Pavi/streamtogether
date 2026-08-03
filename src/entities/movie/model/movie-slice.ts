import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface Profile {
  name: string;
  avatar: string;
}

export interface WatchlistItem {
  imdbID: string;
  Title: string;
  Year: string;
  Poster: string;
  Type: string;
}

export interface WatchProgress {
  imdbID: string;
  position: number; // seconds
  duration: number; // seconds
  percent: number;
  season?: number;
  episode?: number;
  lastUpdated: number; // timestamp
}

interface MovieState {
  activeProfile: Profile | null;
  watchlist: Record<string, WatchlistItem[]>; // Keyed by profile name
  progress: Record<string, Record<string, WatchProgress>>; // Keyed by profile name, then movie/show IMDb ID
  activeVideo: {
    imdbID: string;
    title: string;
    type: "movie" | "series";
    season?: number;
    episode?: number;
  } | null;
  activeDetailsId: string | null;
}

const initialState: MovieState = {
  activeProfile: {
    name: "Guest",
    avatar: "https://api.dicebear.com/7.x/pixel-art/svg?seed=Guest",
  },
  watchlist: {},
  progress: {},
  activeVideo: null,
  activeDetailsId: null,
};

const movieSlice = createSlice({
  name: "movie",
  initialState,
  reducers: {
    setProfile: (state, action: PayloadAction<Profile>) => {
      state.activeProfile = action.payload;
    },
    logoutProfile: (state) => {
      state.activeProfile = null;
      state.activeVideo = null;
      state.activeDetailsId = null;
    },
    toggleWatchlist: (state, action: PayloadAction<WatchlistItem>) => {
      if (!state.activeProfile) return;
      const profileName = state.activeProfile.name;
      if (!state.watchlist[profileName]) {
        state.watchlist[profileName] = [];
      }
      
      const idx = state.watchlist[profileName].findIndex(
        (item) => item.imdbID === action.payload.imdbID
      );
      if (idx >= 0) {
        // Remove
        state.watchlist[profileName].splice(idx, 1);
      } else {
        // Add
        state.watchlist[profileName].push(action.payload);
      }
    },
    saveProgress: (
      state,
      action: PayloadAction<{
        imdbID: string;
        position: number;
        duration: number;
        season?: number;
        episode?: number;
      }>
    ) => {
      if (!state.activeProfile) return;
      const profileName = state.activeProfile.name;
      const { imdbID, position, duration, season, episode } = action.payload;
      
      if (!state.progress[profileName]) {
        state.progress[profileName] = {};
      }

      const percent = duration > 0 ? Math.round((position / duration) * 100) : 0;
      
      state.progress[profileName][imdbID] = {
        imdbID,
        position,
        duration,
        percent,
        season,
        episode,
        lastUpdated: Date.now(),
      };
    },
    setActiveVideo: (
      state,
      action: PayloadAction<{
        imdbID: string;
        title: string;
        type: "movie" | "series";
        season?: number;
        episode?: number;
      } | null>
    ) => {
      state.activeVideo = action.payload;
    },
    setActiveDetailsId: (state, action: PayloadAction<string | null>) => {
      state.activeDetailsId = action.payload;
    },
  },
});

export const {
  setProfile,
  logoutProfile,
  toggleWatchlist,
  saveProgress,
  setActiveVideo,
  setActiveDetailsId,
} = movieSlice.actions;

export default movieSlice.reducer;
