import { useState, useRef, useCallback, useEffect } from 'react';
import { useSocket } from '../context/SocketContext';
import {
  createPeerConnection,
  getLocalStream,
  createOffer,
  createAnswer,
  setRemoteAnswer,
  addIceCandidate,
  stopStream,
} from '../hooks/useWebRTC';

export function useCallManager(currentUserId) {
  const { socket } = useSocket();
  const [callState, setCallState] = useState(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const callStateRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  useEffect(() => {
    callStateRef.current = callState;
  }, [callState]);

  const cleanup = useCallback(() => {
    stopStream(localStreamRef.current);
    localStreamRef.current = null;
    pcRef.current?.close();
    pcRef.current = null;
    setCallState(null);
  }, []);

  const setupPeerConnection = useCallback(
    (targetUserId, isVideo) => {
      const pc = createPeerConnection((candidate) => {
        socket?.emit('call:ice-candidate', { targetUserId, candidate });
      });

      pc.ontrack = (event) => {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = event.streams[0];
        }
      };

      pcRef.current = pc;
      return pc;
    },
    [socket]
  );

  const startCall = useCallback(
    async (calleeId, calleeName, isVideo = false) => {
      const stream = await getLocalStream(isVideo);
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      socket?.emit('call:initiate', { calleeId, isVideo });

      setCallState({
        status: 'calling',
        callId: null,
        remoteUserId: calleeId,
        remoteName: calleeName,
        isVideo,
        isIncoming: false,
      });
    },
    [socket]
  );

  const acceptCall = useCallback(
    async (incoming) => {
      const stream = await getLocalStream(incoming.isVideo);
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      const pc = setupPeerConnection(incoming.callerId, incoming.isVideo);
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));

      socket?.emit('call:accept', { callId: incoming.callId, callerId: incoming.callerId });

      setCallState({
        status: 'connected',
        callId: incoming.callId,
        remoteUserId: incoming.callerId,
        remoteName: incoming.callerName,
        isVideo: incoming.isVideo,
        isIncoming: true,
      });
    },
    [socket, setupPeerConnection]
  );

  const endCall = useCallback(() => {
    if (callState) {
      socket?.emit('call:end', {
        callId: callState.callId,
        targetUserId: callState.remoteUserId,
      });
    }
    cleanup();
  }, [socket, callState, cleanup]);

  useEffect(() => {
    if (!socket) return;

    const onInitiated = async ({ callId }) => {
      setCallState((prev) => (prev ? { ...prev, callId, status: 'calling' } : prev));

      const state = callStateRef.current;
      if (!state) return;

      const pc = setupPeerConnection(state.remoteUserId, state.isVideo);
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) =>
          pc.addTrack(t, localStreamRef.current)
        );
      }

      const offer = await createOffer(pc);
      socket.emit('call:offer', {
        callId,
        calleeId: state.remoteUserId,
        offer,
      });
    };

    const onIncoming = (data) => {
      setCallState({
        status: 'ringing',
        callId: data.callId,
        remoteUserId: data.callerId,
        remoteName: data.callerName,
        isVideo: data.isVideo,
        isIncoming: true,
      });
    };

    const onOffer = async ({ callId, callerId, offer }) => {
      const pc = setupPeerConnection(callerId, true);
      localStreamRef.current?.getTracks().forEach((t) => pc.addTrack(t, localStreamRef.current));

      const answer = await createAnswer(pc, offer);
      socket.emit('call:answer', { callId, callerId, answer });
      setCallState((prev) => (prev ? { ...prev, status: 'connected' } : prev));
    };

    const onAnswer = async ({ answer }) => {
      if (pcRef.current) {
        await setRemoteAnswer(pcRef.current, answer);
        setCallState((prev) => (prev ? { ...prev, status: 'connected' } : prev));
      }
    };

    const onIce = async ({ candidate }) => {
      if (pcRef.current && candidate) {
        await addIceCandidate(pcRef.current, candidate);
      }
    };

    const onEnded = () => cleanup();
    const onRejected = () => cleanup();

    socket.on('call:initiated', onInitiated);
    socket.on('call:incoming', onIncoming);
    socket.on('call:offer', onOffer);
    socket.on('call:answer', onAnswer);
    socket.on('call:ice-candidate', onIce);
    socket.on('call:ended', onEnded);
    socket.on('call:rejected', onRejected);

    return () => {
      socket.off('call:initiated', onInitiated);
      socket.off('call:incoming', onIncoming);
      socket.off('call:offer', onOffer);
      socket.off('call:answer', onAnswer);
      socket.off('call:ice-candidate', onIce);
      socket.off('call:ended', onEnded);
      socket.off('call:rejected', onRejected);
    };
  }, [socket, setupPeerConnection, cleanup]);

  return {
    callState,
    localVideoRef,
    remoteVideoRef,
    startCall,
    acceptCall,
    endCall,
    rejectCall: () => {
      if (callState) {
        socket?.emit('call:reject', {
          callId: callState.callId,
          callerId: callState.remoteUserId,
        });
      }
      cleanup();
    },
  };
}
