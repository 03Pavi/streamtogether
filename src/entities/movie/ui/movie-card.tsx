"use client";

import React, { useState } from "react";
import { Box, Typography, IconButton, Tooltip } from "@mui/material";
import { PlayArrow as PlayIcon, Add as AddIcon, Check as CheckIcon, KeyboardArrowDown as ArrowDownIcon } from "@mui/icons-material";
import { useDispatch, useSelector } from "react-redux";
import { toggleWatchlist, setActiveVideo, setActiveDetailsId, WatchlistItem } from "@/entities/movie/model/movie-slice";
import { RootState } from "@/app/(store)/store";
import { omdbApi } from "@/shared/api/omdb";

interface MovieCardProps {
  movie: {
    imdbID: string;
    Title: string;
    Year: string;
    Poster: string;
    Type: string;
  };
  fullWidth?: boolean;
}

export const MovieCard: React.FC<MovieCardProps> = ({ movie, fullWidth = false }) => {
  const dispatch = useDispatch();
  const activeProfile = useSelector((state: RootState) => state.movie.activeProfile);
  
  // Check if item is in watchlist
  const watchlist = useSelector(
    (state: RootState) => state.movie.watchlist[activeProfile?.name || ""] || []
  );
  const isInWatchlist = watchlist.some((item: WatchlistItem) => item.imdbID === movie.imdbID);

  const [isHovered, setIsHovered] = useState(false);

  const handlePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch(
      setActiveVideo({
        imdbID: movie.imdbID,
        title: movie.Title,
        type: movie.Type === "series" ? "series" : "movie",
      })
    );
  };

  const handleWatchlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    const item: WatchlistItem = {
      imdbID: movie.imdbID,
      Title: movie.Title,
      Year: movie.Year,
      Poster: movie.Poster,
      Type: movie.Type,
    };
    dispatch(toggleWatchlist(item));
  };

  const handleDetails = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch(setActiveDetailsId(movie.imdbID));
  };

  const resolvedPoster = omdbApi.getHighResImage(movie.Poster, movie.Title);
  const [imgError, setImgError] = useState(!resolvedPoster);

  return (
    <Box
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleDetails}
      className="movie-card-container"
      sx={{
        flex: "0 0 auto",
        width: fullWidth ? "100%" : { xs: 130, sm: 160, md: 190 },
        height: fullWidth ? "auto" : { xs: 195, sm: 240, md: 285 },
        aspectRatio: fullWidth ? "2/3" : "unset",
        position: "relative",
        borderRadius: "6px",
        overflow: "hidden",
        backgroundColor: "#1c1c1c",
        userSelect: "none",
        boxShadow: "0 4px 10px rgba(0,0,0,0.3)",
      }}
    >
      {/* Movie Poster Image */}
      {!imgError ? (
        <Box
          component="img"
          src={resolvedPoster}
          alt={movie.Title}
          onError={() => setImgError(true)}
          sx={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transition: "transform 0.4s ease",
            transform: isHovered ? "scale(1.05)" : "scale(1)",
          }}
        />
      ) : (
        <Box
          sx={{
            width: "100%",
            height: "100%",
            background: "linear-gradient(135deg, #1f1f1f 0%, #0c0c0c 100%)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            p: 2,
            boxSizing: "border-box",
            border: "1px solid rgba(255,255,255,0.05)",
            transition: "transform 0.4s ease",
            transform: isHovered ? "scale(1.05)" : "scale(1)",
          }}
        >
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography
              sx={{
                fontSize: "0.6rem",
                color: "#e50914",
                fontWeight: "bold",
                textTransform: "uppercase",
                border: "1px solid #e50914",
                px: 0.5,
                borderRadius: "2px",
              }}
            >
              {movie.Type}
            </Typography>
            <Typography sx={{ fontSize: "0.65rem", color: "#888" }}>
              {movie.Year}
            </Typography>
          </Box>
          <Typography
            sx={{
              fontSize: "0.85rem",
              fontWeight: "bold",
              color: "#fff",
              textAlign: "center",
              my: "auto",
              display: "-webkit-box",
              WebkitLineClamp: 3,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {movie.Title}
          </Typography>
          <Box sx={{ height: "3px", backgroundColor: "#e50914", borderRadius: "1px", width: "40%", mx: "auto" }} />
        </Box>
      )}

      {/* Hover Info Overlay */}
      <Box
        sx={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          background: "linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.7) 60%, rgba(0,0,0,0) 100%)",
          padding: { xs: 1, sm: 1.5 },
          display: "flex",
          flexDirection: "column",
          gap: 0.5,
          opacity: isHovered ? 1 : 0,
          transform: isHovered ? "translateY(0)" : "translateY(10px)",
          transition: "opacity 0.3s ease, transform 0.3s ease",
          zIndex: 2,
        }}
      >
        {/* Title */}
        <Typography
          sx={{
            fontSize: { xs: "0.75rem", sm: "0.85rem", md: "0.95rem" },
            fontWeight: "bold",
            color: "#ffffff",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            textShadow: "1px 1px 2px rgba(0,0,0,0.8)",
          }}
        >
          {movie.Title}
        </Typography>

        {/* Info row */}
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography
            sx={{
              fontSize: { xs: "0.65rem", sm: "0.75rem" },
              color: "#aaaaaa",
              fontWeight: 500,
            }}
          >
            {movie.Year}
          </Typography>
          <Typography
            sx={{
              fontSize: { xs: "0.6rem", sm: "0.7rem" },
              color: "#e50914",
              fontWeight: "bold",
              textTransform: "uppercase",
              border: "1px solid #e50914",
              px: 0.5,
              borderRadius: "2px",
            }}
          >
            {movie.Type}
          </Typography>
        </Box>

        {/* Buttons row */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.8,
            mt: 0.5,
            justifyContent: "space-between",
          }}
        >
          <Box sx={{ display: "flex", gap: 0.5 }}>
            {/* Play Button */}
            <Tooltip title="Play" arrow placement="top">
              <IconButton
                onClick={handlePlay}
                size="small"
                sx={{
                  backgroundColor: "#ffffff",
                  color: "#000000",
                  width: { xs: 24, sm: 30 },
                  height: { xs: 24, sm: 30 },
                  "&:hover": {
                    backgroundColor: "rgba(255,255,255,0.8)",
                  },
                }}
              >
                <PlayIcon sx={{ fontSize: { xs: "1rem", sm: "1.2rem" } }} />
              </IconButton>
            </Tooltip>

            {/* Watchlist Button */}
            <Tooltip title={isInWatchlist ? "Remove from My List" : "Add to My List"} arrow placement="top">
              <IconButton
                onClick={handleWatchlist}
                size="small"
                sx={{
                  backgroundColor: "rgba(255, 255, 255, 0.15)",
                  color: "#ffffff",
                  border: "1px solid rgba(255, 255, 255, 0.4)",
                  width: { xs: 24, sm: 30 },
                  height: { xs: 24, sm: 30 },
                  "&:hover": {
                    backgroundColor: "rgba(255, 255, 255, 0.3)",
                  },
                }}
              >
                {isInWatchlist ? (
                  <CheckIcon sx={{ fontSize: { xs: "0.9rem", sm: "1.1rem" } }} />
                ) : (
                  <AddIcon sx={{ fontSize: { xs: "0.9rem", sm: "1.1rem" } }} />
                )}
              </IconButton>
            </Tooltip>
          </Box>

          {/* Details Arrow Button */}
          <Tooltip title="More Info" arrow placement="top">
            <IconButton
              onClick={handleDetails}
              size="small"
              sx={{
                backgroundColor: "rgba(255, 255, 255, 0.15)",
                color: "#ffffff",
                border: "1px solid rgba(255, 255, 255, 0.4)",
                width: { xs: 24, sm: 30 },
                height: { xs: 24, sm: 30 },
                "&:hover": {
                  backgroundColor: "rgba(255, 255, 255, 0.3)",
                },
              }}
            >
              <ArrowDownIcon sx={{ fontSize: { xs: "0.9rem", sm: "1.1rem" } }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
    </Box>
  );
};
