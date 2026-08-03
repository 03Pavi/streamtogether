"use client";

import React, { useEffect, useState } from "react";
import { Box, Typography, Grid, CircularProgress, Container, Dialog, Button, Skeleton } from "@mui/material";
import { useSelector } from "react-redux";
import { RootState } from "@/app/(store)/store";
import { Header } from "@/widgets/header";
import { ProfileSelector } from "@/widgets/profile-selector";
import { HeroBanner } from "@/widgets/hero-banner";
import { MovieRow } from "@/widgets/movie-row";
import { MovieCard } from "@/entities/movie";
import { MovieDetailsModal } from "@/widgets/movie-details-modal";
import { VideoPlayer } from "@/widgets/video-player";
import { watchmodeApi } from "@/shared/api/watchmode";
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

  const [loadingDashboard, setLoadingDashboard] = useState(false);

  // Custom wrapper to push tab to history state
  const handleSetActiveTab = (tab: "home" | "tv" | "movies" | "list") => {
    if (tab !== activeTab) {
      window.history.pushState({ tab }, "", `?tab=${tab}`);
      setActiveTab(tab);
    }
  };

  // Check for tab query params and popstate events on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const tabParam = urlParams.get("tab") as "home" | "tv" | "movies" | "list";

      if (tabParam && ["home", "tv", "movies", "list"].includes(tabParam)) {
        setActiveTab(tabParam);
        // Replace current state so we don't start with a null state
        window.history.replaceState({ tab: tabParam }, "", `?tab=${tabParam}`);
      } else {
        window.history.replaceState({ tab: "home" }, "", "?tab=home");
      }

      const handlePopState = (event: PopStateEvent) => {
        if (event.state && event.state.tab) {
          setActiveTab(event.state.tab);
        } else {
          setActiveTab("home");
        }
      };

      window.addEventListener("popstate", handlePopState);
      return () => window.removeEventListener("popstate", handlePopState);
    }
  }, []);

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
        // Helper to resolve Watchmode titles to full details via Watchmode details endpoint (no OMDB calls!)
        const resolveWatchmodeTitles = async (wmList: any[]) => {
          return Promise.all(
            wmList.map(async (item) => {
              const details = await watchmodeApi.getDetails(item.id);
              if (details) {
                return {
                  imdbID: details.imdb_id || `wm_${item.id}`,
                  Title: details.title,
                  Year: String(details.year || ""),
                  Poster: details.poster || "N/A",
                  Type: details.type === "tv_series" ? "series" : (details.type === "anime" ? "series" : "movie"),
                  // extra details needed for dynamic hero slides
                  Plot: details.plot_overview || "",
                  backdropUrl: details.backdrop ? details.backdrop.replace("/w780/", "/original/").replace("/w342/", "/original/").replace("/w500/", "/original/") : "",
                  tagline: details.genre_names ? details.genre_names.join(" • ") : "",
                  Rated: details.us_rating || "PG-13",
                  Runtime: details.runtime_minutes ? `${details.runtime_minutes} min` : "N/A",
                  imdbRating: details.user_rating ? String(details.user_rating) : "N/A"
                };
              }
              return {
                imdbID: item.imdb_id || `wm_${item.id}`,
                Title: item.title,
                Year: String(item.year || ""),
                Poster: "N/A",
                Type: item.type === "tv_series" ? "series" : (item.type === "anime" ? "series" : "movie"),
                Plot: "",
                backdropUrl: "",
                tagline: "",
                Rated: "PG-13",
                Runtime: "N/A",
                imdbRating: "N/A"
              };
            })
          );
        };

        // 1. Fetch Latest Movies from Watchmode API
        const apiMovies = await watchmodeApi.getTitles("movie", 10, "release_date_desc");
        const cleanLatestMovies = await resolveWatchmodeTitles(apiMovies);
        setLatestMovies(cleanLatestMovies);

        // 2. Fetch Trending TV Shows from Watchmode API
        const apiTV = await watchmodeApi.getTitles("tv_series", 10, "popularity_desc");
        const cleanLatestTV = await resolveWatchmodeTitles(apiTV);
        setTrendingTV(cleanLatestTV);

        // 3. Fetch Curated Popular Blockbusters from Watchmode API (No OMDB calls)
        const apiPopularMovies = await watchmodeApi.getTitles("movie", 15, "popularity_desc");
        const cleanPopularMovies = await resolveWatchmodeTitles(apiPopularMovies);
        setBlockbusters(cleanPopularMovies);


      } catch (err) {
        console.error("Error loading dashboard data:", err);
      } finally {
        setLoadingDashboard(false);
      }
    };

    loadDashboardData();
  }, [activeProfile]);

  // Debounced search trigger (300ms, using Watchmode autocomplete search)
  // Search trigger on committed parent searchQuery (No debouncing, fetches from OMDB)
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    const performSearch = async () => {
      setSearchLoading(true);
      try {
        const results = await omdbApi.search(searchQuery);
        setSearchResults(results);
      } catch (err) {
        console.error("Search API error:", err);
      } finally {
        setSearchLoading(false);
      }
    };

    performSearch();
  }, [searchQuery]);

  // If no profile is chosen, show Netflix Profile Pick screen
  if (!activeProfile) {
    return <ProfileSelector />;
  }

  // Determine which rows to show based on the active navigation tab
  const showHero = searchQuery === "" && activeTab !== "list";
  const isSearchActive = searchQuery.trim().length >= 2;

  return (
    <Box sx={{ minHeight: "100vh", backgroundColor: "#1e1e1e", pb: 8 }}>
      {/* Top Navbar */}
      <Header
        activeTab={activeTab}
        setActiveTab={handleSetActiveTab}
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
        fullScreen
        PaperProps={{
          sx: {
            backgroundColor: "#181818",
            color: "#ffffff",
            p: 3,
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center"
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
            <Grid container spacing={2}>
              {Array.from(new Array(8)).map((_, index) => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={index}>
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                    <Skeleton
                      variant="rectangular"
                      width="100%"
                      height={360}
                      sx={{
                        borderRadius: "4px",
                        backgroundColor: "rgba(255, 255, 255, 0.08)",
                      }}
                    />
                    <Skeleton
                      variant="text"
                      width="80%"
                      sx={{
                        fontSize: "1rem",
                        backgroundColor: "rgba(255, 255, 255, 0.08)",
                      }}
                    />
                    <Skeleton
                      variant="text"
                      width="40%"
                      sx={{
                        fontSize: "0.8rem",
                        backgroundColor: "rgba(255, 255, 255, 0.08)",
                      }}
                    />
                  </Box>
                </Grid>
              ))}
            </Grid>
          ) : searchResults.length > 0 ? (
            <Grid container spacing={2}>
              {searchResults.map((movie) => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={movie.imdbID}>
                  <MovieCard movie={movie} fullWidth={true} />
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
                <Grid item xs={12} sm={6} md={4} lg={3} key={movie.imdbID}>
                  <MovieCard movie={movie} fullWidth={true} />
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
          {showHero && <HeroBanner movies={latestMovies.slice(0, 5)} />}

          <Box
            sx={{
              mt: showHero ? { xs: 4, sm: -4, md: -12 } : 12,
              position: "relative",
              zIndex: 3,
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            {loadingDashboard ? (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 5, px: { xs: 3, md: 6 }, pt: 2 }}>


                {/* Rows of loading cards */}
                {Array.from(new Array(3)).map((_, rowIndex) => (
                  <Box key={rowIndex} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    {/* Row title */}
                    <Skeleton
                      variant="text"
                      width={180}
                      height={30}
                      sx={{ backgroundColor: "rgba(255, 255, 255, 0.08)" }}
                    />
                    {/* Row cards */}
                    <Box sx={{ display: "flex", gap: 2, overflowX: "hidden" }}>
                      {Array.from(new Array(6)).map((_, cardIndex) => (
                        <Box
                          key={cardIndex}
                          sx={{
                            minWidth: { xs: 120, sm: 160, md: 200 },
                            height: { xs: 180, sm: 240, md: 300 },
                          }}
                        >
                          <Skeleton
                            variant="rectangular"
                            width="100%"
                            height="100%"
                            sx={{
                              borderRadius: "4px",
                              backgroundColor: "rgba(255, 255, 255, 0.08)",
                            }}
                          />
                        </Box>
                      ))}
                    </Box>
                  </Box>
                ))}
              </Box>
            ) : (
              <>


                {/* 1. Watchlist (My List Row) - Only show if it contains items */}
                {watchlist.length > 0 && (
                  <MovieRow title="My List" movies={watchlist} />
                )}

                {/* 2. Latest Movies Row - Show under Home/Movies tabs */}
                {(activeTab === "home" || activeTab === "movies") && latestMovies.length > 0 && (
                  <MovieRow title="Latest Movies" movies={latestMovies} />
                )}

                {/* 3. Top 10 Movies Row - Show under Home/Movies tabs */}
                {(activeTab === "home" || activeTab === "movies") && blockbusters.length > 0 && (
                  <MovieRow title="Top 10 Movies Today" movies={blockbusters.slice(0, 10)} isTop10={true} />
                )}

                {/* 4. Blockbusters Row - Show under Home/Movies tabs */}
                {(activeTab === "home" || activeTab === "movies") && blockbusters.length > 0 && (
                  <MovieRow title="Blockbuster Action Movies" movies={blockbusters.slice(3)} />
                )}

                {/* 5. Latest TV Shows Row - Hidden as requested */}

                {/* 6. Trending TV Row - Show under Home/TV Show tabs */}
                {(activeTab === "home" || activeTab === "tv") && trendingTV.length > 0 && (
                  <MovieRow title="Trending Mystery Series" movies={trendingTV} />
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
          © 2026 PlayTogether, Inc. Built for you by Antigravity.
        </Typography>
      </Box>
    </Box>
  );
};
