"use client";

import React from "react";
import { Box, Typography, Grid } from "@mui/material";
import { useDispatch } from "react-redux";
import { setProfile } from "@/entities/movie/model/movie-slice";

const PROFILE_PRESETS = [
  { name: "Dad", avatar: "https://upload.wikimedia.org/wikipedia/commons/0/0b/Netflix-avatar.png", color: "#e50914" },
  { name: "Mom", avatar: "https://wallpapers.com/images/hd/netflix-profile-pictures-1000-x-1000-v207wvoec9xt405s.jpg", color: "#2b90ef" },
  { name: "Kids", avatar: "https://wallpapers.com/images/hd/netflix-profile-pictures-1000-x-1000-qo9h82134t9nv0j0.jpg", color: "#b9090b" },
  { name: "Guest", avatar: "https://wallpapers.com/images/hd/netflix-profile-pictures-1000-x-1000-882asrv1sws7sgf2.jpg", color: "#e2b616" }
];

export const ProfileSelector: React.FC = () => {
  const dispatch = useDispatch();

  const handleSelect = (name: string, avatarUrl: string) => {
    dispatch(setProfile({ name, avatar: avatarUrl }));
  };

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        backgroundColor: "#141414",
        color: "#ffffff",
        position: "relative",
        px: 3,
      }}
      className="animate-fade-in"
    >
      {/* Netflix Logo Top Left */}
      <Box
        sx={{
          position: "absolute",
          top: 30,
          left: 45,
          fontSize: "2.2rem",
          fontWeight: "bold",
          color: "#e50914",
          letterSpacing: 2,
          fontFamily: "'Helvetica Neue', Arial, sans-serif",
          cursor: "default",
        }}
      >
        NETFLIX
      </Box>

      {/* Main Container */}
      <Box sx={{ textAlign: "center", maxWidth: 800 }}>
        <Typography
          variant="h3"
          sx={{
            fontWeight: 500,
            mb: 5,
            fontSize: { xs: "2rem", md: "3.5rem" },
            letterSpacing: 1,
            fontFamily: "inherit",
          }}
        >
          Who's watching?
        </Typography>

        <Grid container spacing={4} justifyContent="center">
          {PROFILE_PRESETS.map((profile) => (
            <Grid item key={profile.name}>
              <Box
                onClick={() => handleSelect(profile.name, profile.avatar)}
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  cursor: "pointer",
                  width: { xs: 100, md: 150 },
                  "&:hover img": {
                    borderColor: "#ffffff",
                  },
                  "&:hover p": {
                    color: "#ffffff",
                  },
                }}
              >
                <Box
                  component="img"
                  src={profile.avatar}
                  alt={profile.name}
                  sx={{
                    width: { xs: 80, md: 120 },
                    height: { xs: 80, md: 120 },
                    borderRadius: "4px",
                    border: "3px solid transparent",
                    transition: "all 0.2s ease-in-out",
                    mb: 1.5,
                  }}
                  onError={(e: any) => {
                    // Fallback to solid color avatar if image fails to load
                    e.target.src = `https://api.dicebear.com/7.x/initials/svg?seed=${profile.name}&backgroundColor=${profile.color.replace("#", "")}`;
                  }}
                />
                <Typography
                  sx={{
                    color: "grey.500",
                    fontSize: { xs: "0.9rem", md: "1.1rem" },
                    transition: "color 0.2s ease-in-out",
                  }}
                >
                  {profile.name}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>

        <Box sx={{ mt: 8 }}>
          <Box
            sx={{
              display: "inline-block",
              border: "1px solid grey",
              color: "grey.500",
              textTransform: "uppercase",
              fontSize: "0.85rem",
              letterSpacing: 2,
              px: 3,
              py: 1,
              cursor: "pointer",
              transition: "all 0.2s ease",
              "&:hover": {
                border: "1px solid #ffffff",
                color: "#ffffff",
              },
            }}
          >
            Manage Profiles
          </Box>
        </Box>
      </Box>
    </Box>
  );
};
