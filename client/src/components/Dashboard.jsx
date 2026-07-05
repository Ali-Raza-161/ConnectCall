import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useCallManager } from '../hooks/useCallManager';
import { api } from '../services/api';
import ChatPanel from './ChatPanel';
import CallOverlay from './CallOverlay';
import CallHistory from './CallHistory';
import PstnDialer from './PstnDialer';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { onlineUsers } = useSocket();
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState('chat');

  const {
    callState,
    localVideoRef,
    remoteVideoRef,
    startCall,
    acceptCall,
    endCall,
    rejectCall,
  } = useCallManager(user?.id);

  useEffect(() => {
    api.getUsers().then(setUsers).catch(console.error);
  }, []);

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>ConnectCall</h1>
          <p style={{ fontSize: '0.85rem', color: '#8b9cb3', marginTop: 4 }}>
            {user?.display_name || user?.username}
          </p>
        </div>
        <div className="user-list">
          {users.map((u) => (
            <button
              key={u.id}
              className={`user-item ${selected?.id === u.id ? 'active' : ''}`}
              onClick={() => { setSelected(u); setTab('chat'); }}
            >
              <div className="avatar">{u.display_name?.[0] || u.username[0]}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 500 }}>{u.display_name || u.username}</div>
                <div style={{ fontSize: '0.8rem', color: '#8b9cb3', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className={`status-dot ${onlineUsers.has(u.id) ? 'online' : ''}`} />
                  {onlineUsers.has(u.id) ? 'Online' : 'Offline'}
                </div>
              </div>
            </button>
          ))}
        </div>
        <div style={{ padding: '1rem', borderTop: '1px solid var(--border)' }}>
          <button className="btn-ghost" style={{ width: '100%' }} onClick={logout}>
            Sign Out
          </button>
        </div>
      </aside>

      <main className="main-panel">
        <div className="tabs">
          <button className={`tab ${tab === 'chat' ? 'active' : ''}`} onClick={() => setTab('chat')}>
            Chat
          </button>
          <button className={`tab ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
            Call History
          </button>
          <button className={`tab ${tab === 'pstn' ? 'active' : ''}`} onClick={() => setTab('pstn')}>
            PSTN / Twilio
          </button>
        </div>

        {tab === 'chat' && (
          <>
            {selected && (
              <div className="chat-header">
                <div>
                  <strong>{selected.display_name || selected.username}</strong>
                </div>
                <div className="chat-actions">
                  <button
                    className="btn-ghost"
                    onClick={() => startCall(selected.id, selected.display_name || selected.username, false)}
                    title="Voice call"
                  >
                    📞 Voice
                  </button>
                  <button
                    className="btn-ghost"
                    onClick={() => startCall(selected.id, selected.display_name || selected.username, true)}
                    title="Video call"
                  >
                    📹 Video
                  </button>
                </div>
              </div>
            )}
            <ChatPanel peer={selected} currentUserId={user?.id} />
          </>
        )}

        {tab === 'history' && <CallHistory />}
        {tab === 'pstn' && <PstnDialer />}
      </main>

      <CallOverlay
        callState={callState}
        localVideoRef={localVideoRef}
        remoteVideoRef={remoteVideoRef}
        onAccept={() => callState && acceptCall(callState)}
        onReject={rejectCall}
        onEnd={endCall}
      />
    </div>
  );
}
