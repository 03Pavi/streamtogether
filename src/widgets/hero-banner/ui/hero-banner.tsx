"use client";

import React, { useEffect, useState } from "react";
import { Box, Typography, Button, Chip } from "@mui/material";
import { PlayArrow as PlayIcon, InfoOutlined as InfoIcon } from "@mui/icons-material";
import { useDispatch } from "react-redux";
import { setActiveVideo, setActiveDetailsId } from "@/entities/movie/model/movie-slice";
import { omdbApi, MovieDetail } from "@/shared/api/omdb";

interface FeaturedMovie {
  imdbID: string;
  backdropUrl: string;
  tagline: string;
}

const FEATURED_LIST: FeaturedMovie[] = [
  {
    imdbID: "tt0816692", // Interstellar
    backdropUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1600&auto=format&fit=crop",
    tagline: "Mankind was born on Earth. It was never meant to die here.",
  },
  {
    imdbID: "tt0468569", // The Dark Knight
    backdropUrl: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=1600&auto=format&fit=crop",
    tagline: "Why So Serious?",
  },
  {
    imdbID: "tt11767118", // Demon Slayer: Mugen Train (Anime)
    backdropUrl: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?q=80&w=1600&auto=format&fit=crop",
    tagline: "With your blade, bring an end to the nightmare.",
  }
];

export interface HeroMovieItem {
  imdbID: string;
  Title: string;
  Plot: string;
  backdropUrl: string;
  tagline: string;
  Rated: string;
  Year: string;
  Runtime: string;
  imdbRating: string;
  Type: "movie" | "series";
}

interface HeroBannerProps {
  movies?: HeroMovieItem[];
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ movies }) => {
  const dispatch = useDispatch();
  const [slides, setSlides] = useState<Array<{ movie: { tagline: string; backdropUrl: string }; details: any }>>([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (movies && movies.length > 0) {
      const loaded = movies.map(item => ({
        movie: {
          tagline: item.tagline,
          backdropUrl: item.backdropUrl
        },
        details: {
          imdbID: item.imdbID,
          Title: item.Title,
          Plot: item.Plot,
          Rated: item.Rated,
          Year: item.Year,
          Runtime: item.Runtime,
          imdbRating: item.imdbRating,
          Type: item.Type
        }
      }));
      setSlides(loaded);
      setLoading(false);
      return;
    }

    const loadAllSlides = async () => {
      try {
        const loaded = [];
        for (const featured of FEATURED_LIST) {
          const details = await omdbApi.getDetails(featured.imdbID);
          if (details) {
            loaded.push({ movie: featured, details });
          }
        }
        setSlides(loaded);
      } catch (err) {
        console.error("Error loading slideshow details:", err);
      } finally {
        setLoading(false);
      }
    };
    loadAllSlides();
  }, [movies]);

  // Cycle slide every 8 seconds
  useEffect(() => {
    if (slides.length <= 1) return;
    const interval = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [slides]);

  const handlePlay = () => {
    if (slides.length === 0) return;
    const current = slides[activeSlide];
    dispatch(
      setActiveVideo({
        imdbID: current.details.imdbID,
        title: current.details.Title,
        type: current.details.Type === "series" ? "series" : "movie",
      })
    );
  };

  const handleMoreInfo = () => {
    if (slides.length === 0) return;
    const current = slides[activeSlide];
    dispatch(setActiveDetailsId(current.details.imdbID));
  };

  if (loading || slides.length === 0) {
    return (
      <Box
        sx={{
          height: { xs: "50vh", md: "85vh" },
          backgroundColor: "#141414",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      />
    );
  }

  const { movie, details } = slides[activeSlide];

  return (
    <Box
      sx={{
        position: "relative",
        height: { xs: "60vh", md: "85vh" },
        width: "100%",
        backgroundImage: `url(${movie.backdropUrl})`,
        backgroundSize: "cover",
        backgroundPosition: "center 20%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        pb: { xs: 4, md: 12 },
        px: { xs: 3, md: 6 },
        transition: "background-image 0.8s ease-in-out",
      }}
      className="animate-fade-in"
    >
      {/* Dark Overlay masks */}
      <Box
        className="hero-gradient-overlay"
        sx={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 1,
        }}
      />

      {/* Hero Content */}
      <Box
        sx={{
          position: "relative",
          zIndex: 2,
          maxWidth: { xs: "100%", md: "45%" },
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >
        <Typography
          variant="h1"
          sx={{
            fontSize: { xs: "2rem", sm: "3rem", md: "4.5rem" },
            fontWeight: 850,
            textShadow: "2px 2px 4px rgba(0,0,0,0.8)",
            lineHeight: 1.1,
            fontFamily: "'Inter', sans-serif",
            letterSpacing: -1,
          }}
        >
          {details.Title}
        </Typography>

        {/* Tagline / Subtitle */}
        <Typography
          sx={{
            fontSize: { xs: "0.9rem", md: "1.15rem" },
            fontStyle: "italic",
            color: "#10b981",
            fontWeight: 700,
            textShadow: "1px 1px 3px rgba(0,0,0,0.8)",
          }}
        >
          {movie.tagline}
        </Typography>

        {/* Badges metadata */}
        <Box sx={{ display: "flex", gap: 1.5, alignItems: "center", flexWrap: "wrap" }}>
          <Chip
            label={details.Rated !== "N/A" ? details.Rated : "PG-13"}
            size="small"
            sx={{
              backgroundColor: "rgba(255,255,255,0.2)",
              color: "#ffffff",
              fontWeight: "bold",
              borderRadius: "4px",
            }}
          />
          <Typography
            sx={{
              fontSize: "0.9rem",
              fontWeight: 500,
              textShadow: "1px 1px 3px rgba(0,0,0,0.8)",
            }}
          >
            {details.Year}
          </Typography>
          <Typography
            sx={{
              fontSize: "0.9rem",
              fontWeight: 500,
              textShadow: "1px 1px 3px rgba(0,0,0,0.8)",
            }}
          >
            {details.Runtime}
          </Typography>
          {details.imdbRating !== "N/A" && (
            <Chip
              label={`${details.imdbRating} ★`}
              size="small"
              sx={{
                backgroundColor: "#e2b616",
                color: "#000000",
                fontWeight: "bold",
                borderRadius: "4px",
              }}
            />
          )}
        </Box>

        {/* Plot Description */}
        <Typography
          sx={{
            fontSize: { xs: "0.85rem", md: "1rem" },
            color: "#e6e6e6",
            textShadow: "1px 1px 2px rgba(0,0,0,0.8)",
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            lineHeight: 1.4,
          }}
        >
          {details.Plot}
        </Typography>

        {/* Action Buttons */}
        <Box sx={{ display: "flex", gap: 2, mt: 1 }}>
          <Button
            onClick={handlePlay}
            variant="contained"
            startIcon={<PlayIcon sx={{ fontSize: "1.8rem" }} />}
            sx={{
              backgroundColor: "#ffffff",
              color: "#000000",
              fontWeight: "bold",
              px: { xs: 3, md: 4 },
              py: 1.2,
              textTransform: "none",
              fontSize: "1.05rem",
              "&:hover": {
                backgroundColor: "rgba(255, 255, 255, 0.75)",
              },
            }}
          >
            Play
          </Button>

          <Button
            onClick={handleMoreInfo}
            variant="contained"
            startIcon={<InfoIcon />}
            sx={{
              backgroundColor: "rgba(109, 109, 110, 0.7)",
              color: "#ffffff",
              fontWeight: "bold",
              px: { xs: 3, md: 4 },
              py: 1.2,
              textTransform: "none",
              fontSize: "1.05rem",
              "&:hover": {
                backgroundColor: "rgba(109, 109, 110, 0.4)",
              },
            }}
          >
            More Info
          </Button>
        </Box>
      </Box>

      {/* Slide Indicators dot panel */}
      <Box
        sx={{
          position: "absolute",
          right: { xs: 15, md: 45 },
          bottom: { xs: 15, md: 45 },
          zIndex: 5,
          display: "flex",
          gap: 1,
        }}
      >
        {slides.map((_, index) => (
          <Box
            key={index}
            onClick={() => setActiveSlide(index)}
            sx={{
              width: activeSlide === index ? 32 : 10,
              height: 10,
              borderRadius: "5px",
              backgroundColor: activeSlide === index ? "#10b981" : "rgba(255,255,255,0.4)",
              cursor: "pointer",
              transition: "all 0.4s cubic-bezier(0.25, 0.8, 0.25, 1)",
            }}
          />
        ))}
      </Box>
    </Box>
  );
};
