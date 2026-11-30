"use client";

import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

export function useSocket(role, { enabled = true } = {}) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!role || !enabled) return undefined;
    const socket = io({
      path: "/socket.io",
      auth: { role },
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnectionDelay: 800,
      reconnectionDelayMax: 5000,
    });
    socketRef.current = socket;
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("connect_error", () => setConnected(false));
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [role, enabled]);

  return { socket: socketRef, connected };
}

export function useSocketEvent(socketRef, event, handler) {
  const saved = useRef(handler);
  useEffect(() => {
    saved.current = handler;
  }, [handler]);

  useEffect(() => {
    const socket = socketRef?.current;
    if (!socket || !event) return undefined;
    const listener = (payload) => saved.current?.(payload);
    socket.on(event, listener);
    return () => socket.off(event, listener);
  }, [socketRef, event]);
}
