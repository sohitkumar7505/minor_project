/**
 * useWebRTC hook — manages peer connection, local/remote streams,
 * Socket.io signaling, and screen share state.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const SOCKET_URL = "http://localhost:3000";
const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export function useWebRTC({ roomId, role, name, onMessage, onRoomEvent }) {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [roomUsers, setRoomUsers] = useState([]);
  const [socketId, setSocketId] = useState("");
  const [connectionState, setConnectionState] = useState("idle");

  const socketRef = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const remoteSocketIdRef = useRef(null);

  // ── Initialize Socket ────────────────────────────────────────────────
  const initSocket = useCallback(() => {
    if (socketRef.current?.connected) {
      console.log("Socket already connected");
      return;
    }

    // Get the socketToken from the URL search params if not explicitly passed
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get("socketToken") || localStorage.getItem("socketToken") || "";

    console.log("Initializing WebSocket connection for role:", role, "name:", name);

    const socket = io(SOCKET_URL, {
      transports: ["websocket"],
      auth: { token, role, name },
      withCredentials: true,
    });
    
    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("[Socket] Connected with ID:", socket.id);
      setSocketId(socket.id);
      socket.emit("join-room", { roomId });
    });

    socket.on("connect_error", (err) => {
      console.error("Socket authentication failed:", err.message);
      setConnectionState("disconnected");
    });

    socket.on("room-joined", ({ roomUsers: users, socketId: myId }) => {
      setSocketId(myId);
      setRoomUsers(users);
      console.log("Joined room, users:", users);
      
      const other = users.find((u) => u.socketId !== myId);
      if (other) {
        remoteSocketIdRef.current = other.socketId;
        console.log("Other user detected, creating offer");
        // Small delay to ensure both sides are ready
        setTimeout(() => createAndSendOffer(other.socketId), 100);
      }
    });

    socket.on("user-joined", ({ socketId: remId, name: remName, roomUsers: users }) => {
      console.log("User joined:", remName, remId);
      setRoomUsers(users);
      remoteSocketIdRef.current = remId;
      
      // If we don't have an active peer, we'll wait for their offer
      // This handles the case where second user joins
    });

    socket.on("user-left", ({ socketId: leftId }) => {
      setRoomUsers((u) => u.filter((r) => r.socketId !== leftId));
      setRemoteStream(null);
      setIsConnected(false);
      setConnectionState("idle");
    });

    socket.on("webrtc-offer", async ({ offer, from }) => {
      remoteSocketIdRef.current = from;
      await handleOffer(offer, from);
    });

    socket.on("webrtc-answer", async ({ answer }) => {
      try {
        if (!peerRef.current) {
          console.warn("Received answer but no peer connection");
          return;
        }
        
        if (peerRef.current.signalingState === "have-local-offer") {
          await peerRef.current.setRemoteDescription(new RTCSessionDescription(answer));
          console.log("Remote description set from answer");
        } else {
          console.warn("Cannot set remote description, signaling state:", peerRef.current.signalingState);
        }
      } catch (err) {
        console.error("Error handling answer:", err);
      }
    });

    socket.on("ice-candidate", async ({ candidate }) => {
      try {
        if (!peerRef.current) {
          console.warn("Received ICE candidate but no peer connection yet");
          return;
        }
        
        if (candidate) {
          await peerRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        }
      } catch (err) {
        console.error("Error adding ICE candidate:", err);
      }
    });

    socket.on("chat-message", (data) => onMessage?.(data));

    // Candidate-only: receive question text from interviewer (no AI metadata)
    socket.on("question-announced", (data) => onRoomEvent?.("question-announced", data));

    socket.on("disconnect", () => {
      setIsConnected(false);
      setConnectionState("disconnected");
    });
  }, [roomId, role, name]);

  // ── Create peer connection ───────────────────────────────────────────
  const createPeer = useCallback((stream) => {
    // Close existing peer if it exists
    if (peerRef.current) {
      peerRef.current.close();
    }

    const peer = new RTCPeerConnection(ICE_SERVERS);
    peerRef.current = peer;

    // Add local tracks
    if (stream && stream.getTracks) {
      stream.getTracks().forEach((track) => {
        peer.addTrack(track, stream);
      });
    }

    // ICE candidates
    peer.onicecandidate = ({ candidate }) => {
      if (candidate && remoteSocketIdRef.current && socketRef.current?.connected) {
        socketRef.current.emit("ice-candidate", {
          target: remoteSocketIdRef.current,
          candidate: candidate.toJSON(),
          roomId,
        });
      }
    };

    // Remote stream handling - Create persistent remote stream
    const remoteMediaStream = new MediaStream();
    
    peer.ontrack = (event) => {
      const { track, streams } = event;
      
      // Add track to remote stream
      if (!remoteMediaStream.getTracks().find(t => t.id === track.id)) {
        remoteMediaStream.addTrack(track);
      }
      
      // Force state update with new MediaStream to trigger React re-render
      setRemoteStream(new MediaStream(remoteMediaStream.getTracks()));
      
      // Handle track end
      track.onended = () => {
        remoteMediaStream.removeTrack(track);
        setRemoteStream(new MediaStream(remoteMediaStream.getTracks()));
      };
    };

    peer.onconnectionstatechange = () => {
      const state = peer.connectionState;
      setConnectionState(state);
      setIsConnected(state === "connected" || state === "completed");
    };

    peer.oniceconnectionstatechange = () => {
      console.log("ICE Connection State:", peer.iceConnectionState);
    };

    return peer;
  }, [roomId]);

  // ── Create and send offer ────────────────────────────────────────────
  const createAndSendOffer = useCallback(async (targetId) => {
    if (!localStreamRef.current || !targetId) {
      console.warn("Cannot create offer: missing stream or target");
      return;
    }

    try {
      // Create new peer for this connection
      const peer = createPeer(localStreamRef.current);
      
      // Create offer
      const offer = await peer.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      
      // Set local description
      await peer.setLocalDescription(offer);
      
      // Send offer through socket
      if (socketRef.current?.connected) {
        socketRef.current.emit("webrtc-offer", { 
          target: targetId, 
          offer: offer.toJSON(), 
          roomId,
        });
      }
      
      console.log("Offer sent to", targetId);
    } catch (err) {
      console.error("Error creating offer:", err);
    }
  }, [createPeer, roomId]);

  // ── Handle incoming offer ────────────────────────────────────────────
  const handleOffer = useCallback(async (offer, from) => {
    if (!localStreamRef.current) {
      console.warn("Cannot handle offer: no local stream");
      return;
    }

    try {
      // If peer exists but is in wrong state, close it
      if (peerRef.current && peerRef.current.signalingState !== "stable") {
        console.log("Closing existing peer connection for new offer");
        peerRef.current.close();
        peerRef.current = null;
      }

      // Create peer if needed
      if (!peerRef.current) {
        createPeer(localStreamRef.current);
      }

      const peer = peerRef.current;
      
      // Set remote description (the offer)
      await peer.setRemoteDescription(new RTCSessionDescription(offer));
      
      // Create answer
      const answer = await peer.createAnswer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      
      // Set local description (the answer)
      await peer.setLocalDescription(answer);
      
      // Send answer back
      if (socketRef.current?.connected) {
        socketRef.current.emit("webrtc-answer", { 
          target: from, 
          answer: answer.toJSON(), 
          roomId,
        });
      }
      
      console.log("Answer sent to", from);
    } catch (err) {
      console.error("Error handling offer:", err);
      // If error, try to close and recreate
      if (peerRef.current) {
        peerRef.current.close();
        peerRef.current = null;
      }
    }
  }, [createPeer, roomId]);

  // ── Start local media ────────────────────────────────────────────────
  const startMedia = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      setLocalStream(stream);
      setConnectionState("ready");
    } catch (err) {
      console.error("Media access denied:", err);
      setConnectionState("media-denied");
    }
  }, []);

  // ── Toggle mute ──────────────────────────────────────────────────────
  const toggleMute = useCallback(() => {
    if (!localStreamRef.current) return;
    const audio = localStreamRef.current.getAudioTracks()[0];
    if (audio) {
      audio.enabled = !audio.enabled;
      setIsMuted(!audio.enabled);
    }
  }, []);

  // ── Toggle video ─────────────────────────────────────────────────────
  const toggleVideo = useCallback(() => {
    if (!localStreamRef.current) return;
    const video = localStreamRef.current.getVideoTracks()[0];
    if (video) {
      video.enabled = !video.enabled;
      setIsVideoOff(!video.enabled);
    }
  }, []);

  // ── Toggle screen share ──────────────────────────────────────────────
  const toggleScreenShare = useCallback(async () => {
    if (!peerRef.current) return;

    if (isScreenSharing) {
      // Stop screen share, restore camera
      try {
        screenStreamRef.current?.getTracks().forEach((t) => t.stop());
        screenStreamRef.current = null;
        
        const cameraTrack = localStreamRef.current?.getVideoTracks()[0];
        if (cameraTrack) {
          const sender = peerRef.current.getSenders().find((s) => s.track?.kind === "video");
          if (sender) {
            await sender.replaceTrack(cameraTrack);
            console.log("Restored camera after screen share");
          }
        }
        setIsScreenSharing(false);
      } catch (err) {
        console.error("Error stopping screen share:", err);
      }
    } else {
      try {
        // Start screen share
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ 
          video: { cursor: "always" } 
        });
        screenStreamRef.current = screenStream;
        const screenTrack = screenStream.getVideoTracks()[0];
        
        const sender = peerRef.current.getSenders().find((s) => s.track?.kind === "video");
        if (sender) {
          await sender.replaceTrack(screenTrack);
          console.log("Screen share started");
        }
        
        // Handle screen share stop
        screenTrack.onended = () => {
          toggleScreenShare();
        };
        
        setIsScreenSharing(true);
        socketRef.current?.emit("screen-share-toggle", { roomId, sharing: true });
      } catch (err) {
        console.error("Error starting screen share:", err);
        // User likely cancelled the screen share dialog
      }
    }
  }, [isScreenSharing, roomId]);

  // ── Send chat message ────────────────────────────────────────────────
  const sendMessage = useCallback((message) => {
    const messageId = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    const payload = { roomId, message, sender: name, timestamp: Date.now(), messageId };
    socketRef.current?.emit("chat-message", payload);
    return payload;
  }, [roomId, name]);

  // ── Send AI instruction ──────────────────────────────────────────────
  const sendAIInstruction = useCallback((instruction) => {
    socketRef.current?.emit("ai-instruction", { roomId, instruction });
  }, [roomId]);

  // ── Cleanup ──────────────────────────────────────────────────────────
  const cleanup = useCallback(() => {
    try {
      // Stop all local tracks
      localStreamRef.current?.getTracks().forEach((t) => {
        t.stop();
      });
      localStreamRef.current = null;
      
      // Stop screen share tracks
      screenStreamRef.current?.getTracks().forEach((t) => {
        t.stop();
      });
      screenStreamRef.current = null;
      
      // Close peer connection
      if (peerRef.current) {
        peerRef.current.close();
        peerRef.current = null;
      }
      
      // Disconnect socket
      if (socketRef.current?.connected) {
        socketRef.current.disconnect();
      }
      
      setLocalStream(null);
      setRemoteStream(null);
      setIsConnected(false);
      setConnectionState("disconnected");
      
      console.log("WebRTC cleanup completed");
    } catch (err) {
      console.error("Error during cleanup:", err);
    }
  }, []);

  // Init on mount
  useEffect(() => {
    startMedia().then(initSocket);
    return cleanup;
  }, []);

  return {
    localStream, remoteStream, isConnected, isMuted, isVideoOff,
    isScreenSharing, roomUsers, socketId, connectionState,
    toggleMute, toggleVideo, toggleScreenShare, sendMessage, sendAIInstruction,
    socket: socketRef.current,
  };
}
