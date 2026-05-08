import { useChatbot } from '../chatbot';

export default function Chatbot({ issData, newsArticles }) {
  const { open, setOpen, messages, input, setInput, send, typing, clearChat, messagesEndRef } = useChatbot(issData, newsArticles);

  const handleKey = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };

  return (
    <>
      {/* Floating button */}
      <button className="chat-fab" onClick={() => setOpen(o => !o)} aria-label="Toggle chat">
        {open ? '✕' : '🤖'}
      </button>

      {/* Chat window */}
      {open && (
        <div className="chat-window">
          <div className="chat-header">
            <div className="chat-header-info">
              <div style={{ fontSize:'1.4rem' }}>🤖</div>
              <div>
                <div style={{ fontWeight:700, fontSize:'0.95rem' }}>ISS Assistant</div>
                <div className="chat-status">
                  <span className="chat-status-dot" />
                  Powered by Mistral-7B
                </div>
              </div>
            </div>
            <button
              className="icon-btn"
              onClick={clearChat}
              title="Clear chat"
              style={{ background:'rgba(255,255,255,0.15)', border:'none', color:'#fff' }}
            >
              🗑
            </button>
          </div>

          <div className="chat-messages">
            {messages.map((msg, i) => (
              <div key={i} className={`msg ${msg.role}`}>
                <div className="msg-avatar">
                  {msg.role === 'bot' ? 'AI' : '👤'}
                </div>
                <div className="msg-bubble">{msg.content}</div>
              </div>
            ))}
            {typing && (
              <div className="msg bot">
                <div className="msg-avatar">AI</div>
                <div className="msg-bubble">
                  <div className="typing-indicator">
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggestions */}
          {messages.length <= 1 && (
            <div style={{ padding:'0 14px 10px', display:'flex', gap:6, flexWrap:'wrap' }}>
              {['Where is the ISS?', 'How fast is ISS?', 'Who is in space?', 'Latest news?'].map(q => (
                <button
                  key={q}
                  className="btn btn-outline btn-sm"
                  style={{ fontSize:'0.72rem', padding:'4px 10px' }}
                  onClick={() => { setInput(q); }}
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <div className="chat-input-area">
            <input
              className="chat-input"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Ask about ISS or news…"
              disabled={typing}
            />
            <button className="chat-send" onClick={send} disabled={typing || !input.trim()}>
              ➤
            </button>
          </div>
        </div>
      )}
    </>
  );
}
