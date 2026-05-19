import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const SocketContext = createContext(null);

export function SocketProvider({ children, roomId, role, name, userId }) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [socketId, setSocketId] = useState("");

  useEffect(() => {
    if (!roomId) return;

    const socket = io("http://localhost:3000", { transports: ["websocket"] });
    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketId(socket.id);
      setConnected(true);
      socket.emit("join-room", { roomId, role, name, userId });
    });

    socket.on("room-joined", ({ participants: p }) => setParticipants(p));
    socket.on("user-joined", ({ participants: p }) => setParticipants(p));
    socket.on("user-left", ({ socketId: leftId }) =>
      setParticipants((prev) => prev.filter((p) => p.socketId !== leftId))
    );
    socket.on("disconnect", () => setConnected(false));

    return () => { socket.disconnect(); };
  }, [roomId, role, name]);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, connected, participants, socketId }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
