import { useState } from 'react';
import { api } from '../services/api';

export default function PstnDialer() {
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const call = async (e) => {
    e.preventDefault();
    setError('');
    setStatus('Connecting via Twilio...');
    try {
      const result = await api.initiatePstnCall(phone);
      setStatus(`Call initiated: ${result.callSid}`);
    } catch (err) {
      setError(err.message);
      setStatus('');
    }
  };

  return (
    <div className="pstn-panel">
      <h3>PSTN Call (Twilio)</h3>
      <p style={{ color: '#8b9cb3', fontSize: '0.9rem' }}>
        Call any phone number via Twilio Programmable Voice. Requires valid Twilio credentials.
      </p>
      {error && <div className="error-banner">{error}</div>}
      {status && <p style={{ color: '#22c55e' }}>{status}</p>}
      <form onSubmit={call}>
        <div className="form-group">
          <label>Phone Number (E.164 format, e.g. +923001234567)</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1234567890"
            required
          />
        </div>
        <button type="submit" className="btn-primary">Call Number</button>
      </form>
    </div>
  );
}
