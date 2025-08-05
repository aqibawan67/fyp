import React, { useState, useContext, useEffect } from "react";
import { AuthContext } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import UserNavbar from "./UserNavbar";

export default function UserCasesAndLawyer() {
  const { user } = useContext(AuthContext);
  const { language } = useLanguage();

  const [profile, setProfile] = useState(null);
  const [cnic, setCnic] = useState("");
  const [id, setId] = useState("");

  const [linkMessage, setLinkMessage] = useState("");
  const [relatedLawyers, setRelatedLawyers] = useState([]);
  const [nearbyLawyers, setNearbyLawyers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [cases, setCases] = useState([]);
  const [loadingCases, setLoadingCases] = useState(true);
  const [showLawyers, setShowLawyers] = useState(false);
  const [lawyers, setLawyers] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [showChatBox, setShowChatBox] = useState(false);
  const [chatLawyer, setChatLawyer] = useState(null);
  const [chatMessage, setChatMessage] = useState("");
  const [chatHistory, setChatHistory] = useState([]); // Optional: for displaying previous messages
  const [contacts, setContacts] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);

  const t = {
    en: {
      yourCases: "Your Cases",
      caseNumber: "Case Number",
      caseDetail: "Case Detail",
      date: "Date",
      firNumber: "FIR Number",
      firUpload: "FIR Upload",
      policeStation: "Police Station",
      actions: "Actions",
      share: "Share",
      selectLawyer: "Select a Lawyer to Share Case",
      cancel: "Cancel",
      chatWith: "Chat with",
      send: "Send",
      typeMessage: "Type your message here...",
      loadingCases: "Loading cases...",
      noCases: "No cases found.",
      messageSent: "Message sent!",
      failedToSend: "Failed to send message."
    },
    ur: {
      yourCases: "آپ کے مقدمات",
      caseNumber: "مقدمہ نمبر",
      caseDetail: "مقدمہ کی تفصیل",
      date: "تاریخ",
      firNumber: "ایف آئی آر نمبر",
      firUpload: "ایف آئی آر اپلوڈ",
      policeStation: "تھانہ",
      actions: "عمل",
      share: "شیئر کریں",
      selectLawyer: "اس مقدمہ کو وکیل کے ساتھ شیئر کریں",
      cancel: "منسوخ کریں",
      chatWith: "وکیل سے بات کریں",
      send: "بھیجیں",
      typeMessage: "اپنا پیغام یہاں لکھیں...",
      loadingCases: "مقدمات لوڈ ہو رہے ہیں...",
      noCases: "کوئی مقدمہ نہیں ملا۔",
      messageSent: "پیغام بھیج دیا گیا!",
      failedToSend: "پیغام بھیجنے میں ناکام!"
    }
  }[language];

  const [name,setname]=useState("")
  // Fetch user profile to get CNIC
  useEffect(() => {
    if (user && user.cnic) {
      fetch(`http://localhost:8000/publicuser/profile/${user.cnic}/`)
        .then(res => res.json())
        .then(data => {
          console.log("Profile data:", data);
          
          setCnic(user.cnic || "");
          setId(data.id || "");
          setname(data.name || "")
        });
    }
  }, [user]);

  // Fetch user's cases
  useEffect(() => {
    if (user && user.id) {
      setLoadingCases(true);
      fetch(`http://localhost:8000/publicuser/user-cases/${user.cnic}/`)
        .then(res => res.json())
        
        .then(data => {
          console.log("Cases data:", data);
          setCases(Array.isArray(data) ? data : []);
          setLoadingCases(false);
        })
        .catch(() => setLoadingCases(false));
    }
  }, [user]);

  // Link cases by CNIC


  // Fetch related lawyers


  // Fetch nearby lawyers
 

  const fetchAllLawyers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:8000/publicuser/related-lawyers/${id}/`);
      const data = await res.json();
      setLawyers(Array.isArray(data) ? data : []);
      setShowLawyers(true);
    } catch (err) {
      setLawyers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleShareClick = (caseObj) => {
    setSelectedCase(caseObj);
    fetchAllLawyers();
  };

  const handleLawyerSelect = (lawyerId) => {
    const lawyer = lawyers.find(l => l.id === lawyerId);
    setChatLawyer(lawyer);
    setShowChatBox(true);
    setShowLawyers(false);
    setChatMessage("");
    if (selectedCase && lawyer && id) {
      fetchChatHistory(selectedCase.id, lawyer.id, id);
    }
  };
  const handleSendMessage = async () => {
    if (!selectedCase || !chatLawyer || !chatMessage.trim()) return;

    try {
      const res = await fetch("http://localhost:8000/publicuser/send-message/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          case_id: selectedCase.id,
          lawyer_id: chatLawyer.id,
          user_id: id,
          message: chatMessage,

        }),
      });
      const data = await res.json();
      setChatHistory(prev => [...prev, { from: "You", text: chatMessage }]);
      setChatMessage("");
      alert("Message sent!");
      setShowChatBox(false);
    } catch (err) {
      alert("Failed to send message.");
    }
  };

  const fetchChatHistory = async (caseId, lawyerId, userId) => {
    try {
      const res = await fetch(
        `http://localhost:8000/publicuser/chat-history/?case_id=${caseId}&lawyer_id=${lawyerId}&user_id=${userId}`
      );
      const data = await res.json();
      // Example: [{text: "...", timestamp: "...", ...}]
      setChatHistory(
        Array.isArray(data)
          ? data.map(msg => ({
              from: msg.sender_user === userId ? "You" : chatLawyer?.name || "Lawyer",
              text: msg.text,
              timestamp: msg.timestamp,
            }))
          : []
      );
    } catch {
      setChatHistory([]);
    }
  };

  const USER_ID = user?.id; // Use the logged-in user's ID

  // Fetch chat contacts (lawyers/cases user has chatted with)
  useEffect(() => {
    if (!id) {
      console.log("No user ID available yet");
      return;
    }
    console.log("Fetching chat contacts for user ID:", id);
    fetch(`http://localhost:8000/publicuser/chatcontacts/${id}/`)
      .then(res => {
        console.log("Chat contacts response status:", res.status);
        return res.json();
      })
      .then(data => {
        console.log("Chat contacts data:", data);
        setContacts(data);
      })
      .catch(err => {
        console.error("Error fetching chat contacts:", err);
        setContacts([]);
      });
  }, [id]);

  // Also add debugging to see when ID is set
  useEffect(() => {
    if (user && user.cnic) {
      console.log("Fetching profile for CNIC:", user.cnic);
      fetch(`http://localhost:8000/publicuser/profile/${user.cnic}/`)
        .then(res => res.json())
        .then(data => {
          console.log("Profile data:", data);
          setCnic(user.cnic || "");
          setId(data.id || "");
          setname(data.name || "");
          console.log("Set user ID to:", data.id);
        });
    }
  }, [user]);

  // Poll for new messages every 3 seconds
  useEffect(() => {
    if (!selectedChat || !id) return;
    const interval = setInterval(() => {
      fetch(
        `http://localhost:8000/publicuser/chat-history/?case_id=${selectedChat.case_id}&user_id=${id}&lawyer_id=${selectedChat.lawyer_id}`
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
    }, 1000); // every 1 second
    return () => clearInterval(interval);
  }, [selectedChat, id]);

  // Send message as user
  const handleSendMessageToLawyer = async () => {
    if (!chatMessage.trim() || !selectedChat) return;
    await fetch("http://localhost:8000/publicuser/send-message/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        case_id: selectedChat.case_id,
        lawyer_id: selectedChat.lawyer_id,
        user_id: id,
        message: chatMessage,
      }),
    });
    setChatMessage("");
    // Optionally, refresh chat history immediately
    fetch(
      `http://localhost:8000/publicuser/chat-history/?case_id=${selectedChat.case_id}&user_id=${id}&lawyer_id=${selectedChat.lawyer_id}`
    )
      .then(res => res.json())
      .then(data => {
        setChatHistory(
          Array.isArray(data)
            ? data.map(msg => ({
                from: msg.sender_user === id ? "You" : "Lawyer",
                text: msg.text,
                timestamp: msg.timestamp,
              }))
            : []
        );
      });
  };
const handleShareCaseWithLawyer = async () => {
  if (!selectedChat) return;
  const caseDetails = cases.find(c => c.id === selectedChat.case_id);
  if (!caseDetails) return;
  await fetch("http://localhost:8000/publicuser/share-case/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      case_id: caseDetails.id,
      lawyer_id: selectedChat.lawyer_id,
      user_id: id,
      // Optionally, send more details if you want
      case_detail: caseDetails.case_detail,
      case_number: caseDetails.case_number,
      fir_number: caseDetails.fir_number,
      fir_upload: caseDetails.fir_upload,
      police_station: caseDetails.police_station,
      date: caseDetails.date,
    }),
  });
  alert("Case details shared!");
};
const handleDownloadFIR = async (fir_upload_url) => {
  // Get the filename from the URL
  const filename = fir_upload_url.split('/').pop();
  // Get JWT token from your auth context or storage
  const token = localStorage.getItem("token"); // or from context

  const response = await fetch(`http://localhost:8000/publicuser/secure-fir/${filename}/`, {
    method: "GET",
   headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        });

  if (response.ok) {
    const blob = await response.blob();
    // Create a link and trigger download
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  } else {
    alert("You are not authorized to view this FIR or file not found.");
  }
};
  return (
    <div>
      <UserNavbar name={name} />
      <div className="lawyer-card" style={{ marginTop: 32 }}>
        <h2 className="lawyer-title">{t.yourCases}</h2>
        <div className="lawyer-cases">
          <h3 className="lawyer-title lawyer-cases__title">{t.yourCases}</h3>
          {loadingCases ? (
            <div className="lawyer-cases__loading">{t.loadingCases}</div>
          ) : cases.length === 0 ? (
            <div className="lawyer-cases__empty">{t.noCases}</div>
          ) : (
            <table className="lawyer-table">
              <thead>
                <tr>
                  <th>{t.caseNumber}</th>
                  <th>{t.caseDetail}</th>
                  <th>{t.date}</th>
                  <th>{t.firNumber}</th>
                  <th>{t.firUpload}</th>
                  <th>{t.policeStation}</th>
                  <th>{t.actions}</th>
                </tr>
              </thead>
              <tbody>
                {cases.map((c, idx) => (
                  <tr key={idx}>
                    <td>{c.case_number}</td>
                    <td>{c.case_detail}</td>
                    <td>{c.date}</td>
                    <td>{c.fir_number}</td>
                    <td>
                      {c.fir_upload ? (
                        <button
                          className="lawyer-btn"
                          onClick={() => handleDownloadFIR(c.fir_upload)}
                        >
                          {t.firUpload}
                        </button>
                      ) : (
                        "No File"
                      )}
                    </td>
                    <td>{c.police_station}</td>
                    <td>
                      <button className="lawyer-btn" onClick={() => handleShareClick(c)}>
                        {t.share}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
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
        {selectedChat && (
  <button
    className="lawyer-btn"
    style={{ marginBottom: 10 }}
    
    onClick={handleShareCaseWithLawyer}
  >
    Share Case Details
  </button>
)}
        <textarea
          rows={2}
          value={chatMessage}
          onChange={e => setChatMessage(e.target.value)}
          placeholder="Type your message..."
          className="lawyer-chat__input"
        />
        <div className="lawyer-chat__actions">
          <button className="lawyer-btn" onClick={handleSendMessageToLawyer}>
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
        {showLawyers && (
          <div className="lawyer-modal">
            <h3>{t.selectLawyer} #{selectedCase.case_number}</h3>
            <ul>
              {lawyers.map(lawyer => (
                <li key={lawyer.id}>
                  <b>{lawyer.name}</b> ({lawyer.specialization}){" "}
                  <button className="lawyer-btn" onClick={() => handleLawyerSelect(lawyer.id)}>{t.share}</button>
                </li>
              ))}
            </ul>
            <button className="lawyer-btn lawyer-btn--cancel" onClick={() => setShowLawyers(false)}>{t.cancel}</button>
          </div>
        )}

        {showChatBox && chatLawyer && (
          <div className="lawyer-modal">
            <h3>{t.chatWith} {chatLawyer.name}</h3>
            <div className="lawyer-chat__history">
              {chatHistory.map((msg, idx) => (
                <div
                  key={idx}
                  className={
                    "lawyer-chat__msg " +
                    (msg.from === "You" ? "lawyer-chat__msg--user" : "lawyer-chat__msg--lawyer")
                  }
                >
                  <span>{msg.text}</span>
                  <span className="lawyer-chat__timestamp">
                    {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : ""}
                  </span>
                </div>
              ))}
            </div>
            <textarea
              rows={3}
              value={chatMessage}
              onChange={e => setChatMessage(e.target.value)}
              placeholder={t.typeMessage}
              className="lawyer-chat__input"
            />
            <div className="lawyer-chat__actions">
              <button className="lawyer-btn" onClick={handleSendMessage}>{t.send}</button>
              <button className="lawyer-btn lawyer-btn--cancel" onClick={() => setShowChatBox(false)}>{t.cancel}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}