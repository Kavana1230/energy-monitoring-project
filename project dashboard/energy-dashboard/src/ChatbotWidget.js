import React, { useState } from 'react';

const ChatbotWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { type: 'bot', text: 'Hi! How can I help you today?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const toggleChat = () => setIsOpen(!isOpen);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const newMessages = [...messages, { type: 'user', text: input }];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch(
        process.env.REACT_APP_PYTHON_CHATBOT_API_URL || 'http://localhost:8001/ask',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: input }),
        }
      );

      const data = await response.json();
      setMessages((prev) => [...prev, { type: 'bot', text: data.answer || 'No response from AI.' }]);
    } catch (error) {
      console.error('Error fetching answer:', error);
      setMessages((prev) => [...prev, { type: 'bot', text: '⚠️ Chatbot is not responding.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', bottom: '20px', right: '20px', zIndex: 9999 }}>
      <button
        style={{
          backgroundColor: '#007bff',
          color: '#fff',
          border: 'none',
          borderRadius: '50%',
          width: '50px',
          height: '50px',
          fontSize: '24px',
          cursor: 'pointer',
          boxShadow: '0 2px 10px rgba(0,0,0,0.2)'
        }}
        onClick={toggleChat}
      >
        💬
      </button>

      {isOpen && (
        <div style={{
          width: '320px',
          height: '450px',
          backgroundColor: '#f9f9f9',
          border: '1px solid #ddd',
          borderRadius: '12px',
          marginTop: '10px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 4px 20px rgba(0,0,0,0.2)'
        }}>
          <div style={{
            padding: '10px',
            backgroundColor: '#007bff',
            color: '#fff',
            textAlign: 'center',
            fontWeight: 'bold'
          }}>
            Dashboard Assistant
          </div>

          <div style={{
            flex: 1,
            padding: '10px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}>
            {messages.map((msg, index) => (
              <div
                key={index}
                style={{
                  alignSelf: msg.type === 'user' ? 'flex-end' : 'flex-start',
                  backgroundColor: msg.type === 'user' ? '#007bff' : '#e0e0e0',
                  color: msg.type === 'user' ? '#fff' : '#000',
                  padding: '8px 12px',
                  borderRadius: '20px',
                  maxWidth: '80%',
                  fontSize: '14px'
                }}
              >
                {msg.text}
              </div>
            ))}
            {isLoading && (
              <div
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: '#e0e0e0',
                  color: '#000',
                  padding: '8px 12px',
                  borderRadius: '20px',
                  fontSize: '14px'
                }}
              >
                Typing<span className="dots">...</span>
              </div>
            )}
          </div>

          <div style={{
            padding: '10px',
            borderTop: '1px solid #ccc',
            display: 'flex',
            gap: '5px',
            backgroundColor: '#fff'
          }}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Ask something..."
              disabled={isLoading}
              style={{
                flex: 1,
                padding: '8px',
                borderRadius: '20px',
                border: '1px solid #ccc',
                fontSize: '14px'
              }}
            />
            <button
              onClick={sendMessage}
              disabled={isLoading}
              style={{
                padding: '8px 14px',
                backgroundColor: '#007bff',
                color: '#fff',
                border: 'none',
                borderRadius: '20px',
                cursor: 'pointer'
              }}
            >
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatbotWidget;
