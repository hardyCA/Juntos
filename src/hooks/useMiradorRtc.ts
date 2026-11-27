import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

export interface EphemeralChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  ts: number;
}

const ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

interface PeerEntry {
  pc: RTCPeerConnection;
  dc: RTCDataChannel | null;
  pendingIce: RTCIceCandidateInit[];
  remoteAudio?: HTMLAudioElement;
  analyser?: AnalyserNode;
  audioCtx?: AudioContext;
}

export function useMiradorRtc({
  roomId,
  visitorId,
  displayName,
  remoteVisitorIds,
  hasConvex,
}: {
  roomId: Id<"miradorRooms"> | null;
  visitorId: string;
  displayName: string;
  remoteVisitorIds: string[];
  hasConvex: boolean;
}) {
  const [messages, setMessages] = useState<EphemeralChatMessage[]>([]);
  const [activeBubbles, setActiveBubbles] = useState<Record<string, string>>(
    {}
  );
  const [micEnabled, setMicEnabled] = useState(false);
  const [pttActive, setPttActive] = useState(false);
  const [ambientEnabled, setAmbientEnabled] = useState(false);
  const [speakingIds, setSpeakingIds] = useState<string[]>([]);
  const [micError, setMicError] = useState<string | null>(null);

  const peersRef = useRef<Map<string, PeerEntry>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);
  const localAudioCtxRef = useRef<AudioContext | null>(null);
  const localAnalyserRef = useRef<AnalyserNode | null>(null);
  const bubbleTimersRef = useRef<Map<string, number>>(new Map());
  const processedSignalIdsRef = useRef<Set<string>>(new Set());

  // Ambient wind nodes
  const ambientCtxRef = useRef<AudioContext | null>(null);
  const ambientGainRef = useRef<GainNode | null>(null);

  const isTalkingWanted = micEnabled || pttActive;

  const setBubble = useCallback((key: string, text: string) => {
    const existingTimer = bubbleTimersRef.current.get(key);
    if (existingTimer) window.clearTimeout(existingTimer);

    setActiveBubbles((prev) => ({ ...prev, [key]: text }));
    const t = window.setTimeout(() => {
      setActiveBubbles((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
      bubbleTimersRef.current.delete(key);
    }, 5200);
    bubbleTimersRef.current.set(key, t);
  }, []);

  const handleIncomingData = useCallback(
    (peerId: string, raw: string) => {
      try {
        const msg = JSON.parse(raw) as {
          type?: string;
          id?: string;
          senderName?: string;
          text?: string;
          ts?: number;
        };
        if (msg.type === "chat" && msg.text) {
          const item: EphemeralChatMessage = {
            id: msg.id || `${peerId}_${Date.now()}`,
            senderId: peerId,
            senderName: msg.senderName || "Viajero",
            text: msg.text,
            ts: msg.ts || Date.now(),
          };
          setMessages((prev) => [...prev.slice(-39), item]);
          setBubble(peerId, msg.text);
        }
      } catch {
        // Ignore malformed packet
      }
    },
    [setBubble]
  );

  const sendChatMessage = useCallback(
    (rawText: string) => {
      const text = rawText.trim().slice(0, 120);
      if (!text) return;
      const packet = {
        type: "chat",
        id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        senderName: displayName || "Viajero",
        text,
        ts: Date.now(),
      };
      const serialized = JSON.stringify(packet);
      for (const entry of peersRef.current.values()) {
        if (entry.dc && entry.dc.readyState === "open") {
          entry.dc.send(serialized);
        }
      }
      setMessages((prev) => [
        ...prev.slice(-39),
        {
          id: packet.id,
          senderId: "local",
          senderName: packet.senderName,
          text,
          ts: packet.ts,
        },
      ]);
      setBubble("local", text);
    },
    [displayName, setBubble]
  );

  // Local microphone capture + track enable/disable
  useEffect(() => {
    let active = true;
    const syncMic = async () => {
      if (!isTalkingWanted) {
        if (localStreamRef.current) {
          localStreamRef.current.getAudioTracks().forEach((t) => {
            t.enabled = false;
          });
        }
        return;
      }

      setMicError(null);
      try {
        if (!localStreamRef.current) {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
          if (!active) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          localStreamRef.current = stream;

          const ctx = new AudioContext();
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          localAudioCtxRef.current = ctx;
          localAnalyserRef.current = analyser;

          // Attach track to any existing peers
          const track = stream.getAudioTracks()[0];
          if (track) {
            for (const entry of peersRef.current.values()) {
              const senders = entry.pc.getSenders();
              const hasAudio = senders.some((s) => s.track?.kind === "audio");
              if (!hasAudio) {
                entry.pc.addTrack(track, stream);
              }
            }
          }
        }
        localStreamRef.current.getAudioTracks().forEach((t) => {
          t.enabled = true;
        });
      } catch {
        setMicError("Permite el acceso al micrófono para hablar");
        setMicEnabled(false);
        setPttActive(false);
      }
    };

    void syncMic();
    return () => {
      active = false;
    };
  }, [isTalkingWanted]);

  // Voice Activity Detection polling
  useEffect(() => {
    const buf = new Uint8Array(64);
    const timer = window.setInterval(() => {
      const nextSpeaking: string[] = [];

      if (isTalkingWanted && localAnalyserRef.current) {
        localAnalyserRef.current.getByteFrequencyData(buf);
        const avg = buf.reduce((a, b) => a + b, 0) / buf.length;
        if (avg > 14) nextSpeaking.push("local");
      }

      for (const [peerId, entry] of peersRef.current.entries()) {
        if (entry.analyser) {
          entry.analyser.getByteFrequencyData(buf);
          const avg = buf.reduce((a, b) => a + b, 0) / buf.length;
          if (avg > 12) nextSpeaking.push(peerId);
        }
      }

      setSpeakingIds((prev) => {
        if (
          prev.length === nextSpeaking.length &&
          prev.every((v, i) => v === nextSpeaking[i])
        ) {
          return prev;
        }
        return nextSpeaking;
      });
    }, 150);

    return () => window.clearInterval(timer);
  }, [isTalkingWanted]);

  // Procedural night breeze ambient audio with auto-ducking
  useEffect(() => {
    if (!ambientEnabled) {
      if (ambientCtxRef.current) {
        void ambientCtxRef.current.close().catch(() => {});
        ambientCtxRef.current = null;
        ambientGainRef.current = null;
      }
      return;
    }

    const ctx = new AudioContext();
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.2;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 340;

    const gain = ctx.createGain();
    gain.gain.value = 0.08;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    ambientCtxRef.current = ctx;
    ambientGainRef.current = gain;

    return () => {
      void ctx.close().catch(() => {});
      ambientCtxRef.current = null;
      ambientGainRef.current = null;
    };
  }, [ambientEnabled]);

  // Auto-duck ambient volume when someone speaks
  useEffect(() => {
    if (!ambientGainRef.current || !ambientCtxRef.current) return;
    const target = speakingIds.length > 0 ? 0.02 : 0.08;
    ambientGainRef.current.gain.setTargetAtTime(
      target,
      ambientCtxRef.current.currentTime,
      0.25
    );
  }, [speakingIds.length]);

  // Cleanup local media on unmount
  useEffect(() => {
    return () => {
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      void localAudioCtxRef.current?.close().catch(() => {});
      for (const t of bubbleTimersRef.current.values()) {
        window.clearTimeout(t);
      }
      for (const entry of peersRef.current.values()) {
        entry.dc?.close();
        entry.pc.close();
        if (entry.remoteAudio) {
          entry.remoteAudio.srcObject = null;
        }
        void entry.audioCtx?.close().catch(() => {});
      }
      peersRef.current.clear();
    };
  }, []);

  return {
    messages,
    activeBubbles,
    micEnabled,
    pttActive,
    ambientEnabled,
    speakingIds,
    micError,
    setMicEnabled,
    setPttActive,
    setAmbientEnabled,
    sendChatMessage,
    // Expose internals for Convex signaling bridge when connected
    _internals: {
      roomId,
      visitorId,
      remoteVisitorIds,
      hasConvex,
      peersRef,
      localStreamRef,
      processedSignalIdsRef,
      handleIncomingData,
    },
  };
}

export function MiradorRtcConvexBridge({
  roomId,
  visitorId,
  remoteVisitorIds,
  peersRef,
  localStreamRef,
  processedSignalIdsRef,
  handleIncomingData,
}: {
  roomId: Id<"miradorRooms">;
  visitorId: string;
  remoteVisitorIds: string[];
  peersRef: React.MutableRefObject<Map<string, PeerEntry>>;
  localStreamRef: React.MutableRefObject<MediaStream | null>;
  processedSignalIdsRef: React.MutableRefObject<Set<string>>;
  handleIncomingData: (peerId: string, raw: string) => void;
}) {
  const sendSignal = useMutation(api.mirador.sendSignal);
  const ackSignals = useMutation(api.mirador.ackSignals);
  const incomingSignals = useQuery(api.mirador.pollSignals, {
    roomId,
    toVisitorId: visitorId,
  });

  const attachDataChannel = useCallback(
    (peerId: string, dc: RTCDataChannel, entry: PeerEntry) => {
      entry.dc = dc;
      dc.onmessage = (ev) => {
        if (typeof ev.data === "string") {
          handleIncomingData(peerId, ev.data);
        }
      };
    },
    [handleIncomingData]
  );

  const ensurePeer = useCallback(
    (peerId: string): PeerEntry => {
      const existing = peersRef.current.get(peerId);
      if (existing) return existing;

      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      const entry: PeerEntry = { pc, dc: null, pendingIce: [] };
      peersRef.current.set(peerId, entry);

      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getAudioTracks()) {
          pc.addTrack(track, localStreamRef.current);
        }
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          void sendSignal({
            roomId,
            fromVisitorId: visitorId,
            toVisitorId: peerId,
            kind: "ice",
            payload: JSON.stringify(ev.candidate),
          });
        }
      };

      pc.ondatachannel = (ev) => {
        attachDataChannel(peerId, ev.channel, entry);
      };

      pc.ontrack = (ev) => {
        const stream = ev.streams[0];
        if (!stream) return;
        if (!entry.remoteAudio) {
          const audio = new Audio();
          audio.autoplay = true;
          audio.srcObject = stream;
          void audio.play().catch(() => {});
          entry.remoteAudio = audio;
        }
        try {
          const ctx = new AudioContext();
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          entry.audioCtx = ctx;
          entry.analyser = analyser;
        } catch {
          // Ignore audio context restriction
        }
      };

      pc.onnegotiationneeded = async () => {
        if (visitorId < peerId) {
          try {
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            void sendSignal({
              roomId,
              fromVisitorId: visitorId,
              toVisitorId: peerId,
              kind: "offer",
              payload: JSON.stringify(offer),
            });
          } catch {
            // Ignore negotiation race
          }
        }
      };

      return entry;
    },
    [attachDataChannel, localStreamRef, peersRef, roomId, sendSignal, visitorId]
  );

  // Connect to new peers & remove disconnected ones
  useEffect(() => {
    const activeSet = new Set(remoteVisitorIds);

    for (const peerId of remoteVisitorIds) {
      if (!peersRef.current.has(peerId)) {
        const entry = ensurePeer(peerId);
        if (visitorId < peerId) {
          const dc = entry.pc.createDataChannel("mirador-ephemeral");
          attachDataChannel(peerId, dc, entry);
          void entry.pc
            .createOffer()
            .then(async (offer) => {
              await entry.pc.setLocalDescription(offer);
              await sendSignal({
                roomId,
                fromVisitorId: visitorId,
                toVisitorId: peerId,
                kind: "offer",
                payload: JSON.stringify(offer),
              });
            })
            .catch(() => {});
        }
      }
    }

    for (const [peerId, entry] of peersRef.current.entries()) {
      if (!activeSet.has(peerId)) {
        entry.dc?.close();
        entry.pc.close();
        if (entry.remoteAudio) entry.remoteAudio.srcObject = null;
        void entry.audioCtx?.close().catch(() => {});
        peersRef.current.delete(peerId);
      }
    }
  }, [
    attachDataChannel,
    ensurePeer,
    peersRef,
    remoteVisitorIds,
    roomId,
    sendSignal,
    visitorId,
  ]);

  // Process incoming WebRTC signals from Convex
  useEffect(() => {
    if (!incomingSignals || incomingSignals.length === 0) return;

    const toAck: Id<"miradorSignals">[] = [];

    const processAll = async () => {
      for (const sig of incomingSignals) {
        if (processedSignalIdsRef.current.has(sig._id)) continue;
        processedSignalIdsRef.current.add(sig._id);
        toAck.push(sig._id);

        const entry = ensurePeer(sig.fromVisitorId);
        try {
          if (sig.kind === "offer") {
            const desc = JSON.parse(sig.payload) as RTCSessionDescriptionInit;
            await entry.pc.setRemoteDescription(desc);
            for (const ice of entry.pendingIce) {
              await entry.pc.addIceCandidate(ice);
            }
            entry.pendingIce = [];
            const answer = await entry.pc.createAnswer();
            await entry.pc.setLocalDescription(answer);
            await sendSignal({
              roomId,
              fromVisitorId: visitorId,
              toVisitorId: sig.fromVisitorId,
              kind: "answer",
              payload: JSON.stringify(answer),
            });
          } else if (sig.kind === "answer") {
            const desc = JSON.parse(sig.payload) as RTCSessionDescriptionInit;
            await entry.pc.setRemoteDescription(desc);
            for (const ice of entry.pendingIce) {
              await entry.pc.addIceCandidate(ice);
            }
            entry.pendingIce = [];
          } else if (sig.kind === "ice") {
            const candidate = JSON.parse(sig.payload) as RTCIceCandidateInit;
            if (entry.pc.remoteDescription) {
              await entry.pc.addIceCandidate(candidate);
            } else {
              entry.pendingIce.push(candidate);
            }
          }
        } catch {
          // Ignore transient ICE/SDP error
        }
      }

      if (toAck.length > 0) {
        void ackSignals({ signalIds: toAck }).catch(() => {});
      }
    };

    void processAll();
  }, [
    ackSignals,
    ensurePeer,
    incomingSignals,
    processedSignalIdsRef,
    roomId,
    sendSignal,
    visitorId,
  ]);

  return null;
}
