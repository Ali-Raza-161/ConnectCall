import { useState, useEffect } from 'react';
import { api } from '../services/api';

export default function CallHistory() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getCallHistory()
      .then(setRecords)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="empty-state">Loading call history...</div>;

  if (!records.length) {
    return <div className="empty-state">No calls yet</div>;
  }

  return (
    <div className="call-history">
      {records.map((r) => (
        <div key={r.id} className="call-record">
          <div>
            <strong>{r.caller_name || r.callee_name || r.external_number || 'Unknown'}</strong>
            <div style={{ color: '#8b9cb3', fontSize: '0.8rem', marginTop: 4 }}>
              {r.call_type} · {r.status} · {r.is_video ? 'video' : 'voice'}
            </div>
          </div>
          <div style={{ textAlign: 'right', color: '#8b9cb3', fontSize: '0.8rem' }}>
            {new Date(r.started_at).toLocaleString()}
            {r.duration_seconds != null && (
              <div>{Math.floor(r.duration_seconds / 60)}m {r.duration_seconds % 60}s</div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
