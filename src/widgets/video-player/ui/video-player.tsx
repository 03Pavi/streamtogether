"use client";

import React, { useEffect, useRef, useState } from "react";
import { Box, IconButton, Typography, Button, TextField, Tooltip, Badge, Select, MenuItem, FormControl, InputLabel, CircularProgress } from "@mui/material";
import { ArrowBack as ArrowBackIcon, People as PeopleIcon, ContentCopy as CopyIcon, Check as CheckIcon, ExitToApp as LeaveIcon } from "@mui/icons-material";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/app/(store)/store";
import { setActiveVideo, saveProgress } from "@/entities/movie/model/movie-slice";
import { playerConfig } from "@/shared/config/player.config";
import { useWatchParty } from "@/app/providers/watch-party-provider";

export const VideoPlayer: React.FC = () => {
  const dispatch = useDispatch();
  const activeVideo = useSelector((state: RootState) => state.movie.activeVideo);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  
  // Watch Party Context
  const {
    roomActive,
    roomId,
    isHost,
    numViewers,
    startRoom,
    leaveRoom,
    broadcastAction,
    syncTriggeredByHost,
  } = useWatchParty();

  const [copied, setCopied] = useState(false);
  const [showPartyPanel, setShowPartyPanel] = useState(false);
  const [playerSource, setPlayerSource] = useState<"apiplayer" | "2embed">("apiplayer");
  const [playerLoading, setPlayerLoading] = useState(true);

  // Reset loading screen whenever player source or movie changes
  useEffect(() => {
    setPlayerLoading(true);
  }, [playerSource, activeVideo]);

  const lastSentTimeRef = useRef<number>(0);

  // Sync player messages & broadcast if host
  useEffect(() => {
    if (!activeVideo) return;

    const handlePlayerMessages = (event: MessageEvent) => {
      if (event.data?.type === "mplayer") {
        const { event: playerEvent, currentTime, duration, percent, position } = event.data;
        const currentPos = position ?? currentTime;
        const totalDur = duration;

        if (currentPos !== undefined && totalDur > 0) {
          dispatch(
            saveProgress({
              imdbID: activeVideo.imdbID,
              position: currentPos,
              duration: totalDur,
              season: activeVideo.season,
              episode: activeVideo.episode,
            })
          );
        }

        // Playback synchronization broadcasting
        if (roomActive && !syncTriggeredByHost) {
          if (playerEvent === "play") {
            broadcastAction("play");
          } else if (playerEvent === "pause") {
            broadcastAction("pause");
          } else if (playerEvent === "timeupdate") {
            if (currentPos !== undefined && Math.abs(currentPos - lastSentTimeRef.current) > 3) {
              broadcastAction("seek", currentPos);
              lastSentTimeRef.current = currentPos;
            }
          }
        }
      }
    };

    window.addEventListener("message", handlePlayerMessages);
    return () => window.removeEventListener("message", handlePlayerMessages);
  }, [activeVideo, isHost, roomActive, syncTriggeredByHost, broadcastAction, dispatch]);

  if (!activeVideo) return null;

  const { imdbID, title, type, season, episode } = activeVideo;


  const embedUrl = playerSource === "apiplayer"
    ? (type === "series"
        ? playerConfig.getShowEmbedUrl(imdbID, season, episode)
        : playerConfig.getMovieEmbedUrl(imdbID))
    : (type === "series"
        ? `https://www.2embed.stream/embed/tv/${imdbID}/${season}/${episode}`
        : `https://www.2embed.stream/embed/movie/${imdbID}`);


  const handleBack = () => {
    // If room is active, prompt to leave party
    if (roomActive) {
      leaveRoom();
    }
    dispatch(setActiveVideo(null));
  };

  const handleStartParty = async () => {
    try {
      const id = await startRoom();
      const inviteLink = `${window.location.origin}/?room=${id}`;
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error("Failed to start PlayTogether:", err);
    }
  };

  const handleCopyLink = () => {
    const inviteLink = `${window.location.origin}/?room=${roomId}`;
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Box
      sx={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 2000,
        backgroundColor: "#000000",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
      className="animate-fade-in"
    >
      {/* Floating Header */}
      <Box
        sx={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 70,
          background: "linear-gradient(to bottom, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: 3,
          zIndex: 10,
          transition: "opacity 0.3s ease",
          opacity: 0,
          "&:hover": {
            opacity: 1,
          },
          // Keep visible on touch screens
          "@media (hover: none)": {
            opacity: 1,
          },
        }}
      >
        {/* Left Side: Back & Title */}
        <Box sx={{ display: "flex", alignItems: "center" }}>
          <IconButton
            onClick={handleBack}
            sx={{
              color: "#ffffff",
              mr: 2,
              backgroundColor: "rgba(0,0,0,0.4)",
              "&:hover": {
                backgroundColor: "rgba(0,0,0,0.8)",
              },
            }}
          >
            <ArrowBackIcon sx={{ fontSize: "1.8rem" }} />
          </IconButton>
          <Typography
            variant="h6"
            sx={{
              color: "#ffffff",
              fontWeight: "bold",
              fontSize: "1.1rem",
              textShadow: "1px 1px 3px rgba(0,0,0,0.8)",
            }}
          >
            {title}
          </Typography>
        </Box>

        {/* Right Side: Group Watch Party Button */}

        <Box sx={{ display: "flex", alignItems: "center", position: "relative" }}>
          <FormControl variant="filled" size="small" sx={{ minWidth: 120, mr: 2, '& .MuiSelect-select': { py: 1, backgroundColor: 'rgba(0,0,0,0.6)', color: 'white', borderRadius: 1 }, '& .MuiOutlinedInput-notchedOutline': { border: 'none' }, '& .MuiSvgIcon-root': { color: 'white' } }}>
            <Select
              value={playerSource}
              onChange={(e) => setPlayerSource(e.target.value as "apiplayer" | "2embed")}
              displayEmpty
              inputProps={{ 'aria-label': 'Without label' }}
              disableUnderline
              MenuProps={{
                sx: {
                  zIndex: 2500,
                }
              }}
            >
              <MenuItem value="apiplayer">API Player.ru</MenuItem>
              <MenuItem value="2embed">2Embed</MenuItem>
            </Select>
          </FormControl>
          <IconButton

            onClick={() => setShowPartyPanel(!showPartyPanel)}
            sx={{
              color: roomActive ? "#46d369" : "#ffffff",
              backgroundColor: "rgba(0,0,0,0.4)",
              border: roomActive ? "1px solid #46d369" : "1px solid transparent",
              "&:hover": {
                backgroundColor: "rgba(0,0,0,0.8)",
              },
              p: 1.2,
            }}
          >
            <Badge badgeContent={roomActive && isHost ? numViewers : 0} color="success">
              <PeopleIcon sx={{ fontSize: "1.6rem" }} />
            </Badge>
          </IconButton>

          {/* Watch Party Glassmorphic Dropdown Panel */}
          {showPartyPanel && (
            <Box
              sx={{
                position: "absolute",
                top: 60,
                right: 0,
                width: 320,
                backgroundColor: "rgba(24, 24, 24, 0.95)",
                backdropFilter: "blur(12px)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: "8px",
                p: 2.5,
                color: "#ffffff",
                boxShadow: "0 8px 32px rgba(0,0,0,0.8)",
                display: "flex",
                flexDirection: "column",
                gap: 2,
              }}
            >
              <Typography variant="subtitle1" sx={{ fontWeight: "bold", borderBottom: "1px solid rgba(255,255,255,0.1)", pb: 1 }}>
                PlayTogether
              </Typography>

              {!roomActive ? (
                <>
                  <Typography variant="body2" sx={{ color: "#aaa" }}>
                    Watch this stream synchronized with your friends. Clicking start will create a room and copy the invite link.
                  </Typography>
                  <Button
                    onClick={handleStartParty}
                    variant="contained"
                    fullWidth
                    color="primary"
                    startIcon={<PeopleIcon />}
                    sx={{ fontWeight: "bold", textTransform: "none" }}
                  >
                    Start PlayTogether
                  </Button>
                </>
              ) : (
                <>
                  <Box>
                    <Typography variant="caption" sx={{ color: "#aaa", display: "block" }}>
                      ROLE
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: "bold", color: isHost ? "#10b981" : "#46d369" }}>
                      {isHost ? "Host (You control playback)" : "Viewer (Playback is synced)"}
                    </Typography>
                  </Box>

                  {isHost && (
                    <Box>
                      <Typography variant="caption" sx={{ color: "#aaa", display: "block" }}>
                        CONNECTED VIEWERS
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: "bold" }}>
                        {numViewers} user(s) watching
                      </Typography>
                    </Box>
                  )}

                  <Box>
                    <Typography variant="caption" sx={{ color: "#aaa", display: "block", mb: 0.5 }}>
                      INVITATION LINK
                    </Typography>
                    <Box sx={{ display: "flex", gap: 1 }}>
                      <TextField
                        size="small"
                        InputProps={{ readOnly: true }}
                        value={`${window.location.origin}/?room=${roomId}`}
                        sx={{
                          flex: 1,
                          "& .MuiInputBase-input": {
                            color: "#fff",
                            fontSize: "0.75rem",
                            p: 1,
                          },
                          backgroundColor: "rgba(0,0,0,0.3)",
                          borderRadius: "4px",
                        }}
                      />
                      <Tooltip title={copied ? "Copied!" : "Copy PlayTogether Link"}>
                        <IconButton
                          onClick={handleCopyLink}
                          sx={{
                            backgroundColor: "rgba(255,255,255,0.1)",
                            color: "#fff",
                            borderRadius: "4px",
                          }}
                        >
                          {copied ? <CheckIcon fontSize="small" /> : <CopyIcon fontSize="small" />}
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Box>

                  <Button
                    onClick={leaveRoom}
                    variant="outlined"
                    color="error"
                    fullWidth
                    startIcon={<LeaveIcon />}
                    sx={{ textTransform: "none", mt: 1 }}
                  >
                    {isHost ? "End PlayTogether" : "Leave PlayTogether"}
                  </Button>
                </>
              )}
            </Box>
          )}
        </Box>
      </Box>

      {/* Embedded Player Iframe */}
      <Box sx={{ flex: 1, position: "relative", width: "100%", height: "100%" }}>
        {playerLoading && (
          <Box
            sx={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "#000000",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 5,
              gap: 2,
            }}
          >
            <CircularProgress size={60} sx={{ color: "#e50914" }} />
            <Typography variant="body1" sx={{ color: "#ffffff", fontWeight: "500", opacity: 0.8 }}>
              Preparing your stream...
            </Typography>
          </Box>
        )}
        <iframe
          key={`${playerSource}_${imdbID}_${season || ""}_${episode || ""}`}
          ref={iframeRef}
          src={embedUrl}
          onLoad={() => setPlayerLoading(false)}
          width="100%"
          height="100%"
          frameBorder="0"
          allowFullScreen
          allow="autoplay; encrypted-media; screen-wake-lock"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            zIndex: 1,
          }}
        />
      </Box>
    </Box>
  );
};
