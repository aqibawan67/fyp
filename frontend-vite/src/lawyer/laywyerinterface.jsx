import React, { useEffect, useState,useContext } from "react";
import "../userface/u.css";
import { AuthContext } from "../context/AuthContext";
// Replace with real lawyer ID from auth/session

export default function LawyerInterface() {
  const { user } = useContext(AuthContext);
   
  const [lawyer, setLawyer] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null); // {user_id, user_name, case_id, case_number}
  const [chatHistory, setChatHistory] = useState([]);
  const [chatMessage, setChatMessage] = useState("");
  const [showProfile, setShowProfile] = useState(false);
  const [LAWYER_ID, setId] = useState("");
  // Fetch lawyer profile
  useEffect(() => {
    fetch(`http://localhost:8000/lawyer/profile/${user?.cnic}/`)
      .then(res => res.json())
      .then(data => {
        setId(data.id);
        setLawyer(data);
      })
      .catch(() => setLawyer(null));
  }, [LAWYER_ID]);
   console.log("Lawyer ID:", LAWYER_ID);
  // Fetch chat contacts (users/cases lawyer has chatted with)
  useEffect(() => {
    console.log("Fetching contacts for lawyer ID:", LAWYER_ID);
      if (!LAWYER_ID) return; // Only run if LAWYER_ID is set

    fetch(`http://localhost:8000/lawyer/chatcontacts/${LAWYER_ID}`)
      .then(res => res.json())
      .then(setContacts)
      .catch(() => setContacts([]));
  }, [LAWYER_ID]);

  // Fetch chat history when a chat is selected
  useEffect(() => {
 if (!selectedChat || !LAWYER_ID) return;
      fetch(
        `http://localhost:8000/lawyer/chathistory/?case_id=${selectedChat.case_id}&user_id=${selectedChat.user_id}&lawyer_id=${LAWYER_ID}`
      )
        .then(res => res.json())
        .then(data => {
          setChatHistory(
            Array.isArray(data)
              ? data.map(msg => ({
                  from: msg.sender_user === selectedChat.user_id ? "user" : "lawyer",
                  text: msg.text,
                  timestamp: msg.timestamp,
                }))
              : []
          );
        })
        .catch(() => setChatHistory([]));
    
  }, [selectedChat]);
console.log("Selected chat:", selectedChat);
  // Send message as lawyer
  const handleSendMessage = async () => {
    if (!chatMessage.trim() || !selectedChat) return;
    await fetch("http://localhost:8000/lawyer/sendmessage/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        case_id: selectedChat.case_id,
        user_id: selectedChat.user_id,
        lawyer_id: LAWYER_ID,
        message: chatMessage,
      }),
    });
    setChatMessage("");
    // Refresh chat history
    fetch(
      `http://localhost:8000/lawyer/chathistory/?case_id=${selectedChat.case_id}&user_id=${selectedChat.user_id}&lawyer_id=${LAWYER_ID}`
    )
      .then(res => res.json())
      .then(data => {
        setChatHistory(
          Array.isArray(data)
            ? data.map(msg => ({
                from: msg.sender_user === selectedChat.user_id ? "user" : "lawyer",
                text: msg.text,
                timestamp: msg.timestamp,
              }))
            : []
        );
      });
  };

  // Demo logout
  const handleLogout = () => {
    alert("Logged out!");
    // Add your logout logic here
  };

  return (
    <div>
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar__brand">EvidenceGuard</div>
        <div className="navbar__actions">
          <div className="navbar__profile">
            <span
              className="navbar__avatar"
              onClick={() => setShowProfile((v) => !v)}
              title="Account"
            >
              {lawyer?.name ? lawyer.name[0] : "L"}
            </span>
            {showProfile && lawyer && (
              <div className="navbar__dropdown">
                <div className="navbar__dropdown-item">
                  <b>{lawyer.name}</b>
                  <br />
                  ID: {lawyer.lawyer_id || LAWYER_ID}
                  <br />
                  {lawyer.specialization}
                </div>
                <button
                  className="navbar__dropdown-item navbar__logout"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Main layout: chat list and chatbox */}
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
                  background: selectedChat && selectedChat.case_id === c.case_id && selectedChat.user_id === c.user_id ? "#dcf8c6" : "#fff",
                  cursor: "pointer",
                  border: "1px solid #e0e0e0",
                  fontWeight: selectedChat && selectedChat.case_id === c.case_id && selectedChat.user_id === c.user_id ? "bold" : "normal"
                }}
                onClick={() => setSelectedChat(c)}
              >
                <div style={{ fontSize: "1rem" }}>{c.user_name || "User"}</div>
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
                Chat with {selectedChat.user_name || "User"} (Case #{selectedChat.case_number})
              </h3>
              <div className="lawyer-chat__history">
                {chatHistory.map((msg, idx) => (
                  <div
                    key={idx}
                    className={
                      "lawyer-chat__msg " +
                      (msg.from === "lawyer"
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
                onChange={(e) => setChatMessage(e.target.value)}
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
    </div>
  );
}