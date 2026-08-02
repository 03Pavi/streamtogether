"use client";

import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setActiveVideo } from "@/entities/movie/model/movie-slice";
import { RootState } from "@/app/(store)/store";

interface WatchPartyContextType {
  roomActive: boolean;
  roomId: string | null;
  isHost: boolean;
  numViewers: number;
  startRoom: () => Promise<string>;
  joinRoom: (id: string) => Promise<void>;
  leaveRoom: () => void;
  broadcastAction: (action: "play" | "pause" | "seek", time?: number) => void;
  syncTriggeredByHost: boolean;
  setSyncTriggeredByHost: (val: boolean) => void;
}

const WatchPartyContext = createContext<WatchPartyContextType | undefined>(undefined);

export const WatchPartyProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const dispatch = useDispatch();
  const activeVideo = useSelector((state: RootState) => state.movie.activeVideo);
  const activeVideoRef = useRef(activeVideo);

  const [roomActive, setRoomActive] = useState(false);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [isHost, setIsHost] = useState(false);
  const [numViewers, setNumViewers] = useState(0);
  const [syncTriggeredByHost, setSyncTriggeredByHost] = useState(false);

  const peerRef = useRef<any>(null);
  const connectionsRef = useRef<any[]>([]);

  // Update active video ref so connection listeners always have the latest value
  useEffect(() => {
    activeVideoRef.current = activeVideo;
  }, [activeVideo]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      leaveRoom();
    };
  }, []);

  // Sync movie selection changes across all users bidirectionally
  useEffect(() => {
    if (!roomActive || !activeVideo) return;

    if (isHost) {
      // Host tells all viewers to change movie
      connectionsRef.current.forEach((conn) => {
        if (conn.open) {
          conn.send({
            type: "init",
            video: activeVideo,
          });
        }
      });
    } else {
      // Viewer tells Host to change movie for everyone (if not triggered by host itself)
      if (!syncTriggeredByHost) {
        const hostConn = connectionsRef.current[0];
        if (hostConn && hostConn.open) {
          hostConn.send({
            type: "viewer-change-movie",
            video: activeVideo,
          });
        }
      }
    }
  }, [activeVideo, roomActive, isHost, syncTriggeredByHost]);

  const leaveRoom = () => {
    // Close connections
    connectionsRef.current.forEach((conn) => conn.close());
    connectionsRef.current = [];
    
    if (peerRef.current) {
      peerRef.current.destroy();
      peerRef.current = null;
    }

    setRoomActive(false);
    setRoomId(null);
    setIsHost(false);
    setNumViewers(0);
    setSyncTriggeredByHost(false);
  };

  const startRoom = async (): Promise<string> => {
    leaveRoom();

    const { Peer } = await import("peerjs");
    // Connect to PeerJS cloud server
    const peer = new Peer();
    peerRef.current = peer;

    return new Promise((resolve, reject) => {
      peer.on("open", (id: string) => {
        setRoomId(id);
        setIsHost(true);
        setRoomActive(true);
        resolve(id);
      });

      peer.on("error", (err: any) => {
        console.error("PeerJS Host Error:", err);
        reject(err);
      });

      peer.on("connection", (conn: any) => {
        // Register connection
        connectionsRef.current.push(conn);
        setNumViewers(connectionsRef.current.length);

        conn.on("open", () => {
          // Send initial active movie details to new viewer
          const curVideo = activeVideoRef.current;
          if (curVideo) {
            conn.send({
              type: "init",
              video: curVideo,
            });
          }
        });

        // Listen for messages from this viewer connection
        conn.on("data", (data: any) => {
          handleIncomingDataFromViewer(data, conn);
        });

        conn.on("close", () => {
          connectionsRef.current = connectionsRef.current.filter((c) => c.peer !== conn.peer);
          setNumViewers(connectionsRef.current.length);
        });

        conn.on("error", () => {
          connectionsRef.current = connectionsRef.current.filter((c) => c.peer !== conn.peer);
          setNumViewers(connectionsRef.current.length);
        });
      });
    });
  };

  const joinRoom = async (targetId: string): Promise<void> => {
    leaveRoom();

    const { Peer } = await import("peerjs");
    const peer = new Peer();
    peerRef.current = peer;

    return new Promise((resolve, reject) => {
      peer.on("open", () => {
        const conn = peer.connect(targetId);
        connectionsRef.current.push(conn);
        setRoomId(targetId);
        setIsHost(false);
        setRoomActive(true);

        conn.on("data", (data: any) => {
          handleIncomingData(data);
        });

        conn.on("close", () => {
          alert("Host disconnected. PlayTogether Room ended.");
          leaveRoom();
        });

        conn.on("error", (err: any) => {
          console.error("Connection error:", err);
          leaveRoom();
        });

        resolve();
      });

      peer.on("error", (err: any) => {
        console.error("PeerJS Joiner Error:", err);
        reject(err);
      });
    });
  };

  // Host handles data sent from a viewer (and forwards to other viewers)
  const handleIncomingDataFromViewer = (data: any, senderConn: any) => {
    if (!data) return;

    if (data.type === "viewer-action") {
      // 1. Host syncs local player iframe
      const iframe = document.querySelector("iframe");
      if (iframe?.contentWindow) {
        setSyncTriggeredByHost(true);
        if (data.action === "play") {
          iframe.contentWindow.postMessage({ type: "mplayer", action: "play" }, "*");
        } else if (data.action === "pause") {
          iframe.contentWindow.postMessage({ type: "mplayer", action: "pause" }, "*");
        } else if (data.action === "seek") {
          iframe.contentWindow.postMessage({ type: "mplayer", action: "seek", value: data.time }, "*");
        }
        setTimeout(() => setSyncTriggeredByHost(false), 1000);
      }

      // 2. Host forwards the control message to all OTHER viewers
      connectionsRef.current.forEach((conn) => {
        if (conn.peer !== senderConn.peer && conn.open) {
          conn.send({
            type: "sync",
            action: data.action,
            time: data.time,
          });
        }
      });
    } else if (data.type === "viewer-change-movie") {
      // 1. Host updates local active video
      setSyncTriggeredByHost(true);
      dispatch(setActiveVideo(data.video));
      setTimeout(() => setSyncTriggeredByHost(false), 1000);

      // 2. Host forwards the new movie details to all OTHER viewers
      connectionsRef.current.forEach((conn) => {
        if (conn.peer !== senderConn.peer && conn.open) {
          conn.send({
            type: "init",
            video: data.video,
          });
        }
      });
    }
  };

  // Viewer handles data sent from the Host
  const handleIncomingData = (data: any) => {
    if (!data) return;

    if (data.type === "init") {
      // Load Host's current movie choice
      setSyncTriggeredByHost(true);
      dispatch(setActiveVideo(data.video));
      setTimeout(() => setSyncTriggeredByHost(false), 1000);
    } else if (data.type === "sync") {
      // Sync Host play/pause/seek controls to local player iframe
      const iframe = document.querySelector("iframe");
      if (iframe?.contentWindow) {
        setSyncTriggeredByHost(true);
        if (data.action === "play") {
          iframe.contentWindow.postMessage({ type: "mplayer", action: "play" }, "*");
        } else if (data.action === "pause") {
          iframe.contentWindow.postMessage({ type: "mplayer", action: "pause" }, "*");
        } else if (data.action === "seek") {
          iframe.contentWindow.postMessage({ type: "mplayer", action: "seek", value: data.time }, "*");
        }
        setTimeout(() => setSyncTriggeredByHost(false), 1000);
      }
    }
  };

  const broadcastAction = (action: "play" | "pause" | "seek", time?: number) => {
    if (!roomActive || connectionsRef.current.length === 0) return;

    if (isHost) {
      // Host broadcasts to all viewers
      connectionsRef.current.forEach((conn) => {
        if (conn.open) {
          conn.send({
            type: "sync",
            action,
            time,
          });
        }
      });
    } else {
      // Viewer sends action up to Host
      const hostConn = connectionsRef.current[0];
      if (hostConn && hostConn.open) {
        hostConn.send({
          type: "viewer-action",
          action,
          time,
        });
      }
    }
  };

  return (
    <WatchPartyContext.Provider
      value={{
        roomActive,
        roomId,
        isHost,
        numViewers,
        startRoom,
        joinRoom,
        leaveRoom,
        broadcastAction,
        syncTriggeredByHost,
        setSyncTriggeredByHost,
      }}
    >
      {children}
    </WatchPartyContext.Provider>
  );
};

export const useWatchParty = () => {
  const context = useContext(WatchPartyContext);
  if (!context) {
    throw new Error("useWatchParty must be used within a WatchPartyProvider");
  }
  return context;
};
