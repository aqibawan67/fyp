import React, { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { AuthContext } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import "./forensix.css";
import { FaUserCircle } from "react-icons/fa";
import NotificationBell from '../components/NotificationBell';

export default function Forensix() {
  const { user, logout, loading } = useContext(AuthContext);
  const { language, toggleLanguage } = useLanguage();
  const [assignedCases, setAssignedCases] = useState([]);
  const [selectedCase, setSelectedCase] = useState("");
  const [evidenceList, setEvidenceList] = useState([]);
  const [evidenceData, setEvidenceData] = useState({
    evidence_type: "",
    description: "",
    hash_value: "",
    location: "",
    document: null,
  });
  const [message, setMessage] = useState("");
  const [profileData, setProfileData] = useState(null);
  const [activeTab, setActiveTab] = useState("new");
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAssignmentId, setConfirmAssignmentId] = useState(null);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [evidenceRequests, setEvidenceRequests] = useState([]);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [evidenceToShare, setEvidenceToShare] = useState([]);
  const [selectedEvidenceIds, setSelectedEvidenceIds] = useState([]);
  const [shareTargetInvestigator, setShareTargetInvestigator] = useState("");
  const [shareTargetCase, setShareTargetCase] = useState("");
  
  // NEW STATE FOR BLOCKCHAIN UPLOAD
  const [blockchainUploadModalOpen, setBlockchainUploadModalOpen] = useState(false);
  const [blockchainEvidenceData, setBlockchainEvidenceData] = useState({
    case_id: "",
    evidence_type: "",
    description: "",
    video: null,
  });
  const [blockchainUploadStatus, setBlockchainUploadStatus] = useState("");
  const [blockchainStatusModalOpen, setBlockchainStatusModalOpen] = useState(false);
  const [selectedEvidenceForStatus, setSelectedEvidenceForStatus] = useState(null);
  const [blockchainStatus, setBlockchainStatus] = useState(null);
  
  const navigate = useNavigate();

  function CaseAndUserDetails({ caseItem }) {
    console.log("Case Item:", caseItem);
     if (
    !caseItem.case_detail &&
    !caseItem.case?.case_detail &&
    !caseItem.date &&
    !caseItem.case?.date
  ) {
    return <div>Loading...</div>;
  }
    return (
      <div>
        <strong>Case Details:</strong><br />
        <strong>Detail:</strong> {caseItem.case_detail ? caseItem.case_detail : caseItem.case.case_detail}<br />
        <strong>Date:</strong> {caseItem.date && new Date(caseItem.date).toLocaleDateString() ? caseItem.date && new Date(caseItem.date).toLocaleDateString() : caseItem.case.date && new Date(caseItem.case.date).toLocaleDateString()}<br />
        <strong>Location:</strong> {caseItem.location ? caseItem.location : caseItem.case.location}<br />
        <strong>City:</strong> {caseItem.city ? caseItem.city : caseItem.case.city}<br />
        <strong>Town:</strong> {caseItem.town ? caseItem.town : caseItem.case.town}<br />
        <strong>Police Station:</strong> {caseItem.police_station ? caseItem.police_station : caseItem.case.police_station}<br />
        <hr />

        <strong>{caseItem.investigator ? "Investigator" : " "}</strong><br />
        {caseItem.investigator ? (
          <>
            <strong>Username:</strong> {caseItem.investigator.username}<br />
            <strong>Email:</strong> {caseItem.investigator.email}<br />
            <strong>CNIC:</strong> {caseItem.investigator.cnic}<br />
            <strong>City:</strong> {caseItem.investigator.city}<br />
            <strong>Police Station:</strong> {caseItem.investigator.police_station}<br />
          </>
        ) : ""}
        <hr />
        <strong>{caseItem.forensic ? "Forensic" : " "}</strong><br />
        {caseItem.forensic ? (
          <>
            <strong>Username:</strong> {caseItem.forensic.username}<br />
            <strong>Email:</strong> {caseItem.forensic.email}<br />
            <strong>CNIC:</strong> {caseItem.forensic.cnic}<br />
            <strong>City:</strong> {caseItem.forensic.city}<br />
            <strong>Police Station:</strong> {caseItem.forensic.police_station}<br />
          </>
        ) : ""}
      </div>
    );
  }
  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get("http://localhost:8000/forensic/evidence-requests/", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setEvidenceRequests(response.data);
      } catch (error) {
        setEvidenceRequests([]);
      }
    };
    if (user && user.role === "forensic" && activeTab === "request") {
      fetchRequests();
    }
  }, [user, activeTab]);
  // Fetch profile data
  useEffect(() => {
    setSelectedCase("");
    setEvidenceList([]);
  }, [activeTab]);
  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const response = await axios.get("http://localhost:8000/api/profile/", {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        });
        console.log("Profile data fetched:", response.data);
        setProfileData(response.data);
      } catch (error) {
        console.error("Error fetching profile data:", error);
      }
    };

    if (user) {
      fetchProfileData();
    }
  }, [user]);

  // Redirect to login if not authorized
  useEffect(() => {
    if (!loading && (!user || user.role !== "forensic")) {
      logout();
      navigate("/login");
    }
  }, [user, loading, logout, navigate]);

  // Check authorization on mount
  useEffect(() => {
    const checkAuthorization = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          navigate("/login");
          return;
        }

        const response = await axios.get("http://localhost:8000/api/user-role/", {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.data.role !== 'forensic') {
          setMessage("Access denied. You must have forensic role.");
          navigate("/");
        }
      } catch (error) {
        console.error("Authorization check failed:", error);
        navigate("/login");
      }
    };

    checkAuthorization();
  }, [navigate]);

  // Fetch assigned cases when the component mounts
  useEffect(() => {
    const fetchAssignedCases = async () => {
      try {
        const response = await axios.get("http://localhost:8000/forensic/assign-cases/", {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        });
        const userId = user.id;
        const cases = response.data[userId]?.assigned_cases || [];
        await enrichCasesWithEvidence(cases); // <-- use the helper
      } catch (error) {
        console.error("Error fetching assigned cases:", error);
        setAssignedCases([]);
      }
    };

    if (user && user.role === "forensic") {
      fetchAssignedCases();
    }
  }, [user]);

  // Add this helper function inside your component
  const enrichCasesWithEvidence = async (cases) => {
    const token = localStorage.getItem("token");
    const enriched = await Promise.all(
      cases.map(async (c) => {
        try {
          const res = await axios.get(
            `http://localhost:8000/forensic/evidence/${c.case_id}/`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          const evidenceArr = res.data.evidence || [];
          return {
            ...c,
            evidence_count: evidenceArr.length,
            has_evidence: evidenceArr.length > 0,
          };
        } catch {
          return { ...c, evidence_count: 0, has_evidence: false };
        }
      })
    );
    setAssignedCases(enriched);
  };

  // Fetch evidence for the selected case
  const fetchEvidence = async (caseId) => {
    try {
      const response = await axios.get(`http://localhost:8000/forensic/evidence/${caseId}/`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      setEvidenceList(response.data.evidence);
    } catch (error) {
      console.error("Error fetching evidence:", error);
      setEvidenceList([]);
    }
  };

  // Handle case selection
  const handleCaseSelection = (caseId) => {
    setSelectedCase(caseId);
    fetchEvidence(caseId);
  };
console.log(assignedCases)
  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEvidenceData({ ...evidenceData, [name]: value });
  };

  // Handle file input changes
  const handleFileChange = (e) => {
    const { name, files } = e.target;
    setEvidenceData({ ...evidenceData, [name]: files[0] });
  };

  // Submit evidence
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const token = localStorage.getItem("token");
      if (!selectedCase) {
        setMessage("Please select a case first");
        return;
      }

      const formData = new FormData();
      formData.append("case_id", selectedCase);
      formData.append("evidence_type", evidenceData.evidence_type);
      formData.append("description", evidenceData.description);
     
      formData.append("location", evidenceData.location);
      formData.append("video", evidenceData.document);

      // Only append files if they exist
      if (evidenceData.document) formData.append("document", evidenceData.document);

      const response = await axios.post(
        "http://localhost:8000/forensic/create-evidence/",
        formData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      if (response.status === 201) {
        setMessage("Evidence submitted successfully!");
        // Reset form
        setEvidenceData({
          evidence_type: "",
          description: "",
          hash_value: "",
          location: "",
          document: null,
        });
        // Refresh evidence list
        if (selectedCase) {
          await fetchEvidence(selectedCase);
        }
      }
    } catch (error) {
      console.error("Evidence submission error:", error);

      if (error.response) {
        switch (error.response.status) {
          case 401:
            setMessage("Session expired. Please login again.");
            navigate("/login");
            break;
          case 403:
            setMessage("You don't have permission to submit evidence. Please check your role.");
            break;
          case 404:
            setMessage("Case not found.");
            break;
          default:
            setMessage(error.response.data.error || "Failed to submit evidence");
        }
      } else {
        setMessage("Network error. Please check your connection.");
      }
    }
  };
  const handleViewEvidence = (caseId) => {
    setSelectedCase(caseId);
    fetchEvidence(caseId);
  };
  // Update assignment status
  const updateAssignmentStatus = async (assignmentId, status) => {
    try {
      await axios.post(
        "http://localhost:8000/forensic/update-assignment-status/",
        { assignment_id: assignmentId, status },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      setMessage("Assignment status updated!");
      // Refresh assigned cases after update
      if (user && user.role === "forensic") {
        const response = await axios.get("http://localhost:8000/forensic/assign-cases/", {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        });
        const userId = user.id;
        const cases = response.data[userId]?.assigned_cases || [];
        await enrichCasesWithEvidence(cases);
      }
    } catch (error) {
      setMessage("Failed to update assignment status.");
    }
  };

  // Get location from browser
  const getLocationFromBrowser = () => {
    setEvidenceData((prev) => ({
      ...prev,
      location: "University of Central Punjab, Avenue 1 Khayaban-e-Jinnah, Pir Mansur Johar Town, Lahore",
    }));
    setMessage(""); // Optionally clear any previous message
  };

  // Translations for multi-language support
  const translations = {
    en: {
      file: "File",
      forensicDashboard: "Forensic Dashboard",
      welcome: "Welcome, forensic user. Below are your assigned cases:",
      noCases: "No cases assigned to you.",
      submitEvidence: "Submit Evidence for Case ID:",
      evidenceType: "Evidence Type",
      description: "Description",
      hashValue: "Hash Value",
      location: "Location",
      document: "Document",
      submit: "Submit Evidence",
      unauthorized: "You are not authorized to view this page.",
      loading: "Loading...",
      selectCase: "Select",
      evidenceList: "Uploaded Evidence for Case ID:",
      noEvidence: "No evidence uploaded for this case.",
      assignedNewCases: "Assigned/New Cases",
      newCasesCount: "new",
      noNewCases: "No new cases assigned",
      casesWithEvidence: "Cases with Evidence",
      casesCount: "cases",
      noCasesWithEvidence: "No cases with evidence",
      completedCases: "Completed Cases",
      completedCasesCount: "cases",
      noCompletedCases: "No completed cases",
      request: "Request",
      noRequests: "No requests yet.",
      evidenceCompleted: "Evidence Completed",
      submittedForReview: "Submitted for Review",
      viewEvidence: "View Evidence",
      confirmComplete: "Are you sure you want to mark this case as completed?",
      confirmCheckbox: "I confirm this case is completed.",
      submitBtn: "Submit",
      cancelBtn: "Cancel",
      logout: "Logout",
      view_file: "View file",
      // NEW TRANSLATIONS
      blockchainUpload: "Blockchain Upload",
      uploadToBlockchain: "Upload to Blockchain",
      blockchainStatus: "Blockchain Status",
      checkBlockchainStatus: "Check Blockchain Status",
      uploadEvidenceToBlockchain: "Upload Evidence to Blockchain",
      videoFile: "Video File",
      selectVideoFile: "Select video file for blockchain upload",
    },

    ur: {
      file: "فائل",
      view_file: "فائل دیکھیں",
      logout: "لاگ آوٹ",
      forensicDashboard: "فورینزک ڈیش بورڈ",
      welcome: "خوش آمدید، فورینزک صارف۔ نیچے آپ کے تفویض کردہ کیسز ہیں:",
      noCases: "آپ کو کوئی کیس تفویض نہیں کیا گیا۔",
      submitEvidence: "کیس آئی ڈی کے لیے ثبوت جمع کروائیں:",
      evidenceType: "ثبوت کی قسم",
      description: "تفصیل",
      hashValue: "ہیش ویلیو",
      location: "مقام",
      document: "دستاویز",
      submit: "ثبوت جمع کروائیں",
      unauthorized: "آپ کو اس صفحے کو دیکھنے کی اجازت نہیں ہے۔",
      loading: "لوڈ ہو رہا ہے...",
      selectCase: "منتخب کریں",
      evidenceList: "کیس آئی ڈی کے لیے اپ لوڈ شدہ ثبوت:",
      noEvidence: "اس کیس کے لیے کوئی ثبوت اپ لوڈ نہیں کیا گیا۔",
      assignedNewCases: "تفویض کردہ/نئے کیسز",
      newCasesCount: "نئے",
      noNewCases: "کوئی نیا کیس تفویض نہیں ہوا",
      casesWithEvidence: "ثبوت والے کیسز",
      casesCount: "کیسز",
      noCasesWithEvidence: "کوئی کیس ثبوت کے ساتھ نہیں",
      completedCases: "مکمل شدہ کیسز",
      completedCasesCount: "کیسز",
      noCompletedCases: "کوئی مکمل شدہ کیس نہیں",
      request: "درخواست",
      noRequests: "ابھی تک کوئی درخواست نہیں۔",
      evidenceCompleted: "ثبوت مکمل",
      submittedForReview: "جائزہ کے لیے جمع کرایا گیا",
      viewEvidence: "ثبوت دیکھیں",
      confirmComplete: "کیا آپ واقعی اس کیس کو مکمل قرار دینا چاہتے ہیں؟",
      confirmCheckbox: "میں تصدیق کرتا ہوں کہ یہ کیس مکمل ہے۔",
      submitBtn: "جمع کروائیں",
      cancelBtn: "منسوخ کریں",
      // NEW TRANSLATIONS
      blockchainUpload: "بلاکچین اپ لوڈ",
      uploadToBlockchain: "بلاکچین میں اپ لوڈ کریں",
      blockchainStatus: "بلاکچین کی صورتحال",
      checkBlockchainStatus: "بلاکچین کی صورتحال چیک کریں",
      uploadEvidenceToBlockchain: "بلاکچین میں ثبوت اپ لوڈ کریں",
      videoFile: "ویڈیو فائل",
      selectVideoFile: "بلاکچین اپ لوڈ کے لیے ویڈیو فائل منتخب کریں",
    },
  };

  // Show loading spinner while fetching user data
  if (loading) {
    return <div className="loading">{translations[language].loading}</div>;
  }

  return (
    <div className="forensix-dashboard">
      {/* Modern Navbar */}
      <nav className="dashboard-navbar">
        <div className="navbar-brand">
          <h1>EvidenceGuard</h1>
        </div>
        <div className="navbar-actions">
          <NotificationBell 
            userId={user.id}
            userRole="forensic"
            apiBaseUrl="http://localhost:8000"
          />
          {/* NEW BLOCKCHAIN UPLOAD BUTTON */}
          <button 
            className="blockchain-upload-btn"
            onClick={() => setBlockchainUploadModalOpen(true)}
            style={{
              backgroundColor: "#8b5cf6",
              color: "white",
              border: "none",
              borderRadius: "6px",
              padding: "0.5rem 1rem",
              marginRight: "1rem",
              cursor: "pointer"
            }}
          >
            {translations[language].uploadToBlockchain}
          </button>
        </div>
        <div className="navbar-actions">
          <button onClick={toggleLanguage} className="language-toggle">
            {language === "en" ? "اردو" : "English"}
          </button>
          <div className="profile-dropdown-container">
            <button className="profile-trigger">
              <FaUserCircle className="profile-avatar" size={32} color="#3b82f6" />
              <span className="profile-name">{profileData?.username}</span>
            </button>
            {profileData && (
              <div className="profile-menu">
                <div className="profile-header">
                  <h4>{profileData.username}</h4>
                  <span className="role-badge">{profileData.role}</span>
                </div>
                <div className="profile-info">
                  <p><i className="fas fa-building"></i> {profileData.department}</p>
                </div>
                <button
                  className="report-problem-btn"
                  style={{ marginTop: "0.5rem", width: "100%" }}
                  onClick={() => alert("Redirect to report problem form or open modal here")}
                >
                  {language === "en" ? "Report a Problem" : "مسئلہ رپورٹ کریں"}
                </button>
                <button
                  className="logout-btn"
                  onClick={logout}
                  style={{ marginTop: "1rem", width: "100%" }}
                >
                  {translations[language].logout}
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="dashboard-content">
        <header className="content-header">
          <h2>{translations[language].forensicDashboard}</h2>
          <p className="welcome-text">{translations[language].welcome}</p>
        </header>

        {/* Cases Tabs */}
        <div className="cases-tabs">
          <button
            className={activeTab === "new" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("new")}
          >
            {language === "en"
              ? "Assigned/New Cases"
              : "تفویض کردہ/نئے کیسز"}
          </button>
          <button
            className={activeTab === "evidence" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("evidence")}
          >
            {language === "en"
              ? "Cases with Evidence"
              : "ثبوت والے کیسز"}
          </button>
          <button
            className={activeTab === "completed" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("completed")}
          >
            {language === "en"
              ? "Completed Cases"
              : "مکمل شدہ کیسز"}
          </button>
          <button
            className={activeTab === "request" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("request")}
          >
            {language === "en"
              ? "Request"
              : "درخواست"}
          </button>
        </div>

        {/* Cases Grid */}
        <div className="dashboard-sections">
          {/* New Assigned Cases */}
          {activeTab === "new" && (
            <section className="cases-section new-cases">
              <div className="section-header">
                <h3>{translations[language].assignedNewCases}</h3>
                <span className="case-count">
                  {assignedCases.filter(c => !c.has_evidence && c.status === "active").length} {translations[language].newCasesCount}
                </span>
              </div>
              <div className="cases-grid">
                {assignedCases.filter(c => !c.has_evidence && c.status === "active").length > 0 ? (
                  assignedCases.filter(c => !c.has_evidence && c.status === "active").map((caseItem) => (
                    <div key={caseItem.case_id} className="case-card new">
                      <div className="case-header">
                        <span className="case-id">Case #{caseItem.case_number}</span>
                        <span className={`case-status ${caseItem.status}`}>{caseItem.status}</span>
                      </div>
                      <CaseAndUserDetails caseItem={caseItem} />                      <div className="case-actions">
                        <button
                          className="select-case-btn"
                          onClick={() => handleCaseSelection(caseItem.case_id)}
                        >
                          {translations[language].selectCase}
                        </button>
                        <button
                          className="evidence-completed-btn"
                          onClick={() => {
                            setConfirmAssignmentId(caseItem.assignment_id);
                            setShowConfirmModal(true);
                            setConfirmChecked(false);
                          }}
                          style={{ marginLeft: "0.5rem" }}
                        >
                          {translations[language].evidenceCompleted}
                        </button>
                        <button
                          className="submitted-review-btn"
                          onClick={() => updateAssignmentStatus(caseItem.assignment_id, "pending_review")}
                          style={{ marginLeft: "0.5rem" }}
                        >
                          {translations[language].submittedForReview}
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="no-cases">{translations[language].noNewCases}</div>
                )}
              </div>
            </section>
          )}

          {/* Cases with Evidence */}
          {activeTab === "evidence" && (
            <section className="cases-section with-evidence">
              <div className="section-header">
                <h3>{translations[language].casesWithEvidence}</h3>
                <span className="case-count">
                  {assignedCases.filter(c => c.has_evidence && c.status === "active").length} {translations[language].casesCount}
                </span>
              </div>
              <div className="cases-grid">
                {assignedCases.filter(c => c.has_evidence && c.status === "active").length > 0 ? (
                  assignedCases.filter(c => c.has_evidence && c.status === "active").map((caseItem) => (
                    <div key={caseItem.case_id} className="case-card with-evidence">
                      <div className="case-header">
                        <span className="case-id">Case #{caseItem.case_number}</span>
                        <span className={`case-status ${caseItem.status}`}>{caseItem.status}</span>
                      </div>
<CaseAndUserDetails caseItem={caseItem} />
                      <div className="case-actions">
                        <button
                          className="select-case-btn"
                          onClick={() => handleCaseSelection(caseItem.case_id)}
                        >
                          {translations[language].selectCase}
                        </button>
                        <button
                          className="evidence-completed-btn"
                          onClick={() => {
                            setConfirmAssignmentId(caseItem.assignment_id);
                            setShowConfirmModal(true);
                            setConfirmChecked(false);
                          }}
                          style={{ marginLeft: "0.5rem" }}
                        >
                          {translations[language].evidenceCompleted}
                        </button>
                        <button
                          className="submitted-review-btn"
                          onClick={() => updateAssignmentStatus(caseItem.assignment_id, "pending_review")}
                          style={{ marginLeft: "0.5rem" }}
                        >
                          {translations[language].submittedForReview}
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="no-cases">{translations[language].noCasesWithEvidence}</div>
                )}
              </div>
            </section>
          )}

          {/* Completed Cases */}
          {activeTab === "completed" && (
            <section className="cases-section completed-cases">
              <div className="section-header">
                <h3>{translations[language].completedCases}</h3>
                <span className="case-count">
                  {assignedCases.filter(c => c.status === "completed").length} {translations[language].completedCasesCount}
                </span>
              </div>
              <div className="cases-grid">

                {assignedCases.filter(c => c.status === "completed").length > 0 ? (
                  assignedCases.filter(c => c.status === "completed").map((caseItem) => (
                    <div key={caseItem.case_id} className="case-card completed">
                      <div className="case-header">
                        <span className="case-id">Case #{caseItem.case_number}</span>
                        <span className="case-status completed">{translations[language].completedCases}</span>
                      </div>
                      <CaseAndUserDetails caseItem={caseItem} />
                      <div className="case-actions">
                        <button
                          className="view-evidence-btn"
                          onClick={() => handleViewEvidence(caseItem.case_id)}
                          style={{ marginLeft: "0.5rem" }}
                        >
                          {translations[language].viewEvidence}
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="no-cases">{translations[language].noCompletedCases}</div>
                )}
              </div>
            </section>
          )}

          {/* Request Cases */}
          {activeTab === "request" && (
            <section className="cases-section request-cases">
              <div className="section-header">
                <h3>{translations[language].request}</h3>
              </div>
              <div className="cases-grid">
                {evidenceRequests.length > 0 ? (
                  evidenceRequests.map((req) => (
                    <div key={req.id} className="case-card request">
                      <div className="case-header">
                        <span className="case-id">case #{req.case.case_number}</span>
                      </div>
                      <CaseAndUserDetails caseItem={req} />
                      <strong>Status:</strong> {req.status}<br />
                      <strong>Requested At:</strong> {new Date(req.requested_at).toLocaleString()}
                      <button
                        className="share-evidence-btn"
                        onClick={async () => {
                          setShareTargetInvestigator(req.investigator?.id || req.investigator_id);
                          setShareTargetCase(req.case?.id || req.case_id);
                          // Fetch evidence for this case
                          try {
                            const token = localStorage.getItem("token");
                            const res = await axios.get(
                              `http://localhost:8000/forensic/evidence/${req.case?.id || req.case_id}/`,
                              { headers: { Authorization: `Bearer ${token}` } }
                            );
                            setEvidenceToShare(res.data.evidence || []);
                            setSelectedEvidenceIds([]);
                            setShareModalOpen(true);
                          } catch {
                            setEvidenceToShare([]);
                            setShareModalOpen(true);
                          }
                        }}
                      >
                        Share Evidence
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="no-cases">{translations[language].noRequests}</div>
                )}
              </div>
            </section>
          )}
        </div>

        {/* Evidence List */}
        {selectedCase && (
          <div className="evidence-list">
            <h2>
              {translations[language].evidenceList} {selectedCase}
            </h2>
            {evidenceList.length > 0 ? (
              <ul>
                {evidenceList.map((evidence) => (
                  <li key={evidence.evidence_id} style={{ marginBottom: "1rem", padding: "1rem", border: "1px solid #ddd", borderRadius: "8px" }}>
                    <strong>{translations[language].evidenceType}:</strong> {evidence.evidence_type} <br />
                    <strong>{translations[language].description}:</strong> {evidence.description} <br />
                    <strong>{translations[language].hashValue}:</strong> {evidence.hash_value} <br />
                    <strong>{translations[language].location}:</strong> {evidence.location} <br />
                    {evidence.image && (
                      <div>
                        <strong>{translations[language].image}:</strong>{" "}
                        <a href={evidence.image} target="_blank" rel="noopener noreferrer">
                          {translations[language].viewImage}
                        </a>
                      </div>
                    )}
                    {evidence.video && (
                      <div>
                        <strong>{translations[language].file}:</strong>{" "}
                        <a
                          href={`http://localhost:8000${evidence.video}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {translations[language].view_file}
                        </a>
                      </div>
                    )}
                    {evidence.audio && (
                      <div>
                        <strong>{translations[language].audio}:</strong>{" "}
                        <a href={evidence.audio} target="_blank" rel="noopener noreferrer">
                          {translations[language].listenToAudio}
                        </a>
                      </div>
                    )}
                    
                    {/* NEW BLOCKCHAIN STATUS BUTTON */}
                    <div style={{ marginTop: "0.5rem" }}>
                      <button
                        className="blockchain-status-btn"
                        onClick={() => checkBlockchainStatus(evidence.evidence_id)}
                        style={{
                          backgroundColor: "#10b981",
                          color: "white",
                          border: "none",
                          borderRadius: "4px",
                          padding: "0.25rem 0.5rem",
                          cursor: "pointer",
                          fontSize: "0.875rem"
                        }}
                      >
                        {translations[language].checkBlockchainStatus}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p>{translations[language].noEvidence}</p>
            )}
          </div>
        )}

        {/* Evidence Submission Form */}
        {selectedCase && assignedCases.find(c => c.case_id === selectedCase && c.status !== "completed") && (
          <form className="evidence-form" onSubmit={handleSubmit}>
            <h3>{translations[language].submitEvidence} {selectedCase}</h3>

            <div className="form-group">
              <label htmlFor="evidence_type">
                {translations[language].evidenceType}:
              </label>
              <input
                type="text"
                id="evidence_type"
                name="evidence_type"
                value={evidenceData.evidence_type}
                onChange={(e) => setEvidenceData({
                  ...evidenceData,
                  evidence_type: e.target.value
                })}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="description">
                {translations[language].description}:
              </label>
              <textarea
                id="description"
                name="description"
                value={evidenceData.description}
                onChange={(e) => setEvidenceData({
                  ...evidenceData,
                  description: e.target.value
                })}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="hash_value">
             More Info
              </label>
              <input
                type="text"
                id="hash_value"
                name="needed_more _data"
                value={evidenceData.hash_value}
                onChange={(e) => setEvidenceData({
                  ...evidenceData,
                  hash_value: e.target.value
                })}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="location">
                {translations[language].location}:
              </label>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <input
                  type="text"
                  id="location"
                  name="location"
                  value={evidenceData.location}
                  onChange={(e) => setEvidenceData({
                    ...evidenceData,
                    location: e.target.value
                  })}
                  placeholder="Click to get location"
                  style={{ flex: 1 }}
                  required
                />
                <button
                  type="button"
                  className="get-location-btn"
                  onClick={getLocationFromBrowser}
                  style={{ whiteSpace: "nowrap" }}
                >
                  Get Location
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="document">
                Document (Word, PDF, or Image):
              </label>
              <input
                type="file"
                id="document"
                name="document"
                accept=".pdf,.doc,.docx,image/*"
                onChange={(e) => setEvidenceData({
                  ...evidenceData,
                  document: e.target.files[0]
                })}

              />
            </div>

            <button type="submit" className="submit-btn">
              {translations[language].submit}
            </button>
          </form>
        )}

        {/* Message */}
        {message && (
          <div className={`message ${message.includes("success") ? "success" :
            message.includes("Submitting") ? "loading" : "error"
            }`}>
            {message}
          </div>
        )}

        {/* Confirmation Modal for Completed Cases */}
        {showConfirmModal && (
          <div className="modal-overlay">
            <div className="modal-content">
              <h3>{translations[language].confirmComplete}</h3>
              <label style={{ display: "flex", alignItems: "center", margin: "1rem 0" }}>
                <input
                  type="checkbox"
                  checked={confirmChecked}
                  onChange={e => setConfirmChecked(e.target.checked)}
                  style={{ marginRight: "0.5rem" }}
                />
                {translations[language].confirmCheckbox}
              </label>
              <div style={{ display: "flex", gap: "1rem" }}>
                <button
                  className="submit-btn"
                  disabled={!confirmChecked}
                  onClick={async () => {
                    await updateAssignmentStatus(confirmAssignmentId, "completed");
                    setShowConfirmModal(false);
                    setConfirmChecked(false);
                  }}
                >
                  {translations[language].cancelBtn}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Share Evidence Modal */}
        {shareModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content">
              <h3>Select Evidence to Share</h3>
              {evidenceToShare.length > 0 ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const token = localStorage.getItem("token");
                    try {
                      for (const evidence of evidenceToShare.filter(ev => selectedEvidenceIds.includes(ev.evidence_id))) {
                        await axios.post(
                          "http://localhost:8000/forensic/share-evidence/",
                          {
                            evidence_id: evidence.evidence_id,
                            investigator_id: shareTargetInvestigator,
                            case_id: shareTargetCase,
                          },
                          { headers: { Authorization: `Bearer ${token}` } }
                        );
                      }
                      setMessage("Evidence shared successfully!");
                      setShareModalOpen(false);
                    } catch (err) {
                      setMessage("Failed to share evidence.");
                    }
                  }}
                >
                  <ul>
                    {evidenceToShare.map((ev) => (
                      <li key={ev.evidence_id}>
                        <label>
                          <input
                            type="checkbox"
                            checked={selectedEvidenceIds.includes(ev.evidence_id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedEvidenceIds([...selectedEvidenceIds, ev.evidence_id]);
                              } else {
                                setSelectedEvidenceIds(selectedEvidenceIds.filter(id => id !== ev.evidence_id));
                              }
                            }}
                          />
                          {ev.evidence_type} - {ev.description}
                        </label>
                      </li>
                    ))}
                  </ul>
                  <button type="submit" className="submit-btn">Share Selected</button>
                  <button type="button" className="cancel-btn" onClick={() => setShareModalOpen(false)} style={{ marginLeft: "1rem" }}>Cancel</button>
                </form>
              ) : (
                <p>No evidence available for this case.</p>
              )}
            </div>
          </div>
        )}

        {/* NEW BLOCKCHAIN UPLOAD MODAL */}
        {blockchainUploadModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content" style={{ maxWidth: "500px" }}>
              <h3>{translations[language].uploadEvidenceToBlockchain}</h3>
              
              {blockchainUploadStatus && (
                <div className={`message ${blockchainUploadStatus.includes("success") ? "success" : 
                  blockchainUploadStatus.includes("Uploading") ? "loading" : "error"}`}>
                  {blockchainUploadStatus}
                </div>
              )}
              
              <form onSubmit={handleBlockchainUpload}>
                <div className="form-group">
                  <label htmlFor="blockchain_case_id">Case ID:</label>
                  <select
                    id="blockchain_case_id"
                    value={blockchainEvidenceData.case_id}
                    onChange={(e) => setBlockchainEvidenceData({
                      ...blockchainEvidenceData,
                      case_id: e.target.value
                    })}
                    required
                    style={{ width: "100%", padding: "0.5rem", marginBottom: "1rem" }}
                  >
                    <option value="">Select a case</option>
                    {assignedCases.map((caseItem) => (
                      <option key={caseItem.case_id} value={caseItem.case_id}>
                        Case #{caseItem.case_number} - {caseItem.case_detail || caseItem.case?.case_detail}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="blockchain_evidence_type">
                    {translations[language].evidenceType}:
                  </label>
                  <input
                    type="text"
                    id="blockchain_evidence_type"
                    value={blockchainEvidenceData.evidence_type}
                    onChange={(e) => setBlockchainEvidenceData({
                      ...blockchainEvidenceData,
                      evidence_type: e.target.value
                    })}
                    required
                    style={{ width: "100%", padding: "0.5rem", marginBottom: "1rem" }}
                    placeholder="e.g., Video Evidence, Digital Forensics"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="blockchain_description">
                    {translations[language].description}:
                  </label>
                  <textarea
                    id="blockchain_description"
                    value={blockchainEvidenceData.description}
                    onChange={(e) => setBlockchainEvidenceData({
                      ...blockchainEvidenceData,
                      description: e.target.value
                    })}
                    required
                    style={{ width: "100%", padding: "0.5rem", marginBottom: "1rem", height: "80px" }}
                    placeholder="Detailed description of the evidence"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="blockchain_video">
                    {translations[language].videoFile}:
                  </label>
                  <input
                    type="file"
                    id="blockchain_video"
                    accept="video/*,audio/*,.pdf,.doc,.docx,image/*"
                    onChange={(e) => setBlockchainEvidenceData({
                      ...blockchainEvidenceData,
                      video: e.target.files[0]
                    })}
                    required
                    style={{ width: "100%", padding: "0.5rem", marginBottom: "1rem" }}
                  />
                  <small style={{ color: "#666", fontSize: "0.875rem" }}>
                    {translations[language].selectVideoFile}
                  </small>
                </div>

                <div style={{ display: "flex", gap: "1rem", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={() => {
                      setBlockchainUploadModalOpen(false);
                      setBlockchainUploadStatus("");
                      setBlockchainEvidenceData({
                        case_id: "",
                        evidence_type: "",
                        description: "",
                        video: null,
                      });
                    }}
                    style={{
                      backgroundColor: "#6b7280",
                      color: "white",
                      border: "none",
                      borderRadius: "4px",
                      padding: "0.5rem 1rem",
                      cursor: "pointer"
                    }}
                  >
                    {translations[language].cancelBtn}
                  </button>
                  <button
                    type="submit"
                    className="submit-btn"
                    disabled={blockchainUploadStatus.includes("Uploading")}
                    style={{
                      backgroundColor: "#8b5cf6",
                      color: "white",
                      border: "none",
                      borderRadius: "4px",
                      padding: "0.5rem 1rem",
                      cursor: blockchainUploadStatus.includes("Uploading") ? "not-allowed" : "pointer",
                      opacity: blockchainUploadStatus.includes("Uploading") ? 0.6 : 1
                    }}
                  >
                    {blockchainUploadStatus.includes("Uploading") ? "Uploading..." : translations[language].uploadToBlockchain}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* NEW BLOCKCHAIN STATUS MODAL */}
        {blockchainStatusModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content" style={{ maxWidth: "600px" }}>
              <h3>{translations[language].blockchainStatus}</h3>
              
              {blockchainStatus ? (
                <div style={{ padding: "1rem" }}>
                  <div style={{ marginBottom: "1rem" }}>
                    <strong>Evidence ID:</strong> {blockchainStatus.evidence_id}
                  </div>
                  
                  {blockchainStatus.blockchain_record ? (
                    <div>
                      <h4 style={{ color: "#10b981", marginBottom: "0.5rem" }}>✅ On Blockchain</h4>
                      <div style={{ backgroundColor: "#f0f9ff", padding: "1rem", borderRadius: "6px", marginBottom: "1rem" }}>
                        <p><strong>IPFS Hash:</strong> 
                          <code style={{ backgroundColor: "#e5e7eb", padding: "0.25rem", borderRadius: "3px", marginLeft: "0.5rem" }}>
                            {blockchainStatus.blockchain_record.ipfs_hash}
                          </code>
                        </p>
                        <p><strong>Blockchain Status:</strong> 
                          <span style={{ 
                            color: blockchainStatus.blockchain_record.blockchain_status === "confirmed" ? "#10b981" : "#f59e0b",
                            fontWeight: "bold",
                            marginLeft: "0.5rem"
                          }}>
                            {blockchainStatus.blockchain_record.blockchain_status}
                          </span>
                        </p>
                        <p><strong>Transaction Hash:</strong> 
                          <code style={{ backgroundColor: "#e5e7eb", padding: "0.25rem", borderRadius: "3px", marginLeft: "0.5rem" }}>
                            {blockchainStatus.blockchain_record.blockchain_tx_hash || "Processing..."}
                          </code>
                        </p>
                        <p><strong>Uploaded At:</strong> {new Date(blockchainStatus.blockchain_record.created_at).toLocaleString()}</p>
                        
                        {blockchainStatus.blockchain_record.blockchain_url && (
                          <p>
                            <strong>View on Blockchain:</strong>
                            <a 
                              href={blockchainStatus.blockchain_record.blockchain_url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              style={{ 
                                color: "#3b82f6", 
                                textDecoration: "none", 
                                marginLeft: "0.5rem" 
                              }}
                            >
                              🔗 View Transaction
                            </a>
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <h4 style={{ color: "#f59e0b", marginBottom: "0.5rem" }}>⏳ Not on Blockchain</h4>
                      <div style={{ backgroundColor: "#fffbeb", padding: "1rem", borderRadius: "6px", marginBottom: "1rem" }}>
                        <p>This evidence has not been uploaded to the blockchain yet.</p>
                        <p>Use the "Upload to Blockchain" feature to secure this evidence.</p>
                      </div>
                    </div>
                  )}
                  
                  <div style={{ backgroundColor: "#f9fafb", padding: "1rem", borderRadius: "6px" }}>
                    <h4 style={{ marginBottom: "0.5rem" }}>Evidence Details:</h4>
                    <p><strong>Type:</strong> {blockchainStatus.evidence_type}</p>
                    <p><strong>Description:</strong> {blockchainStatus.description}</p>
                    <p><strong>Location:</strong> {blockchainStatus.location}</p>
                    <p><strong>Created:</strong> {new Date(blockchainStatus.created_at).toLocaleString()}</p>
                  </div>
                </div>
              ) : (
                <div style={{ padding: "1rem" }}>
                  <p>Loading blockchain status...</p>
                </div>
              )}
              
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "1rem" }}>
                <button
                  className="cancel-btn"
                  onClick={() => {
                    setBlockchainStatusModalOpen(false);
                    setBlockchainStatus(null);
                  }}
                  style={{
                    backgroundColor: "#6b7280",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    padding: "0.5rem 1rem",
                    cursor: "pointer"
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ...existing modals... */}

      </main>
    </div>
  );
}
