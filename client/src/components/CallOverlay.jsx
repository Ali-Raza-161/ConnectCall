export default function CallOverlay({
  callState,
  localVideoRef,
  remoteVideoRef,
  onAccept,
  onReject,
  onEnd,
}) {
  if (!callState) return null;

  const { status, remoteName, isVideo, isIncoming } = callState;

  if (status === 'ringing' && isIncoming) {
    return (
      <div className="call-overlay">
        <div className="incoming-call">
          <h2>Incoming {isVideo ? 'Video' : 'Voice'} Call</h2>
          <p style={{ margin: '1rem 0', fontSize: '1.25rem' }}>{remoteName}</p>
          <div className="call-controls">
            <button className="btn-primary" onClick={onAccept} style={{ borderRadius: '50%', width: 56, height: 56 }}>
              ✓
            </button>
            <button className="btn-danger" onClick={onReject} style={{ borderRadius: '50%', width: 56, height: 56 }}>
              ✕
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="call-overlay">
      {isVideo ? (
        <div className="video-grid">
          <div className="video-box">
            <video ref={localVideoRef} autoPlay muted playsInline />
            <span className="video-label">You</span>
          </div>
          <div className="video-box">
            <video ref={remoteVideoRef} autoPlay playsInline />
            <span className="video-label">{remoteName}</span>
          </div>
        </div>
      ) : (
        <div style={{ textAlign: 'center' }}>
          <div className="avatar" style={{ width: 80, height: 80, fontSize: '2rem', margin: '0 auto 1rem' }}>
            {remoteName?.[0]?.toUpperCase()}
          </div>
          <h2>{remoteName}</h2>
          <p style={{ color: '#8b9cb3', marginTop: '0.5rem' }}>
            {status === 'calling' ? 'Calling...' : status === 'connected' ? 'Connected' : status}
          </p>
        </div>
      )}
      <div className="call-controls">
        <button className="btn-danger" onClick={onEnd} title="End call">
          📞
        </button>
      </div>
    </div>
  );
}
