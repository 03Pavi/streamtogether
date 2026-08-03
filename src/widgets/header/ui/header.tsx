"use client";

import React, { useState, useEffect } from "react";
import { Box, Typography, IconButton, InputBase, Menu, MenuItem, Avatar, BottomNavigation, BottomNavigationAction, Paper } from "@mui/material";
import { Search as SearchIcon, Clear as ClearIcon, Notifications as NotificationsIcon, ArrowDropDown as ArrowDropDownIcon, ExitToApp as LogoutIcon, Home as HomeIcon, Tv as TvIcon, Movie as MovieIcon, FormatListBulleted as ListIcon } from "@mui/icons-material";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/app/(store)/store";
import { logoutProfile, setActiveDetailsId } from "@/entities/movie/model/movie-slice";
import { watchmodeApi } from "@/shared/api/watchmode";

interface HeaderProps {
  activeTab: "home" | "tv" | "movies" | "list";
  setActiveTab: (tab: "home" | "tv" | "movies" | "list") => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
}) => {
  const dispatch = useDispatch();
  const activeProfile = useSelector((state: RootState) => state.movie.activeProfile);
  
  const [isScrolled, setIsScrolled] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  // Local query state to allow lag-free typing before sending search request
  const [localQuery, setLocalQuery] = useState(searchQuery);

  // Synchronize local input state when parent searchQuery changes (e.g., cleared on tab navigations)
  useEffect(() => {
    setLocalQuery(searchQuery);
  }, [searchQuery]);

  const handleSearchSubmit = () => {
    if (localQuery.trim().length >= 2) {
      setSearchQuery(localQuery);
      setIsDropdownVisible(false);
    }
  };

  const handleSearchIconClick = () => {
    if (!isSearchExpanded) {
      setIsSearchExpanded(true);
    } else {
      if (localQuery.trim().length >= 2) {
        handleSearchSubmit();
      } else {
        setIsSearchExpanded(false);
      }
    }
  };

  const [autocompleteResults, setAutocompleteResults] = useState<any[]>([]);
  const [isDropdownVisible, setIsDropdownVisible] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  // Debounced autocomplete fetch inside Header
  useEffect(() => {
    if (!localQuery || localQuery.trim().length < 2) {
      setAutocompleteResults([]);
      setIsDropdownVisible(false);
      return;
    }

    setSearchLoading(true);
    const handler = setTimeout(async () => {
      try {
        const results = await watchmodeApi.autocompleteSearch(localQuery);
        setAutocompleteResults(results.slice(0, 8)); // Top 8 suggestions
        setIsDropdownVisible(true);
      } catch (err) {
        console.error("Autocomplete search error:", err);
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => clearTimeout(handler);
  }, [localQuery]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest(".search-container")) {
        setIsDropdownVisible(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleOpenMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleCloseMenu = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    dispatch(logoutProfile());
    handleCloseMenu();
  };

  return (
    <Box
      sx={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 68,
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        px: { xs: 2, md: 6 },
        background: isScrolled
          ? "#141414"
          : "linear-gradient(to bottom, rgba(0, 0, 0, 0.7) 10%, rgba(0, 0, 0, 0) 100%)",
        transition: "background-color 0.4s ease-in-out",
      }}
    >
      {/* Left side: Logo & Navigation */}
      <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 2, md: 5 } }}>
        <Typography
          onClick={() => {
            setActiveTab("home");
            setSearchQuery("");
            setIsSearchExpanded(false);
          }}
          sx={{
            fontSize: { xs: "1.2rem", md: "1.6rem" },
            fontWeight: "bold",
            color: "#10b981",
            letterSpacing: 1,
            cursor: "pointer",
            userSelect: "none",
            fontFamily: "'Helvetica Neue', Arial, sans-serif",
            display: isSearchExpanded ? { xs: "none", sm: "block" } : "block", // Hide logo on mobile when search is expanded
          }}
        >
          PLAYTOGETHER
        </Typography>

        <Box sx={{ display: "flex", gap: 3, alignItems: "center" }}>
          {([
            { id: "home", label: "Home" },
            { id: "tv", label: "TV Shows" },
            { id: "movies", label: "Movies" },
            { id: "list", label: "My List" },
          ] as const).map((tab) => (
            <Typography
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                // When navigating tabs, clear search
                if (searchQuery) setSearchQuery("");
              }}
              sx={{
                fontSize: "0.85rem",
                color: activeTab === tab.id ? "#ffffff" : "#b3b3b3",
                fontWeight: activeTab === tab.id ? 600 : 400,
                cursor: "pointer",
                transition: "color 0.2s ease",
                "&:hover": {
                  color: "#b3b3b3",
                },
                display: { xs: "none", md: "block" }, // Hide top nav links completely on mobile
              }}
            >
              {tab.label}
            </Typography>
          ))}
        </Box>
      </Box>

      {/* Right side: Search, Profile Menu */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        {/* Search bar */}
        <Box
          className="search-container"
          sx={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            border: isSearchExpanded ? "1px solid #ffffff" : "1px solid transparent",
            backgroundColor: isSearchExpanded ? "rgba(0,0,0,0.6)" : "transparent",
            borderRadius: "4px",
            px: 1,
            py: 0.2,
            transition: "all 0.3s ease",
          }}
        >
          <IconButton
            onClick={handleSearchIconClick}
            sx={{ color: "#ffffff", p: 0.5 }}
          >
            <SearchIcon sx={{ fontSize: "1.3rem" }} />
          </IconButton>
          <InputBase
            value={localQuery}
            onChange={(e) => {
              setLocalQuery(e.target.value);
              setIsDropdownVisible(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSearchSubmit();
              }
            }}
            onFocus={() => {
              if (localQuery.trim().length >= 2) {
                setIsDropdownVisible(true);
              }
            }}
            placeholder="Search..."
            autoFocus={isSearchExpanded}
            sx={{
              ml: 1,
              flex: 1,
              color: "#ffffff",
              fontSize: "0.85rem",
              width: isSearchExpanded ? { xs: 180, sm: 220 } : 0,
              opacity: isSearchExpanded ? 1 : 0,
              transition: "width 0.3s ease, opacity 0.3s ease",
              p: 0,
            }}
          />
          {isSearchExpanded && localQuery && (
            <IconButton
              onClick={() => {
                setLocalQuery("");
                setSearchQuery("");
                setAutocompleteResults([]);
                setIsDropdownVisible(false);
              }}
              sx={{ color: "#ffffff", p: 0.2 }}
            >
              <ClearIcon sx={{ fontSize: "1rem" }} />
            </IconButton>
          )}

          {/* Autocomplete Dropdown overlay */}
          {isDropdownVisible && autocompleteResults.length > 0 && isSearchExpanded && (
            <Box
              sx={{
                position: "absolute",
                top: "100%",
                right: 0,
                mt: 1,
                width: { xs: 260, sm: 300 },
                maxHeight: 350,
                overflowY: "auto",
                backgroundColor: "#181818",
                border: "1px solid #333333",
                borderRadius: "4px",
                boxShadow: "0px 8px 16px rgba(0,0,0,0.8)",
                zIndex: 1100,
                "&::-webkit-scrollbar": {
                  width: "6px",
                },
                "&::-webkit-scrollbar-thumb": {
                  backgroundColor: "#444444",
                  borderRadius: "3px",
                },
              }}
            >
              {autocompleteResults.map((item) => (
                <Box
                  key={item.id}
                  onClick={() => {
                    dispatch(setActiveDetailsId(item.imdb_id || `wm_${item.id}`));
                    setIsDropdownVisible(false);
                  }}
                  sx={{
                    display: "flex",
                    gap: 1.5,
                    p: 1.2,
                    borderBottom: "1px solid #282828",
                    cursor: "pointer",
                    transition: "background-color 0.2s",
                    "&:hover": {
                      backgroundColor: "#282828",
                    },
                    "&:last-child": {
                      borderBottom: "none",
                    },
                  }}
                >
                  <Box
                    component="img"
                    src={item.image_url || "https://via.placeholder.com/40x60?text=No+Poster"}
                    alt={item.name}
                    sx={{
                      width: 40,
                      height: 56,
                      borderRadius: "2px",
                      objectFit: "cover",
                    }}
                  />
                  <Box sx={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
                    <Typography sx={{ color: "#ffffff", fontSize: "0.85rem", fontWeight: "bold", lineHeight: 1.2 }}>
                      {item.name}
                    </Typography>
                    <Typography sx={{ color: "#aaaaaa", fontSize: "0.75rem", mt: 0.5 }}>
                      {item.year ? `${item.year}` : ""} • {item.type === "tv_series" ? "TV Series" : "Movie"}
                    </Typography>
                  </Box>
                </Box>
              ))}
            </Box>
          )}
        </Box>

        {/* Notifications Icon (Static) */}
        <IconButton sx={{ color: "#ffffff", display: { xs: "none", sm: "inline-flex" } }}>
          <NotificationsIcon sx={{ fontSize: "1.3rem" }} />
        </IconButton>

        {/* Profile Avatar Dropdown */}
        <Box sx={{ display: "flex", alignItems: "center", cursor: "pointer" }} onClick={handleOpenMenu}>
          <Avatar
            src={activeProfile?.avatar}
            variant="rounded"
            sx={{
              width: 32,
              height: 32,
              borderRadius: "4px",
              backgroundColor: "#2b90ef",
            }}
          />
          <ArrowDropDownIcon sx={{ color: "#ffffff", ml: 0.5 }} />
        </Box>

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleCloseMenu}
          PaperProps={{
            sx: {
              mt: 1.5,
              backgroundColor: "#000000",
              color: "#ffffff",
              border: "1px solid #333333",
              borderRadius: "4px",
              minWidth: 150,
            },
          }}
        >
          <Box sx={{ px: 2, py: 1, borderBottom: "1px solid #333333" }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
              {activeProfile?.name}
            </Typography>
            <Typography variant="caption" sx={{ color: "grey.500" }}>
              Active Profile
            </Typography>
          </Box>
          <MenuItem onClick={handleLogout} sx={{ fontSize: "0.85rem", gap: 1, py: 1.5 }}>
            <LogoutIcon sx={{ fontSize: "1rem" }} />
            Sign out of PlayTogether
          </MenuItem>
        </Menu>
      </Box>

      {/* Mobile Bottom Dock navigation bar */}
      <Paper
        elevation={3}
        sx={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 1000,
          display: { xs: "block", md: "none" },
          backgroundColor: "#141414",
          borderTop: "1px solid rgba(255, 255, 255, 0.1)",
        }}
      >
        <BottomNavigation
          value={activeTab}
          onChange={(event, newValue) => {
            setActiveTab(newValue);
            if (searchQuery) {
              setSearchQuery("");
            }
          }}
          sx={{
            backgroundColor: "#141414",
            height: 56,
            "& .MuiBottomNavigationAction-root": {
              color: "#808080",
              minWidth: "auto",
              padding: "6px 0",
              "&.Mui-selected": {
                color: "#ffffff",
              },
            },
          }}
        >
          <BottomNavigationAction label="Home" value="home" icon={<HomeIcon />} />
          <BottomNavigationAction label="TV Shows" value="tv" icon={<TvIcon />} />
          <BottomNavigationAction label="Movies" value="movies" icon={<MovieIcon />} />
          <BottomNavigationAction label="My List" value="list" icon={<ListIcon />} />
        </BottomNavigation>
      </Paper>
    </Box>
  );
};
