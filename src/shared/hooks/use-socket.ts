
import { useMemo } from "react";
import { io } from "socket.io-client";

export const useSocket = (url: string) => {
  return {
    socket: useMemo(() => io(url), [url]),
  };
};
