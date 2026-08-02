"use client";

import React, { useEffect, useState } from "react";
import { Box, Typography, Grid, CircularProgress, Container, Dialog, Button } from "@mui/material";
import { useSelector } from "react-redux";
import { RootState } from "@/app/(store)/store";
import { Header } from "@/widgets/header";
import { ProfileSelector } from "@/widgets/profile-selector";
import { HeroBanner } from "@/widgets/hero-banner";
import { MovieRow } from "@/widgets/movie-row";
import { MovieCard } from "@/entities/movie";
import { MovieDetailsModal } from "@/widgets/movie-details-modal";
import { VideoPlayer } from "@/widgets/video-player";
import { omdbApi } from "@/shared/api/omdb";
import { useWatchParty } from "@/app/providers/watch-party-provider";

export const HomePage: React.FC = () => {
  // Watch Party context
  const { joinRoom } = useWatchParty();
  const [inviteRoomId, setInviteRoomId] = useState<string | null>(null);

  // Profile state from Redux
  const activeProfile = useSelector((state: RootState) => state.movie.activeProfile);
  const watchlist = useSelector(
    (state: RootState) => state.movie.watchlist[activeProfile?.name || ""] || []
  );

  // Tab & Search states
  const [activeTab, setActiveTab] = useState<"home" | "tv" | "movies" | "list">("home");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Dashboard Movies data states
  const [latestMovies, setLatestMovies] = useState<any[]>([]);
  const [latestTVShows, setLatestTVShows] = useState<any[]>([]);
  const [blockbusters, setBlockbusters] = useState<any[]>([]);
  const [trendingTV, setTrendingTV] = useState<any[]>([]);
  const [animeList, setAnimeList] = useState<any[]>([]);
  const [loadingDashboard, setLoadingDashboard] = useState(false);

  // Check for watch party room invite parameters on mount
  useEffect(() => {
    if (!activeProfile) return;
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const roomParam = urlParams.get("room");
      if (roomParam) {
        setInviteRoomId(roomParam);
      }
    }
  }, [activeProfile]);

  // Fetch dashboard lists on mount / when profile is unlocked
  useEffect(() => {
    if (!activeProfile) return;

    const loadDashboardData = async () => {
      setLoadingDashboard(true);
      try {
        // Fetch from apiplayer.ru latest lists
        const apiMovies = await omdbApi.getLatestMovies(1);
        // Filter out null or missing posters/titles
        const cleanLatestMovies = apiMovies
          .filter((m) => m.title && m.poster)
          .map((m) => ({
            imdbID: m.imdb_id,
            Title: m.title || "Movie",
            Year: String(m.year || ""),
            Poster: m.poster || "",
            Type: "movie",
          }));
        setLatestMovies(cleanLatestMovies);

        const apiTV = await omdbApi.getLatestTVShows(1);
        const cleanLatestTV = apiTV
          .filter((m) => m.title && m.poster)
          .map((m) => ({
            imdbID: m.imdb_id,
            Title: m.title || "TV Show",
            Year: "",
            Poster: m.poster || "",
            Type: "series",
          }));
        setLatestTVShows(cleanLatestTV);

        // Fetch curated categories from OMDB (helps populate with high-quality familiar titles)
        const blockbustersRes = await omdbApi.search("Marvel");
        setBlockbusters(blockbustersRes);

        const trendingTVRes = await omdbApi.search("detective", "series");
        setTrendingTV(trendingTVRes);

        // Fetch multiple popular anime in parallel to merge them for a premium selection
        const [narutoList, demonSlayerList, onePieceList, doraemonList] = await Promise.all([
          omdbApi.search("Naruto"),
          omdbApi.search("Demon Slayer"),
          omdbApi.search("One Piece"),
          omdbApi.search("doraemon")
        ]);
        const combinedAnime = [...narutoList, ...demonSlayerList, ...onePieceList, ...doraemonList]
          .filter((item, index, self) => self.findIndex(t => t.imdbID === item.imdbID) === index)
          .slice(0, 15);
        setAnimeList(combinedAnime);
      } catch (err) {
        console.error("Error loading dashboard data:", err);
      } finally {
        setLoadingDashboard(false);
      }
    };

    loadDashboardData();
  }, [activeProfile]);

  // Debounced search trigger
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    setSearchLoading(true);
    const delayDebounce = setTimeout(async () => {
      try {
        const results = await omdbApi.search(searchQuery);
        setSearchResults(results);
      } catch (err) {
        console.error("Search API error:", err);
      } finally {
        setSearchLoading(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  // If no profile is chosen, show Netflix Profile Pick screen
  if (!activeProfile) {
    return <ProfileSelector />;
  }

  // Determine which rows to show based on the active navigation tab
  const showHero = searchQuery === "" && activeTab !== "list";
  const isSearchActive = searchQuery.trim().length >= 2;

  return (
    <Box sx={{ minHeight: "100vh", backgroundColor: "#141414", pb: 8 }}>
      {/* Top Navbar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
      />

      {/* Embedded playback and detail modals */}
      <MovieDetailsModal />
      <VideoPlayer />

      {/* Watch Party Invite Confirmation Dialog */}
      <Dialog
        open={Boolean(inviteRoomId)}
        onClose={() => setInviteRoomId(null)}
        PaperProps={{
          sx: {
            backgroundColor: "#181818",
            color: "#ffffff",
            borderRadius: "8px",
            p: 3,
            maxWidth: 400,
            textAlign: "center",
            border: "1px solid rgba(255,255,255,0.1)",
            boxShadow: "0 8px 32px rgba(0,0,0,0.8)",
          },
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: "bold", mb: 2 }}>
          Netflix PlayTogether
        </Typography>
        <Typography variant="body2" sx={{ color: "#aaa", mb: 3 }}>
          You have been invited to join a collaborative PlayTogether sync stream. Playback will sync with the Host!
        </Typography>
        <Box sx={{ display: "flex", gap: 2, justifyContent: "center" }}>
          <Button
            variant="contained"
            color="primary"
            onClick={async () => {
              if (inviteRoomId) {
                await joinRoom(inviteRoomId);
                window.history.replaceState({}, document.title, window.location.pathname);
                setInviteRoomId(null);
              }
            }}
            sx={{ fontWeight: "bold", textTransform: "none" }}
          >
            Join PlayTogether
          </Button>
          <Button
            variant="outlined"
            onClick={() => {
              window.history.replaceState({}, document.title, window.location.pathname);
              setInviteRoomId(null);
            }}
            sx={{ color: "#fff", borderColor: "#444", textTransform: "none" }}
          >
            Decline
          </Button>
        </Box>
      </Dialog>

      {/* Main Content Area */}
      {isSearchActive ? (
        // Search Results Overlay
        <Container sx={{ pt: 12, px: { xs: 3, md: 6 } }} maxWidth={false}>
          <Typography variant="h5" sx={{ fontWeight: "bold", mb: 4, color: "#999" }}>
            Showing results for: <span style={{ color: "#fff" }}>"{searchQuery}"</span>
          </Typography>

          {searchLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
              <CircularProgress />
            </Box>
          ) : searchResults.length > 0 ? (
            <Grid container spacing={2}>
              {searchResults.map((movie) => (
                <Grid item xs={6} sm={4} md={2.4} lg={2} key={movie.imdbID}>
                  <Box sx={{ transform: "none", transition: "none", width: "100%", height: "100%" }}>
                    <MovieCard movie={movie} />
                  </Box>
                </Grid>
              ))}
            </Grid>
          ) : (
            <Box sx={{ textAlign: "center", py: 10 }}>
              <Typography variant="h6" color="grey.500">
                Your search for "{searchQuery}" did not have any matches.
              </Typography>
              <Typography variant="body2" color="grey.600" sx={{ mt: 1 }}>
                Suggestions: Try a different keyword, search for a genre, or look for a specific actor.
              </Typography>
            </Box>
          )}
        </Container>
      ) : activeTab === "list" ? (
        // Watchlist (My List) Page Grid
        <Container sx={{ pt: 12, px: { xs: 3, md: 6 } }} maxWidth={false}>
          <Typography variant="h4" sx={{ fontWeight: "bold", mb: 4 }}>
            My List
          </Typography>

          {watchlist.length > 0 ? (
            <Grid container spacing={2}>
              {watchlist.map((movie: any) => (
                <Grid item xs={6} sm={4} md={2.4} lg={2} key={movie.imdbID}>
                  <MovieCard movie={movie} />
                </Grid>
              ))}
            </Grid>
          ) : (
            <Box sx={{ textAlign: "center", py: 12 }}>
              <Typography variant="h6" color="grey.500">
                You haven't added any titles to your list yet.
              </Typography>
              <Typography variant="body2" color="grey.600" sx={{ mt: 1 }}>
                Explore movies and click the plus icon to save them here.
              </Typography>
            </Box>
          )}
        </Container>
      ) : (
        // Standard Netflix Browse Dashboard
        <Box>
          {showHero && <HeroBanner />}

          <Box
            sx={{
              mt: showHero ? { xs: -4, md: -12 } : 12,
              position: "relative",
              zIndex: 3,
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            {loadingDashboard ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
                <CircularProgress />
              </Box>
            ) : (
              <>
                {/* 1. Watchlist (My List Row) - Only show if it contains items */}
                {watchlist.length > 0 && (
                  <MovieRow title="My List" movies={watchlist} />
                )}

                {/* 2. Latest Movies Row - Show under Home/Movies tabs */}
                {(activeTab === "home" || activeTab === "movies") && latestMovies.length > 0 && (
                  <MovieRow title="Latest Movies on Netflix" movies={latestMovies} />
                )}

                {/* 3. Top 10 Movies Row - Show under Home/Movies tabs */}
                {(activeTab === "home" || activeTab === "movies") && blockbusters.length > 0 && (
                  <MovieRow title="Top 10 Movies Today" movies={blockbusters.slice(0, 10)} isTop10={true} />
                )}

                {/* 4. Blockbusters Row - Show under Home/Movies tabs */}
                {(activeTab === "home" || activeTab === "movies") && blockbusters.length > 0 && (
                  <MovieRow title="Blockbuster Action Movies" movies={blockbusters.slice(3)} />
                )}

                {/* 5. Latest TV Shows Row - Show under Home/TV Show tabs */}
                {(activeTab === "home" || activeTab === "tv") && latestTVShows.length > 0 && (
                  <MovieRow title="New TV Releases" movies={latestTVShows} />
                )}

                {/* 6. Trending TV Row - Show under Home/TV Show tabs */}
                {(activeTab === "home" || activeTab === "tv") && trendingTV.length > 0 && (
                  <MovieRow title="Trending Mystery Series" movies={trendingTV} />
                )}

                {/* 7. Anime Row - Show under Home/Movies tabs */}
                {(activeTab === "home" || activeTab === "movies") && animeList.length > 0 && (
                  <MovieRow title="Popular Anime on Netflix" movies={animeList} />
                )}
              </>
            )}
          </Box>
        </Box>
      )}

      {/* Netflix Footer */}
      <Box
        sx={{
          mt: 12,
          px: { xs: 4, md: 10 },
          color: "grey.600",
          fontSize: "0.8rem",
          display: "flex",
          flexDirection: "column",
          gap: 3,
        }}
      >
        <Box sx={{ display: "flex", gap: 3, fontSize: "1.1rem" }}>
          {/* Static social links */}
          <span style={{ cursor: "pointer" }}>Facebook</span>
          <span style={{ cursor: "pointer" }}>Instagram</span>
          <span style={{ cursor: "pointer" }}>Twitter</span>
          <span style={{ cursor: "pointer" }}>YouTube</span>
        </Box>
        <Grid container spacing={2} sx={{ maxWidth: 900 }}>
          {["Audio Description", "Help Center", "Gift Cards", "Media Center", "Investor Relations", "Jobs", "Terms of Use", "Privacy", "Legal Notices", "Cookie Preferences", "Corporate Information", "Contact Us"].map((link) => (
            <Grid item xs={6} sm={4} md={3} key={link}>
              <Typography variant="caption" sx={{ cursor: "pointer", "&:hover": { textDecoration: "underline" } }}>
                {link}
              </Typography>
            </Grid>
          ))}
        </Grid>
        <Box sx={{ border: "1px solid #444", display: "inline-block", px: 1.5, py: 0.5, cursor: "pointer", width: "fit-content", mb: 2 }}>
          Service Code
        </Box>
        <Typography variant="caption">
          © 1997-2026 Netflix, Inc. Built for you by Antigravity.
        </Typography>
      </Box>
    </Box>
  );
};
