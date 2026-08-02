"use client";

import React, { useEffect, useState } from "react";
import { Dialog, Box, Typography, IconButton, Button, Grid, Divider, Select, MenuItem, FormControl, InputLabel, CircularProgress, Tooltip } from "@mui/material";
import { Close as CloseIcon, PlayArrow as PlayIcon, Add as AddIcon, Check as CheckIcon, Grade as StarIcon } from "@mui/icons-material";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/app/(store)/store";
import { setActiveDetailsId, setActiveVideo, toggleWatchlist, WatchlistItem } from "@/entities/movie/model/movie-slice";
import { omdbApi, MovieDetail } from "@/shared/api/omdb";

export const MovieDetailsModal: React.FC = () => {
  const dispatch = useDispatch();
  
  // States from Redux
  const activeDetailsId = useSelector((state: RootState) => state.movie.activeDetailsId);
  const activeProfile = useSelector((state: RootState) => state.movie.activeProfile);
  const watchlist = useSelector(
    (state: RootState) => state.movie.watchlist[activeProfile?.name || ""] || []
  );

  // Local States
  const [details, setDetails] = useState<MovieDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [seasons, setSeasons] = useState<number[]>([]);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [episodes, setEpisodes] = useState<any[]>([]);
  const [episodesLoading, setEpisodesLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<any[]>([]);

  // Check if current item is in watchlist
  const isInWatchlist = watchlist.some((item: WatchlistItem) => item.imdbID === details?.imdbID);

  const handleClose = () => {
    dispatch(setActiveDetailsId(null));
  };

  // Fetch movie/series details
  useEffect(() => {
    if (!activeDetailsId) {
      setDetails(null);
      return;
    }

    const fetchAllData = async () => {
      setLoading(true);
      try {
        const data = await omdbApi.getDetails(activeDetailsId);
        if (data) {
          setDetails(data);
          setSelectedSeason(1);
          setEpisodes([]);
          
          // If it's a TV show, prepare seasons array
          if (data.Type === "series" && data.totalSeasons) {
            const numSeasons = parseInt(data.totalSeasons, 10);
            if (!isNaN(numSeasons)) {
              setSeasons(Array.from({ length: numSeasons }, (_, i) => i + 1));
            } else {
              setSeasons([]);
            }
          } else {
            setSeasons([]);
          }

          // Fetch recommendations based on the first genre
          const primaryGenre = data.Genre ? data.Genre.split(",")[0].trim() : "Movie";
          const searchResults = await omdbApi.search(primaryGenre, data.Type === "series" ? "series" : "movie");
          // Filter out the current movie
          const filtered = searchResults
            .filter((item) => item.imdbID !== data.imdbID)
            .slice(0, 6);
          setRecommendations(filtered);
        }
      } catch (err) {
        console.error("Error loading movie details modal:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, [activeDetailsId]);

  // Fetch episodes when selectedSeason or details changes (for TV Shows)
  useEffect(() => {
    if (!details || details.Type !== "series" || !activeDetailsId) return;

    const fetchEpisodes = async () => {
      setEpisodesLoading(true);
      try {
        const list = await omdbApi.getSeasonEpisodes(activeDetailsId, selectedSeason);
        setEpisodes(list);
      } catch (err) {
        console.error("Error loading season episodes:", err);
      } finally {
        setEpisodesLoading(false);
      }
    };

    fetchEpisodes();
  }, [details, selectedSeason, activeDetailsId]);

  const handlePlayMain = () => {
    if (!details) return;
    dispatch(
      setActiveVideo({
        imdbID: details.imdbID,
        title: details.Title,
        type: details.Type === "series" ? "series" : "movie",
        season: details.Type === "series" ? 1 : undefined,
        episode: details.Type === "series" ? 1 : undefined,
      })
    );
    handleClose();
  };

  const handlePlayEpisode = (epNum: number, epTitle: string) => {
    if (!details) return;
    dispatch(
      setActiveVideo({
        imdbID: details.imdbID,
        title: `${details.Title} - S${selectedSeason}E${epNum}: ${epTitle}`,
        type: "series",
        season: selectedSeason,
        episode: epNum,
      })
    );
    handleClose();
  };

  const handleWatchlistToggle = () => {
    if (!details) return;
    const item: WatchlistItem = {
      imdbID: details.imdbID,
      Title: details.Title,
      Year: details.Year,
      Poster: details.Poster,
      Type: details.Type,
    };
    dispatch(toggleWatchlist(item));
  };

  const handleSelectRecommendation = (id: string) => {
    dispatch(setActiveDetailsId(id));
  };

  return (
    <Dialog
      open={Boolean(activeDetailsId)}
      onClose={handleClose}
      scroll="body"
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          backgroundColor: "#181818",
          color: "#ffffff",
          borderRadius: "8px",
          overflow: "hidden",
          boxShadow: "0 10px 30px rgba(0,0,0,0.9)",
          margin: { xs: 1.5, md: 4 },
        },
      }}
    >
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: 400 }}>
          <CircularProgress color="primary" />
        </Box>
      ) : details ? (
        <Box sx={{ position: "relative" }}>
          {/* Header Banner */}
          <Box
            sx={{
              position: "relative",
              height: { xs: 250, sm: 380, md: 420 },
              width: "100%",
              backgroundImage: `url(${omdbApi.getHighResImage(details.Poster, details.Title)})`,
              backgroundSize: "cover",
              backgroundPosition: "center 20%",
              display: "flex",
              alignItems: "flex-end",
              padding: { xs: 3, md: 5 },
            }}
          >
            {/* Backdrop blurring overlay for visual aesthetics */}
            <Box
              sx={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "rgba(0, 0, 0, 0.4)",
                backgroundImage: "linear-gradient(to top, #181818 0%, rgba(24, 24, 24, 0.8) 25%, rgba(0,0,0,0) 80%)",
                zIndex: 1,
              }}
            />

            {/* Close Button */}
            <IconButton
              onClick={handleClose}
              sx={{
                position: "absolute",
                top: 16,
                right: 16,
                zIndex: 10,
                backgroundColor: "rgba(0,0,0,0.7)",
                color: "#ffffff",
                "&:hover": {
                  backgroundColor: "rgba(0,0,0,0.9)",
                },
              }}
            >
              <CloseIcon />
            </IconButton>

            {/* Banner Content (Title & Quick controls) */}
            <Box sx={{ position: "relative", zIndex: 2, width: "100%" }}>
              <Typography
                variant="h3"
                sx={{
                  fontWeight: 800,
                  fontSize: { xs: "1.8rem", sm: "2.5rem", md: "3.5rem" },
                  textShadow: "2px 2px 8px rgba(0,0,0,0.8)",
                  mb: 3,
                  lineHeight: 1.1,
                }}
              >
                {details.Title}
              </Typography>

              <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                <Button
                  onClick={handlePlayMain}
                  variant="contained"
                  startIcon={<PlayIcon sx={{ fontSize: "1.8rem" }} />}
                  sx={{
                    backgroundColor: "#ffffff",
                    color: "#000000",
                    fontWeight: "bold",
                    px: 4,
                    py: 1,
                    textTransform: "none",
                    fontSize: "1rem",
                    "&:hover": {
                      backgroundColor: "rgba(255, 255, 255, 0.8)",
                    },
                  }}
                >
                  Play
                </Button>

                <Tooltip title={isInWatchlist ? "Remove from My List" : "Add to My List"}>
                  <IconButton
                    onClick={handleWatchlistToggle}
                    sx={{
                      backgroundColor: "rgba(0,0,0,0.6)",
                      color: "#ffffff",
                      border: "1px solid rgba(255,255,255,0.4)",
                      width: 44,
                      height: 44,
                      "&:hover": {
                        backgroundColor: "rgba(255, 255, 255, 0.1)",
                      },
                    }}
                  >
                    {isInWatchlist ? <CheckIcon /> : <AddIcon />}
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
          </Box>

          {/* Details Content Columns */}
          <Box sx={{ p: { xs: 3, md: 5 } }}>
            <Grid container spacing={4}>
              {/* Left Column - Metadata & Plot */}
              <Grid item xs={12} md={8}>
                <Box sx={{ display: "flex", gap: 2, alignItems: "center", mb: 2, flexWrap: "wrap" }}>
                  <Typography sx={{ color: "#46d369", fontWeight: "bold", fontSize: "0.95rem" }}>
                    {details.imdbRating !== "N/A" ? `${Math.round(parseFloat(details.imdbRating) * 10)}% Match` : "95% Match"}
                  </Typography>
                  <Typography sx={{ color: "#a3a3a3" }}>{details.Year}</Typography>
                  <Box
                    sx={{
                      border: "1px solid rgba(255,255,255,0.4)",
                      px: 0.8,
                      py: 0.1,
                      fontSize: "0.75rem",
                      borderRadius: "3px",
                      textTransform: "uppercase",
                    }}
                  >
                    {details.Rated !== "N/A" ? details.Rated : "PG-13"}
                  </Box>
                  <Typography sx={{ color: "#a3a3a3" }}>{details.Runtime}</Typography>
                </Box>

                <Typography
                  sx={{
                    fontSize: "1rem",
                    lineHeight: 1.6,
                    color: "#e6e6e6",
                    mb: 4,
                  }}
                >
                  {details.Plot}
                </Typography>
              </Grid>

              {/* Right Column - Cast, Genre, Info */}
              <Grid item xs={12} md={4}>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                  <Typography variant="body2" sx={{ color: "#a3a3a3" }}>
                    <span style={{ color: "#ffffff", fontWeight: "600" }}>Cast: </span>
                    {details.Actors}
                  </Typography>

                  <Typography variant="body2" sx={{ color: "#a3a3a3" }}>
                    <span style={{ color: "#ffffff", fontWeight: "600" }}>Genres: </span>
                    {details.Genre}
                  </Typography>

                  {details.Director !== "N/A" && (
                    <Typography variant="body2" sx={{ color: "#a3a3a3" }}>
                      <span style={{ color: "#ffffff", fontWeight: "600" }}>Director: </span>
                      {details.Director}
                    </Typography>
                  )}

                  {details.Writer !== "N/A" && (
                    <Typography variant="body2" sx={{ color: "#a3a3a3" }}>
                      <span style={{ color: "#ffffff", fontWeight: "600" }}>Writer: </span>
                      {details.Writer}
                    </Typography>
                  )}

                  {details.Awards !== "N/A" && (
                    <Typography variant="body2" sx={{ color: "#a3a3a3" }}>
                      <span style={{ color: "#ffffff", fontWeight: "600" }}>Awards: </span>
                      {details.Awards}
                    </Typography>
                  )}
                </Box>
              </Grid>
            </Grid>

            {/* TV Show Episodes Section */}
            {details.Type === "series" && seasons.length > 0 && (
              <Box sx={{ mt: 6 }}>
                <Divider sx={{ borderColor: "#333333", mb: 4 }} />
                
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
                  <Typography variant="h5" sx={{ fontWeight: "bold" }}>
                    Episodes
                  </Typography>
                  <FormControl size="small" sx={{ minWidth: 140, borderColor: "#333333" }}>
                    <Select
                      value={selectedSeason}
                      onChange={(e) => setSelectedSeason(Number(e.target.value))}
                      sx={{
                        color: "#ffffff",
                        backgroundColor: "#2f2f2f",
                        borderRadius: "4px",
                        fontSize: "0.9rem",
                        "& .MuiOutlinedInput-notchedOutline": {
                          borderColor: "#444444",
                        },
                      }}
                    >
                      {seasons.map((seasonNum) => (
                        <MenuItem key={seasonNum} value={seasonNum}>
                          Season {seasonNum}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Box>

                {episodesLoading ? (
                  <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                    <CircularProgress size={30} />
                  </Box>
                ) : (
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    {episodes.map((ep: any) => (
                      <Box
                        key={ep.imdbID}
                        onClick={() => handlePlayEpisode(Number(ep.Episode), ep.Title)}
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          p: 2,
                          backgroundColor: "#222222",
                          borderRadius: "6px",
                          cursor: "pointer",
                          transition: "background-color 0.2s",
                          "&:hover": {
                            backgroundColor: "#2e2e2e",
                          },
                        }}
                      >
                        {/* Episode Number */}
                        <Typography
                          variant="h5"
                          sx={{
                            color: "grey.500",
                            width: 45,
                            fontWeight: 700,
                            textAlign: "center",
                            mr: 2,
                          }}
                        >
                          {ep.Episode}
                        </Typography>

                        {/* Episode Meta */}
                        <Box sx={{ flex: 1 }}>
                          <Typography sx={{ fontWeight: "bold", fontSize: "0.95rem" }}>
                            {ep.Title}
                          </Typography>
                          <Typography variant="caption" sx={{ color: "grey.500" }}>
                            Released: {ep.Released}
                          </Typography>
                        </Box>

                        {/* Rating and Play action */}
                        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                          {ep.imdbRating !== "N/A" && (
                            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                              <StarIcon sx={{ color: "#e2b616", fontSize: "1rem" }} />
                              <Typography sx={{ fontSize: "0.85rem", fontWeight: "bold" }}>
                                {ep.imdbRating}
                              </Typography>
                            </Box>
                          )}
                          <IconButton
                            size="small"
                            sx={{
                              backgroundColor: "#ffffff",
                              color: "#000000",
                              "&:hover": {
                                backgroundColor: "rgba(255,255,255,0.8)",
                              },
                            }}
                          >
                            <PlayIcon sx={{ fontSize: "1.1rem" }} />
                          </IconButton>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                )}
              </Box>
            )}

            {/* Recommendations Section */}
            {recommendations.length > 0 && (
              <Box sx={{ mt: 6 }}>
                <Divider sx={{ borderColor: "#333333", mb: 4 }} />
                <Typography variant="h5" sx={{ fontWeight: "bold", mb: 3 }}>
                  More Like This
                </Typography>
                <Grid container spacing={2}>
                  {recommendations.map((rec) => (
                    <Grid item xs={6} sm={4} key={rec.imdbID}>
                      <Box
                        onClick={() => handleSelectRecommendation(rec.imdbID)}
                        sx={{
                          backgroundColor: "#2f2f2f",
                          borderRadius: "4px",
                          overflow: "hidden",
                          cursor: "pointer",
                          height: "100%",
                          transition: "transform 0.2s, background-color 0.2s",
                          "&:hover": {
                            transform: "scale(1.03)",
                            backgroundColor: "#3a3a3a",
                          },
                        }}
                      >
                        <Box
                          component="img"
                          src={omdbApi.getHighResImage(rec.Poster, rec.Title)}
                          alt={rec.Title}
                          sx={{
                            width: "100%",
                            height: 180,
                            objectFit: "cover",
                          }}
                        />
                        <Box sx={{ p: 1.5 }}>
                          <Typography
                            sx={{
                              fontWeight: "bold",
                              fontSize: "0.85rem",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {rec.Title}
                          </Typography>
                          <Typography variant="caption" sx={{ color: "grey.500" }}>
                            {rec.Year}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            )}
          </Box>
        </Box>
      ) : null}
    </Dialog>
  );
};
