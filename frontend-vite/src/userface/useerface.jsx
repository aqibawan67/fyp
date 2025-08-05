import React, { useEffect, useState } from "react";
import './u.css';

const USER_ID = "PUT_USER_ID_HERE"; // Replace with actual user id from auth/session

export default function PublicUserChat() {
  const [contacts, setContacts] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null); // {lawyer_id, lawyer_name, case_id, case_number}
  const [chatHistory, setChatHistory] = useState([]);
  const [chatMessage, setChatMessage] = useState("");

  // Fetch chat contacts (lawyers/cases user has chatted with)
  useEffect(() => {
    fetch(`http://localhost:8000/publicuser/chatcontacts/${USER_ID}/`)
      .then(res => res.json())
      .then(setContacts)
      .catch(() => setContacts([]));
  }, []);

  // Fetch chat history when a chat is selected
  useEffect(() => {
    if (!selectedChat) return;
    fetch(
      `http://localhost:8000/publicuser/chat-history/?case_id=${selectedChat.case_id}&user_id=${USER_ID}&lawyer_id=${selectedChat.lawyer_id}`
    )
      .then(res => res.json())
      .then(data => {
        setChatHistory(
          Array.isArray(data)
            ? data.map(msg => ({
                from: msg.sender_user === USER_ID ? "You" : "Lawyer",
                text: msg.text,
                timestamp: msg.timestamp,
              }))
            : []
        );
      })
      .catch(() => setChatHistory([]));
  }, [selectedChat]);

  // Poll for new messages every 3 seconds
  useEffect(() => {
    if (!selectedChat) return;
    const interval = setInterval(() => {
      fetch(
        `http://localhost:8000/publicuser/chat-history/?case_id=${selectedChat.case_id}&user_id=${USER_ID}&lawyer_id=${selectedChat.lawyer_id}`
      )
        .then(res => res.json())
        .then(data => {
          setChatHistory(
            Array.isArray(data)
              ? data.map(msg => ({
                  from: msg.sender_user === USER_ID ? "You" : "Lawyer",
                  text: msg.text,
                  timestamp: msg.timestamp,
                }))
              : []
          );
        });
    }, 10000);
    return () => clearInterval(interval);
  }, [selectedChat]);

  // Send message as user
  const handleSendMessage = async () => {
    if (!chatMessage.trim() || !selectedChat) return;
    await fetch("http://localhost:8000/publicuser/send-message/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        case_id: selectedChat.case_id,
        lawyer_id: selectedChat.lawyer_id,
        user_id: USER_ID,
        message: chatMessage,
      }),
    });
    setChatMessage("");
    // Optionally, refresh chat history immediately
    fetch(
      `http://localhost:8000/publicuser/chat-history/?case_id=${selectedChat.case_id}&user_id=${USER_ID}&lawyer_id=${selectedChat.lawyer_id}`
    )
      .then(res => res.json())
      .then(data => {
        setChatHistory(
          Array.isArray(data)
            ? data.map(msg => ({
                from: msg.sender_user === USER_ID ? "You" : "Lawyer",
                text: msg.text,
                timestamp: msg.timestamp,
              }))
            : []
        );
      });
  };

  return (
    <div className="lawyer-card" style={{ marginTop: 32, maxWidth: 1100, display: "flex", gap: 32 }}>
      {/* Chat contacts list */}
      <div style={{ minWidth: 220, maxWidth: 320, flex: "0 0 260px" }}>
        <h3 className="lawyer-title" style={{ fontSize: "1.1rem", marginBottom: 12 }}>Chats</h3>
        <div style={{ background: "#f5f6fa", borderRadius: 10, padding: 8, minHeight: 340 }}>
          {contacts.length === 0 && <div style={{ color: "#888" }}>No chats yet.</div>}
          {contacts.map((c, idx) => (
            <div
              key={idx}
              style={{
                padding: "10px 12px",
                borderRadius: 8,
                marginBottom: 6,
                background: selectedChat && selectedChat.case_id === c.case_id && selectedChat.lawyer_id === c.lawyer_id ? "#dcf8c6" : "#fff",
                cursor: "pointer",
                border: "1px solid #e0e0e0",
                fontWeight: selectedChat && selectedChat.case_id === c.case_id && selectedChat.lawyer_id === c.lawyer_id ? "bold" : "normal"
              }}
              onClick={() => setSelectedChat(c)}
            >
              <div style={{ fontSize: "1rem" }}>{c.lawyer_name || "Lawyer"}</div>
              <div style={{ fontSize: "0.9rem", color: "#666" }}>Case #{c.case_number}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Chatbox */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {selectedChat ? (
          <div className="lawyer-modal" style={{ margin: 0, maxWidth: 600 }}>
            <h3>
              Chat with {selectedChat.lawyer_name || "Lawyer"} (Case #{selectedChat.case_number})
            </h3>
            <div className="lawyer-chat__history">
              {chatHistory.map((msg, idx) => (
                <div
                  key={idx}
                  className={
                    "lawyer-chat__msg " +
                    (msg.from === "You"
                      ? "lawyer-chat__msg--user"
                      : "lawyer-chat__msg--lawyer")
                  }
                >
                  <span>{msg.text}</span>
                  <span className="lawyer-chat__timestamp">
                    {msg.timestamp
                      ? new Date(msg.timestamp).toLocaleTimeString()
                      : ""}
                  </span>
                </div>
              ))}
            </div>
            <textarea
              rows={2}
              value={chatMessage}
              onChange={e => setChatMessage(e.target.value)}
              placeholder="Type your message..."
              className="lawyer-chat__input"
            />
            <div className="lawyer-chat__actions">
              <button className="lawyer-btn" onClick={handleSendMessage}>
                Send
              </button>
            </div>
          </div>
        ) : (
          <div style={{ color: "#888", marginTop: 80, textAlign: "center" }}>
            Select a chat to start messaging.
          </div>
        )}
      </div>
    </div>
  );
}