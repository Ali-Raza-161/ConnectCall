import { useState, useEffect, useRef } from 'react';
import { useSocket } from '../context/SocketContext';
import { api } from '../services/api';

export default function ChatPanel({ peer, currentUserId }) {
  const { socket } = useSocket();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!peer) return;
    api.getMessages(peer.id).then(setMessages).catch(console.error);
  }, [peer]);

  useEffect(() => {
    if (!socket || !peer) return;

    const onReceive = (msg) => {
      if (msg.sender_id === peer.id || msg.receiver_id === peer.id) {
        setMessages((prev) => [...prev, msg]);
      }
    };

    socket.on('message:receive', onReceive);
    socket.on('message:sent', onReceive);
    return () => {
      socket.off('message:receive', onReceive);
      socket.off('message:sent', onReceive);
    };
  }, [socket, peer]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = (e) => {
    e.preventDefault();
    if (!text.trim() || !socket) return;
    socket.emit('message:send', { receiverId: peer.id, content: text.trim() });
    setText('');
  };

  if (!peer) {
    return (
      <div className="empty-state">
        <h2>Welcome to ConnectCall</h2>
        <p>Select a contact to start messaging or calling</p>
      </div>
    );
  }

  return (
    <>
      <div className="messages">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`message ${m.sender_id === currentUserId ? 'sent' : 'received'}`}
          >
            {m.content}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <form className="message-input" onSubmit={send}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
        />
        <button type="submit" className="btn-primary">Send</button>
      </form>
    </>
  );
}
