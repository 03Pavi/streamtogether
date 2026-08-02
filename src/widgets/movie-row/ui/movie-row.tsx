"use client";

import React, { useRef, useState } from "react";
import { Box, Typography, IconButton } from "@mui/material";
import { ChevronLeft as LeftIcon, ChevronRight as RightIcon } from "@mui/icons-material";
import { MovieCard } from "@/entities/movie";

interface MovieRowProps {
  title: string;
  movies: Array<{
    imdbID: string;
    Title: string;
    Year: string;
    Poster: string;
    Type: string;
  }>;
  isTop10?: boolean;
}

export const MovieRow: React.FC<MovieRowProps> = ({ title, movies, isTop10 = false }) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);

  const handleScroll = () => {
    if (rowRef.current) {
      setShowLeftArrow(rowRef.current.scrollLeft > 5);
    }
  };

  const scroll = (direction: "left" | "right") => {
    if (rowRef.current) {
      const { scrollLeft, clientWidth } = rowRef.current;
      const scrollAmount = clientWidth * 0.75;
      const targetScroll =
        direction === "left" ? scrollLeft - scrollAmount : scrollLeft + scrollAmount;

      rowRef.current.scrollTo({
        left: targetScroll,
        behavior: "smooth",
      });
    }
  };

  if (!movies || movies.length === 0) return null;

  return (
    <Box
      sx={{
        mb: 4,
        position: "relative",
        px: { xs: 3, md: 6 },
        "&:hover .scroll-arrow": {
          opacity: 1,
        },
      }}
    >
      {/* Category Title */}
      <Typography
        variant="h6"
        sx={{
          fontSize: { xs: "1.05rem", sm: "1.25rem", md: "1.45rem" },
          fontWeight: 700,
          color: "#e5e5e5",
          mb: 1.5,
          fontFamily: "'Inter', sans-serif",
          display: "inline-block",
          cursor: "pointer",
          "&:hover": {
            color: "#ffffff",
          },
        }}
      >
        {title}
      </Typography>

      {/* Row Container */}
      <Box sx={{ position: "relative" }}>
        {/* Left Arrow */}
        <IconButton
          className="scroll-arrow"
          onClick={() => scroll("left")}
          sx={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            zIndex: 5,
            width: { xs: 30, md: 50 },
            borderRadius: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            color: "#ffffff",
            opacity: showLeftArrow ? 0 : 0, // only show arrow if scrolled
            pointerEvents: showLeftArrow ? "auto" : "none",
            transition: "all 0.3s ease",
            "&:hover": {
              backgroundColor: "rgba(0,0,0,0.8)",
              transform: "scaleY(1.02)",
            },
          }}
        >
          <LeftIcon sx={{ fontSize: { xs: "2rem", md: "3rem" } }} />
        </IconButton>

        {/* Scrollable movies tray */}
        <Box
          ref={rowRef}
          onScroll={handleScroll}
          className="no-scrollbar"
          sx={{
            display: "flex",
            gap: isTop10 ? 3 : 1.5,
            overflowX: "auto",
            scrollBehavior: "smooth",
            py: 1, // Space for scaling outline
            px: isTop10 ? 2 : 0.5,
          }}
        >
          {movies.map((movie, index) => (
            <Box
              key={movie.imdbID}
              sx={{
                display: "flex",
                alignItems: "center",
                position: "relative",
              }}
            >
              {isTop10 && (
                <Typography
                  sx={{
                    fontSize: { xs: "5.5rem", sm: "7rem", md: "8.5rem" },
                    fontWeight: 900,
                    lineHeight: 1,
                    mr: { xs: -1, sm: -2, md: -2.5 },
                    zIndex: 1,
                    color: "#141414",
                    WebkitTextStroke: "2px #595959",
                    fontFamily: "'Inter', sans-serif",
                    userSelect: "none",
                  }}
                >
                  {index + 1}
                </Typography>
              )}
              <Box sx={{ zIndex: 2 }}>
                <MovieCard movie={movie} />
              </Box>
            </Box>
          ))}
        </Box>

        {/* Right Arrow */}
        <IconButton
          className="scroll-arrow"
          onClick={() => scroll("right")}
          sx={{
            position: "absolute",
            right: 0,
            top: 0,
            bottom: 0,
            zIndex: 5,
            width: { xs: 30, md: 50 },
            borderRadius: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            color: "#ffffff",
            opacity: 0,
            transition: "all 0.3s ease",
            "&:hover": {
              backgroundColor: "rgba(0,0,0,0.8)",
              transform: "scaleY(1.02)",
            },
          }}
        >
          <RightIcon sx={{ fontSize: { xs: "2rem", md: "3rem" } }} />
        </IconButton>
      </Box>
    </Box>
  );
};
