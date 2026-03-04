// DWELZER — useSocket Hook
"use client";
import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";

let globalSocket: Socket | null = null;

export function useSocket(userId: string | undefined) {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!userId) return;

    if (!globalSocket || !globalSocket.connected) {
      globalSocket = io(process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:3001", {
        auth: { userId },
        transports: ["websocket"],
      });
    }

    socketRef.current = globalSocket;

    return () => {
      // Don't disconnect on unmount — reuse across route changes
    };
  }, [userId]);

  return socketRef.current;
}
