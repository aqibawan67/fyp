import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import "./investigator.css";
import { FaUserCircle } from "react-icons/fa";
import api from "../api"; // <-- import your axios instance

// Simple Error Boundary
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return <div className="error-boundary">Something went wrong: {this.state.error?.message}</div>;
    }
    return this.props.children;
  }
}
// Add this component inside Investigator function
const ImageModal = ({ url, onClose }) => {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <span className="modal-close" onClick={onClose}>&times;</span>
        <img src={url} alt="Evidence" />
      </div>
    </div>
  );
};

export default function Investigator() {
  const { user, logout, loading } = useContext(AuthContext);
  const { language, toggleLanguage } = useLanguage();
  const [assignedCases, setAssignedCases] = useState([]);
  const [selectedCase, setSelectedCase] = useState("");
  const [evidenceList, setEvidenceList] = useState([]);
  const [activeTab, setActiveTab] = useState("new"); // "new", "evidence", "requested"
  const [profileData, setProfileData] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [requestStatus, setRequestStatus] = useState({});
  const [requestedEvidence, setRequestedEvidence] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [forensicEvidence, setForensicEvidence] = useState([]);
  const [modalImage, setModalImage] = useState(null);
  const [availableProsecutors, setAvailableProsecutors] = useState([]);
  const [selectedProsecutor, setSelectedProsecutor] = useState(null);
  const [assignmentType, setAssignmentType] = useState("automatic"); // "automatic" or "manual"
  const [investigationSummary, setInvestigationSummary] = useState("");
  const [evidenceSummary, setEvidenceSummary] = useState("");
  const [assignmentLoading, setAssignmentLoading] = useState(false);
  const [assignmentResult, setAssignmentResult] = useState(null);
  const [prosecutorFeedback, setProsecutorFeedback] = useState([]);
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [resubmissionData, setResubmissionData] = useState({
    investigation_summary: '',
    evidence_summary: '',
    improvements_made: ''
  });
  const [acceptedCases, setAcceptedCases] = useState([]);
  // Add this state variable near your other state declarations (around line 30):
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  // Complete translations object
  const translations = {
    en: {
      evidenceCount: "Evidence Count",
      forensicEvidence: "Forensic Evidence",
      case_detail: "Case Details",  
      noEvidenceFound: "No evidence found for this case.",
      noForensicEvidence: "No forensic evidence shared for this case.",
      noRequestedEvidence: "No requested evidence yet.",
      case: "Case",
      status: "Status",
      investigatorDashboard: "Investigator Dashboard",
      welcome: "Welcome, investigator. Below are your assigned cases:",
      assignedNewCases: "Assigned/New Cases",
      casesWithEvidence: "Cases with Evidence",
      requestedEvidence: "Requested Evidence",
      requestEvidence: "Request Forensic Evidence",
      forensicEvidence: "Forensic Evidence",
      logout: "Logout",
      selectCase: "Select",
      noCases: "No cases assigned to you.",
      viewEvidence: "View Evidence",
      submit: "Submit",
      refreshEvidence: "Refresh Evidence",
      uploading: "Uploading...",
      uploadEvidence: "Upload Evidence",
      noEvidenceFound: "No evidence found for this case.",
      noForensicEvidence: "No forensic evidence shared for this case.",
      noRequestedEvidence: "No requested evidence yet.",
      details: "Details:",
      date: "Date:",
      firNo: "Fir no:",
      city: "City:",
      town: "Town:",
      policeStation: "Police Station:",
      requested: "Requested",
      evidenceType: "Type:",
      evidenceDescription: "Description:",
      image: "Image:",
      video: "View Video",
      audio: "Listen to Audio",
      complainerName: "Complainer Name",
      complainerDetail: "Complainer Detail",
      accusedName: "Accused Name",
      accusedDetail: "Accused Detail",
      description: "Description",
      assignCases: "Assign Cases",
      viewEvidence: "View Evidence",
      welcomeMessage: "Welcome to the Investigator Dashboard",
      assignToProsecutor: "Assign to Prosecutor",
      automaticAssignment: "Automatic Assignment",
      manualAssignment: "Manual Assignment", 
      selectProsecutor: "Select Prosecutor",
      investigationSummary: "Investigation Summary",
      evidenceSummary: "Evidence Summary",
      assignCase: "Assign Case",
      assigning: "Assigning...",
      prosecutorLocation: "Location",
      workload: "Workload",
      available: "Available",
      atCapacity: "At Capacity",
      exactMatch: "Exact Match",
      cityMatch: "City Match",
      nearby: "Nearby",
      autoSuggested: "Auto Suggested",
      assignmentSuccess: "Case assigned successfully!",
      assignmentFailed: "Failed to assign case.",
      loadingProsecutors: "Loading prosecutors...",
      noProsecutorsAvailable: "No prosecutors available.",
      pleaseSelectCase: "Please select a case first.",
      prosecutorFeedback: "Prosecutor Feedback",
      rejectedCases: "Rejected Cases",
      improvementNeeded: "Need Improvement",
      resubmitCase: "Resubmit Case",
      improvementsMade: "Improvements Made",
      prosecutorComments: "Prosecutor Comments",
      rejectionReason: "Rejection Reason",
      improvementSuggestions: "Improvement Suggestions",
      resubmitting: "Resubmitting...",
      resubmissionSuccess: "Case resubmitted successfully!",
      resubmissionFailed: "Failed to resubmit case.",
      viewFeedback: "View Feedback",
      actionsRequired: "Actions Required",
      acceptedCases: "Accepted Cases",
      acceptedByProsecutor: "Accepted by Prosecutor",
      prosecutorDetails: "Prosecutor Details",
      acceptedAt: "Accepted At",
      readyForTrial: "Ready for Trial",
      sentToJudge: "Sent to Judge",
    },
    ur: {
      case: "کیس",
      status: "حیثیت",
      noEvidenceFound: "اس کیس کے لیے کوئی ثبوت نہیں ملا۔",
      noForensicEvidence: "اس کیس کے لیے کوئی فارینزک ثبوت شیئر نہیں کیا گیا۔",
      noRequestedEvidence: "ابھی تک کوئی درخواست کردہ ثبوت نہیں۔",
      case_detail: "کیس کی تفصیلات",
      evidenceCount: "ثبوت کی تعداد",
      forensicEvidence: "فارینزک ثبوت",
      welcomeMessage: "انویسٹی گیٹر ڈیش بورڈ میں خوش آمدید",
      viewEvidence: "ثبوت دیکھیں",
      investigatorDashboard: "انویسٹی گیٹر ڈیش بورڈ",
      welcome: "خوش آمدید، انویسٹی گیٹر۔ نیچے آپ کے تفویض کردہ کیسز ہیں:",
      assignedNewCases: "تفویض کردہ/نئے کیسز",
      casesWithEvidence: "ثبوت والے کیسز",
      requestedEvidence: "درخواست کردہ ثبوت",
      requestEvidence: "فورینزک سے ثبوت کی درخواست کریں",
      forensicEvidence: "فارینزک ثبوت",
      logout: "لاگ آوٹ",
      selectCase: "منتخب کریں",
      noCases: "آپ کو کوئی کیس تفویض نہیں کیا گیا۔",
      viewEvidence: "ثبوت دیکھیں",
      submit: "جمع کروائیں",
      refreshEvidence: "ثبوت ریفریش کریں",
      uploading: "اپلوڈ ہو رہا ہے...",
      uploadEvidence: "ثبوت اپلوڈ کریں",
      noEvidenceFound: "اس کیس کے لیے کوئی ثبوت نہیں ملا۔",
      noForensicEvidence: "اس کیس کے لیے کوئی فارینزک ثبوت شیئر نہیں کیا گیا۔",
      noRequestedEvidence: "ابھی تک کوئی درخواست کردہ ثبوت نہیں۔",
      details: "تفصیلات:",
      date: "تاریخ:",
      firNo: "ایف آئی آر نمبر:",
      city: "شہر:",
      town: "ٹاؤن:",
      policeStation: "پولیس اسٹیشن:",
      requested: "درخواست کی گئی",
      evidenceType: "قسم:",
      evidenceDescription: "تفصیل:",
      image: "تصویر:",
      video: "ویڈیو دیکھیں",
      audio: "آڈیو سنیں",
      complainerName: "شکایت کنندہ کا نام",
      complainerDetail: "شکایت کنندہ کی تفصیل",
      accusedName: "ملزم کا نام",
      accusedDetail: "ملزم کی تفصیل",
      description: "تفصیل",
      assignToProsecutor: "پراسیکیوٹر کو تفویض کریں",
      automaticAssignment: "خودکار تفویض",
      manualAssignment: "دستی تفویض",
      selectProsecutor: "پراسیکیوٹر منتخب کریں", 
      investigationSummary: "تحقیق کا خلاصہ",
      evidenceSummary: "ثبوت کا خلاصہ",
      assignCase: "کیس تفویض کریں",
      assigning: "تفویض کر رہے ہیں...",
      prosecutorLocation: "مقام",
      workload: "کام کا بوجھ",
      available: "دستیاب",
      atCapacity: "صلاحیت پر",
      exactMatch: "بالکل میچ",
      cityMatch: "شہر میچ",
      nearby: "قریبی",
      autoSuggested: "خودکار تجویز",
      assignmentSuccess: "کیس کامیابی سے تفویض ہوا!",
      assignmentFailed: "کیس تفویض کرنے میں ناکام۔",
      loadingProsecutors: "پراسیکیوٹرز لوڈ ہو رہے ہیں...",
      noProsecutorsAvailable: "کوئی پراسیکیوٹر دستیاب نہیں۔",
      pleaseSelectCase: "پہلے کوئی کیس منتخب کریں۔",
      prosecutorFeedback: "پراسیکیوٹر کی رائے",
      rejectedCases: "مسترد شدہ کیسز",
      improvementNeeded: "بہتری درکار",
      resubmitCase: "کیس دوبارہ جمع کریں",
      improvementsMade: "کی گئی بہتریاں",
      prosecutorComments: "پراسیکیوٹر کے تبصرے",
      rejectionReason: "مسترد کرنے کی وجہ",
      improvementSuggestions: "بہتری کی تجاویز",
      resubmitting: "دوبارہ جمع کر رہے ہیں...",
      resubmissionSuccess: "کیس کامیابی سے دوبارہ جمع ہوا!",
      resubmissionFailed: "کیس دوبارہ جمع کرنے میں ناکام۔",
      viewFeedback: "رائے دیکھیں",
      actionsRequired: "مطلوبہ اقدامات",
      acceptedCases: "منظور شدہ کیسز",
      acceptedByProsecutor: "پراسیکیوٹر کی طرف سے منظور",
      prosecutorDetails: "پراسیکیوٹر کی تفصیلات",
      acceptedAt: "منظوری کی تاریخ",
      readyForTrial: "ٹرائل کے لیے تیار",
      sentToJudge: "جج کو بھیج دیا گیا",
    },
  };
  // Check if the base URL is set correctly
  // Fetch assigned cases
  useEffect(() => {
    const fetchAssignedCases = async () => {
      if (!user?.token) return;

      try {
        const res = await api.get("/investigator/assign-cases/", {
          headers: { Authorization: `Bearer ${user?.token}` },
        });
        
        // Get all cases from the response
        let allCases = [];
        if (res.data && typeof res.data === "object") {
          const userId = user?.id || user?.user_id || user?.username;
          let userCases = null;
          for (const key in res.data) {
            if (
              key === userId ||
              res.data[key]?.user_details?.id === userId ||
              res.data[key]?.user_details?.username === userId
            ) {
              userCases = res.data[key]?.assigned_cases || [];
              break;
            }
          }
          allCases = userCases || [];
        }

        // Separate cases by status
        const pendingCases = allCases.filter(
          caseItem => !['accepted_by_prosecutor', 'sent_to_judge', 'completed'].includes(caseItem.status)
        );
        
        const acceptedCasesList = allCases.filter(
          caseItem => ['accepted_by_prosecutor', 'sent_to_judge'].includes(caseItem.status)
        );
        
        console.log('All cases:', allCases); // Debug log
        console.log('Pending cases:', pendingCases); // Debug log
        console.log('Accepted cases:', acceptedCasesList); // Debug log
        
        setAssignedCases(Array.isArray(pendingCases) ? pendingCases : []);
        setAcceptedCases(Array.isArray(acceptedCasesList) ? acceptedCasesList : []);
        setError("");
      } catch (err) {
        console.error('Error fetching cases:', err);
        setAssignedCases([]);
        setAcceptedCases([]);
        setError("Failed to fetch assigned cases.");
      }
    };

    if (user) fetchAssignedCases();
  }, [user]);

  // Fetch evidence for selected case
  useEffect(() => {
    async function fetchEvidence() {
      if (!selectedCase) return;
      try {
        const res = await api.get(`/investigator/evidence/${selectedCase}/`, {
          headers: { Authorization: `Bearer ${user?.token}` },
        });
        setEvidenceList(res.data);
        setError("");
      } catch (err) {
        setEvidenceList([]);
        setError("Failed to fetch evidence for this case.");
      }
    }
    fetchEvidence();
  }, [selectedCase, user]);

  // Fetch requested evidence for "requested" tab
  useEffect(() => {
    async function fetchRequestedEvidence() {
      try {
        const res = await api.get(`/investigator/request/${selectedCase || ""}`, {
          headers: { Authorization: `Bearer ${user?.token}` },
        });
        console.log("Requested evidence response:", res.data);
        setRequestedEvidence(Array.isArray(res.data) ? res.data : []);
        setError("");
      } catch (err) {
        setRequestedEvidence([]);
        setError("Failed to fetch requested evidence.");
      }
    }
    if (activeTab === "requested") fetchRequestedEvidence();
  }, [activeTab, user, selectedCase]);
const [selectedCaseDetails, setSelectedCaseDetails] = useState(null);

  // Handle case selection
  const handleCaseSelection = (caseId, caseNumber, caseDetail) => {
    setSelectedCase(caseId);
    setSelectedCaseDetails({
      id: caseId,
      case_number: caseNumber,
      case_detail: caseDetail
    });
    setActiveTab("evidence");
    setError("");
  };

  // Handle request evidence
  const handleRequestEvidence = async (caseId) => {
    try {
      await api.post(
        "/investigator/request/",
        { case_id: caseId, investigator_id: user?.username },
        { headers: { Authorization: `Bearer ${user?.token}` } }
      );
      setRequestStatus((prev) => ({ ...prev, [caseId]: "pending" }));
    } catch (err) {
      // handle error
    }
  };

  // Handle evidence upload
  const handleEvidenceUpload = async (formData) => {
    setUploading(true);
    setError("");
    try {
      const res = await api.post(
        "/investigator/evidence/upload/",
        formData,
        {
          headers: {
            Authorization: `Bearer ${user?.token}`,

          },
        }
      );

      setMessage(res.data.message || "Evidence uploaded!");
      setUploading(false);
      // Optionally refresh evidence list
    } catch (err) {
      setUploading(false);
      setError("Failed to upload evidence.");
    }
  };

  // Example upload form (expand as needed)
  const EvidenceUploadForm = () => {
    const [file, setFile] = useState(null);
    const [description, setDescription] = useState("");
    const [complainerName, setComplainerName] = useState("");
    const [complainerDetail, setComplainerDetail] = useState("");
    const [accusedName, setAccusedName] = useState("");
    const [accusedDetail, setAccusedDetail] = useState("");
    const [uploadedby, setUploadedBy] = useState(user?.username || "aqib awan");

    const handleSubmit = (e) => {
      e.preventDefault();
      if (!selectedCase) {
        setError("No case selected.");
        return;
      }
      const formData = new FormData();
      formData.append("case_id", selectedCase);
      formData.append("uploaded_by", uploadedby);
      formData.append("description", description);
      formData.append("complainer_name", complainerName);
      formData.append("complainer_detail", complainerDetail);
      formData.append("accused_name", accusedName);
      formData.append("accused_detail", accusedDetail);
      if (file) formData.append("document", file);
      handleEvidenceUpload(formData);
    };

    return (
      <form className="evidence-upload-form" onSubmit={handleSubmit}>
        <input type="text" placeholder="Complainer Name" value={complainerName} onChange={e => setComplainerName(e.target.value)} required />
        <textarea placeholder="Complainer Detail" value={complainerDetail} onChange={e => setComplainerDetail(e.target.value)} required />
        <input type="text" placeholder="Accused Name" value={accusedName} onChange={e => setAccusedName(e.target.value)} required />
        <textarea placeholder="Accused Detail" value={accusedDetail} onChange={e => setAccusedDetail(e.target.value)} required />
        <textarea placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} required />
        <input type="file" onChange={e => setFile(e.target.files[0])} />
        <button type="submit" disabled={uploading}>
          {uploading ? translations[language].uploading : translations[language].uploadEvidence}
        </button>      </form>
    );
  };

  // Fetch all requests for this investigator on mount


  const checkRequestStatus = async (caseId) => {
    try {
      const res = await api.get(
        `/investigator/request/status/?case_id=${caseId}&investigator_id=${user?.username}`,
        { headers: { Authorization: `Bearer ${user?.token}` } }
      );
      return res.data.requested === 1;
    } catch (err) {
      return false;
    }
  };
  const handleTabChange = (tab) => {

    setActiveTab(tab);
  };


  // Check request status for all assigned cases
  useEffect(() => {
    fetchAllRequestStatuses();
    // eslint-disable-next-line
  }, [assignedCases, user]);


  const fetchAllRequestStatuses = async () => {
    const statusMap = {};
    for (const caseItem of assignedCases) {
      const isRequested = await checkRequestStatus(caseItem.case_id);
      if (isRequested) {
        statusMap[caseItem.case_id] = "pending";
      }
    }
    setRequestStatus(statusMap);
  };

  const fetchForensicEvidence = async (caseId = null) => {
    try {
      if (!user?.token) {
        setError("Authentication token is missing");
        return;
      }

      // Use ID instead of username - this matches your database format
      // You tested with "685bd4590e52ac749bb31da9" and it worked
      const investigatorId = user?.id || user?.user_id || "685bd4590e52ac749bb31da9";

      let url = `/investigator/forensic-evidence/shared/?investigator_id=${investigatorId}`;
      if (caseId) {
        url += `&case_id=${caseId}`;
      }


      const res = await api.get(url, {
        headers: { Authorization: `Bearer ${user?.token}` },
      });


      if (Array.isArray(res.data) && res.data.length > 0) {
        setForensicEvidence(res.data);
        // Only set selectedCase if caseId wasn't provided (null)
        if (!caseId && res.data[0]?.case_id) {
          setSelectedCase(res.data[0].case_id);
        }
      } else {
        setForensicEvidence([]);
      }

      setError("");
    } catch (err) {
      setForensicEvidence([]);
      setError("Failed to fetch forensic evidence: " + (err.message || "Unknown error"));
    }
  };
  useEffect(() => {

    fetchForensicEvidence(selectedCase);

  }, []);

  // Fetch available prosecutors for manual selection
  const fetchAvailableProsecutors = async (caseId = null) => {
    setAssignmentLoading(true);
    try {
      const url = caseId 
        ? `/investigator/assign-to-prosecutor/?case_id=${caseId}`
        : `/investigator/assign-to-prosecutor/`;
        
      const res = await api.get(url, {
        headers: { Authorization: `Bearer ${user?.token}` },
      });
      
      setAvailableProsecutors(res.data.prosecutors || []);
      
      // Set auto-suggested prosecutor if available
      if (res.data.auto_suggestion && assignmentType === "automatic") {
        setSelectedProsecutor(res.data.auto_suggestion);
      }
      
      setError("");
    } catch (err) {
      setAvailableProsecutors([]);
      setError("Failed to fetch available prosecutors.");
    } finally {
      setAssignmentLoading(false);
    }
  };

  // Handle prosecutor assignment
  const handleAssignToProsecutor = async () => {
    if (!selectedCase) {
      setError(translations[language].pleaseSelectCase);
      return;
    }

    if (!investigationSummary.trim()) {
      setError("Investigation summary is required.");
      return;
    }

    if (assignmentType === "manual" && !selectedProsecutor) {
      setError("Please select a prosecutor for manual assignment.");
      return;
    }

    setAssignmentLoading(true);
    setError("");
    setAssignmentResult(null);

    try {
      const assignmentData = {
        case_id: selectedCase,
        assignment_type: assignmentType,
        investigation_summary: investigationSummary,
        evidence_summary: evidenceSummary,
      };

      if (assignmentType === "manual" && selectedProsecutor) {
        assignmentData.prosecutor_id = selectedProsecutor.id;
      }

      const res = await api.post("/investigator/assign-to-prosecutor/", assignmentData, {
        headers: { Authorization: `Bearer ${user?.token}` },
      });

      setAssignmentResult(res.data);
      setMessage(translations[language].assignmentSuccess);
      
      // Clear form
      setInvestigationSummary("");
      setEvidenceSummary("");
      setSelectedProsecutor(null);
      
    } catch (err) {
      setError(err.response?.data?.error || translations[language].assignmentFailed);
    } finally {
      setAssignmentLoading(false);
    }
  };

  // Add this component for the prosecutor assignment form
  const ProsecutorAssignmentForm = () => {
    // Move these states inside the component to prevent re-rendering issues
    const [localInvestigationSummary, setLocalInvestigationSummary] = useState(investigationSummary);
    const [localEvidenceSummary, setLocalEvidenceSummary] = useState(evidenceSummary);
    const [localAssignmentType, setLocalAssignmentType] = useState(assignmentType);

    // Update parent state when local state changes (debounced)
    useEffect(() => {
      const timer = setTimeout(() => {
        setInvestigationSummary(localInvestigationSummary);
      }, 300);
      return () => clearTimeout(timer);
    }, [localInvestigationSummary]);

    useEffect(() => {
      const timer = setTimeout(() => {
        setEvidenceSummary(localEvidenceSummary);
      }, 300);
      return () => clearTimeout(timer);
    }, [localEvidenceSummary]);

    // Handle assignment type change
    const handleAssignmentTypeChange = (type) => {
      setLocalAssignmentType(type);
      setAssignmentType(type);
      setSelectedProsecutor(null);
      
      if (selectedCase) {
        fetchAvailableProsecutors(selectedCase);
      }
    };

    // Handle prosecutor selection with proper event handling
    const handleProsecutorSelection = (prosecutor) => {
      console.log('Prosecutor selected:', prosecutor); // Debug log
      setSelectedProsecutor(prosecutor);
    };

    return (
      <div className="prosecutor-assignment-form">
        <div className="assignment-type-selector">
          <label className="radio-label">
            <input
              type="radio"
              name="assignmentType"
              value="automatic"
              checked={localAssignmentType === "automatic"}
              onChange={() => handleAssignmentTypeChange("automatic")}
            />
            <span className="radio-text">{translations[language].automaticAssignment}</span>
          </label>
          <label className="radio-label">
            <input
              type="radio"
              name="assignmentType"
              value="manual"
              checked={localAssignmentType === "manual"}
              onChange={() => handleAssignmentTypeChange("manual")}
            />
            <span className="radio-text">{translations[language].manualAssignment}</span>
          </label>
        </div>

        <div className="form-group">
          <label>{translations[language].investigationSummary} *</label>
          <textarea
            value={localInvestigationSummary}
            onChange={(e) => setLocalInvestigationSummary(e.target.value)}
            placeholder="Enter investigation summary..."
            rows={4}
            required
            className="investigation-textarea"
          />
        </div>

        <div className="form-group">
          <label>{translations[language].evidenceSummary}</label>
          <textarea
            value={localEvidenceSummary}
            onChange={(e) => setLocalEvidenceSummary(e.target.value)}
            placeholder="Enter evidence summary (optional)..."
            rows={3}
            className="evidence-textarea"
          />
        </div>

        {localAssignmentType === "manual" && (
          <div className="prosecutor-selection">
            <h4>{translations[language].selectProsecutor}</h4>
            {assignmentLoading ? (
              <div className="loading">{translations[language].loadingProsecutors}</div>
            ) : availableProsecutors.length > 0 ? (
              <div className="prosecutors-grid">
                {availableProsecutors.map((prosecutor) => (
                  <div
                    key={prosecutor.id}
                    className={`prosecutor-card ${selectedProsecutor?.id === prosecutor.id ? 'selected' : ''} ${prosecutor.location_match === 'exact' ? 'exact-match' : ''}`}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleProsecutorSelection(prosecutor);
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="prosecutor-header">
                      <h5>{prosecutor.username}</h5>
                      <span className={`availability-badge ${prosecutor.availability?.is_available ? 'available' : 'busy'}`}>
                        {prosecutor.availability?.is_available ? translations[language].available : translations[language].atCapacity}
                      </span>
                    </div>
                    
                    <div className="prosecutor-info">
                      <p><strong>{translations[language].prosecutorLocation}:</strong> {prosecutor.location?.city || 'N/A'}/{prosecutor.location?.towns ? prosecutor.location.towns.join(', ') : 'N/A'}</p>
                      <p><strong>Email:</strong> {prosecutor.email}</p>
                      <p><strong>CNIC:</strong> {prosecutor.cnic || 'N/A'}</p>
                    </div>

                    <div className="workload-info">
                      <p><strong>{translations[language].workload}:</strong> {prosecutor.workload?.pending_cases || 0}/{prosecutor.workload?.max_capacity || 10} cases ({prosecutor.workload?.percentage || 0}%)</p>
                      <div className="workload-bar">
                        <div 
                          className="workload-fill" 
                          style={{ width: `${prosecutor.workload?.percentage || 0}%` }}
                        ></div>
                      </div>
                    </div>

                    <div className="location-match">
                      {prosecutor.location_match === 'exact' && (
                        <span className="match-badge exact">{translations[language].exactMatch}</span>
                      )}
                      {prosecutor.location_match === 'city_only' && (
                        <span className="match-badge city">{translations[language].cityMatch}</span>
                      )}
                      {prosecutor.location_match === 'nearby' && (
                        <span className="match-badge nearby">{translations[language].nearby}</span>
                      )}
                    </div>

                    {selectedProsecutor?.id === prosecutor.id && (
                      <div className="selected-indicator">
                        <span className="checkmark">✓ Selected</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="no-prosecutors">{translations[language].noProsecutorsAvailable}</div>
            )}
          </div>
        )}

        {localAssignmentType === "automatic" && availableProsecutors.length > 0 && (
          <div className="auto-suggestion">
            <h4>{translations[language].autoSuggested}:</h4>
            {availableProsecutors[0] && (
              <div className="prosecutor-card suggested">
                <div className="prosecutor-header">
                  <h5>{availableProsecutors[0].username}</h5>
                  <span className="availability-badge available">{translations[language].available}</span>
                </div>
                <div className="prosecutor-info">
                  <p><strong>{translations[language].prosecutorLocation}:</strong> {availableProsecutors[0].location?.city || 'N/A'}/{availableProsecutors[0].location?.towns ? availableProsecutors[0].location.towns.join(', ') : 'N/A'}</p>
                  <p><strong>Email:</strong> {availableProsecutors[0].email}</p>
                  <p><strong>{translations[language].workload}:</strong> {availableProsecutors[0].workload?.pending_cases || 0}/{availableProsecutors[0].workload?.max_capacity || 10} cases</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Debug info */}
        {localAssignmentType === "manual" && (
          <div className="debug-info" style={{ background: '#f0f0f0', padding: '10px', marginBottom: '10px', fontSize: '12px' }}>
            <p><strong> Info:</strong></p>
            <p>Assignment Type: {localAssignmentType}</p>
            <p>Selected Prosecutor: {selectedProsecutor ? selectedProsecutor.username : 'None'}</p>
            <p>Available Prosecutors: {availableProsecutors.length}</p>
          </div>
        )}

        <button
          className="assign-btn"
          onClick={handleAssignToProsecutor}
          disabled={assignmentLoading || !localInvestigationSummary.trim() || (localAssignmentType === "manual" && !selectedProsecutor)}
        >
          {assignmentLoading ? translations[language].assigning : translations[language].assignCase}
        </button>

        {assignmentResult && (
          <div className="assignment-result">
            <h4>Assignment Successful!</h4>
            <p><strong>Request ID:</strong> {assignmentResult.request_id}</p>
            <p><strong>Assigned to:</strong> {assignmentResult.assigned_prosecutor?.username}</p>
            <p><strong>Method:</strong> {assignmentResult.assignment_method?.replace('_', ' ')}</p>
            <p><strong>Status:</strong> {assignmentResult.status}</p>
          </div>
        )}
      </div>
    );
  };

  // Add this to your investigator.jsx file

  // Add functions to fetch feedback and handle resubmission
  const fetchProsecutorFeedback = async () => {
    try {
      const res = await api.get("/investigator/prosecutor-feedback/", {
        headers: { Authorization: `Bearer ${user?.token}` },
      });
      console.log("Prosecutor feedback response:", res.data);
      setProsecutorFeedback(res.data.feedback);
    } catch (err) {
      setError("Failed to fetch prosecutor feedback.");
    }
  };

  const handleResubmitCase = async (requestId) => {
    if (!resubmissionData.investigation_summary.trim()) {
      setError("Investigation summary is required for resubmission.");
      return;
    }

    setAssignmentLoading(true);
    try {
      const formData = new FormData();
      formData.append('request_id', requestId);
      formData.append('investigation_summary', resubmissionData.investigation_summary);
      formData.append('evidence_summary', resubmissionData.evidence_summary);
      formData.append('improvements_made', resubmissionData.improvements_made);

      const res = await api.post("/investigator/resubmit-case/", formData, {
        headers: { Authorization: `Bearer ${user?.token}` },
      });

      setMessage(translations[language].resubmissionSuccess);
      setSelectedFeedback(null);
      setResubmissionData({
        investigation_summary: '',
        evidence_summary: '',
        improvements_made: ''
      });
      
      // Refresh feedback list
      fetchProsecutorFeedback();
      
    } catch (err) {
      setError(err.response?.data?.error || translations[language].resubmissionFailed);
    } finally {
      setAssignmentLoading(false);
    }
  };

  // Replace your current return statement with this updated version:

  return (
    <ErrorBoundary>
      <div className="investigator-dashboard">
        {/* Navbar */}
        <nav className="dashboard-navbar">
          <div className="navbar-brand">
            <h1>EvidenceGuard</h1>
          </div>
          <div className="navbar-actions">
            <button onClick={toggleLanguage} className="language-toggle">
              {language === "en" ? "اردو" : "English"}
            </button>
            <div className="profile-dropdown-container">
              <button 
                className="profile-trigger"
                onClick={(e) => {
                  e.stopPropagation();
                  console.log('Profile clicked, current state:', showProfileDropdown); // Debug
                  setShowProfileDropdown(!showProfileDropdown);
                }}
              >
                <FaUserCircle className="profile-avatar" size={32} color="#3b82f6" />
                <span className="profile-name">{user?.username || "User"}</span>
                <span className={`dropdown-arrow ${showProfileDropdown ? 'open' : ''}`}>▼</span>
              </button>
              
              {showProfileDropdown && (
                <div className="profile-menu" onClick={(e) => e.stopPropagation()}>
                  <div className="profile-header">
                    <h4>{user?.username || "Investigator"}</h4>
                    <span className="role-badge">investigator</span>
                  </div>
                  <button
                    className="logout-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowProfileDropdown(false);
                      logout();
                    }}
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
            <h2>{translations[language].investigatorDashboard}</h2>
            <p className="welcome-text">{translations[language].welcome}</p>
          </header>

          {/* Tabs */}
          <div className="cases-tabs">
            <button
              className={activeTab === "new" ? "tab-btn active" : "tab-btn"}
              onClick={() => setActiveTab("new")}
            >
              {translations[language].assignedNewCases}
              {assignedCases.length > 0 && (
                <span className="case-count-badge">{assignedCases.length}</span>
              )}
            </button>
            <button
              className={activeTab === "accepted" ? "tab-btn active" : "tab-btn"}
              onClick={() => setActiveTab("accepted")}
            >
              {translations[language].acceptedCases}
              {acceptedCases.length > 0 && (
                <span className="case-count-badge accepted">{acceptedCases.length}</span>
              )}
            </button>
            <button
              className={activeTab === "evidence" ? "tab-btn active" : "tab-btn"}
              onClick={() => setActiveTab("evidence")}
              disabled={!selectedCase}
            >
              {translations[language].casesWithEvidence}
            </button>
            <button
              className={activeTab === "forensic" ? "tab-btn active" : "tab-btn"}
              onClick={() => handleTabChange("forensic")}
              disabled={!selectedCase}
            >
              {translations[language].forensicEvidence}
            </button>
            <button
              className={activeTab === "requested" ? "tab-btn active" : "tab-btn"}
              onClick={() => setActiveTab("requested")}
            >
              {translations[language].requestedEvidence}
            </button>
            <button
              className={activeTab === "assign" ? "tab-btn active" : "tab-btn"}
              onClick={() => {
                setActiveTab("assign");
                if (selectedCase) {
                  fetchAvailableProsecutors(selectedCase);
                }
              }}
              disabled={!selectedCase}
            >
              {translations[language].assignToProsecutor}
            </button>
            <button
              className={activeTab === "feedback" ? "tab-btn active" : "tab-btn"}
              onClick={() => {
                setActiveTab("feedback");
                fetchProsecutorFeedback();
              }}
            >
              {translations[language].prosecutorFeedback}
            </button>
          </div>

          {/* Dashboard Sections */}
          <div className="dashboard-sections">
            {/* Assigned/New Cases */}
            {activeTab === "new" && (
              <section className="cases-section new-cases">
                <div className="section-header">
                  <h3>{translations[language].assignedNewCases}</h3>
                </div>
                <div className="cases-grid">
                  {assignedCases.length > 0 ? (
                    assignedCases.map((caseItem) => (
                      <div key={caseItem.case_id} className="case-card new">
                        <div className="case-header">
                          <span className="case-id"><strong>Case #{caseItem.case_number}</strong></span>
                          <span className="case-assigned">
                            <strong>Fir no:</strong> {caseItem.fir}
                          </span>
                          <span className="case-date">
                            <strong>Date:</strong> {new Date(caseItem.date).toLocaleDateString()}
                          </span>
                          <span className="case-location">
                            {caseItem.case_location}
                          </span>
                          <span className="case-city">
                            <strong>City:</strong> {caseItem.city}
                          </span>
                          <span className="case-town">
                            <strong>Town:</strong> {caseItem.town}
                          </span>
                          <span className="case-zip">
                            <strong>Police Station:</strong> {caseItem.police_station}
                          </span>
                          <span className={`case-status ${caseItem.status}`}>{caseItem.status}</span>
                        </div>
                        <p className="case-detail"> <strong>Details:</strong> {caseItem.case_detail}</p>
                        <div className="case-actions">
                          <button
                            className="select-case-btn"
                            onClick={() => handleCaseSelection(caseItem.case_id, caseItem.case_number, caseItem.case_detail)}
                          >
                            {translations[language].selectCase}
                          </button>
                          <button
                            className="request-evidence-btn"
                            onClick={() => handleRequestEvidence(caseItem.case_id)}
                            disabled={requestStatus[caseItem.case_id] === "pending"}
                          >
                            {requestStatus[caseItem.case_id] === "pending"
                              ? translations[language].requestedEvidence
                              : translations[language].requestEvidence}
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="no-cases">{translations[language].noCases}</div>
                  )}
                </div>
              </section>
            )}

            {/* Accepted Cases */}
            {activeTab === "accepted" && (
              <section className="cases-section accepted-cases">
                <div className="section-header">
                  <h3>{translations[language].acceptedCases}</h3>
                  <div className="accepted-stats">
                    <span className="stat">Total: {acceptedCases.length}</span>
                    <span className="stat">
                      Accepted: {acceptedCases.filter(c => c.status === 'accepted_by_prosecutor').length}
                    </span>
                    <span className="stat">
                      With Judge: {acceptedCases.filter(c => c.status === 'sent_to_judge').length}
                    </span>
                  </div>
                </div>
                
                <div className="cases-grid">
                  {acceptedCases.length > 0 ? (
                    acceptedCases.map((caseItem) => (
                      <div key={caseItem.case_id} className={`case-card accepted ${caseItem.status}`}>
                        <div className="case-header">
                          <span className="case-id"><strong>Case #{caseItem.case_number}</strong></span>
                          <span className={`case-status ${caseItem.status}`}>
                            {caseItem.status === 'accepted_by_prosecutor' ? 
                              translations[language].acceptedByProsecutor : 
                              translations[language].sentToJudge
                            }
                          </span>
                        </div>
                        
                        <div className="case-info">
                          <p><strong>FIR:</strong> {caseItem.fir}</p>
                          <p><strong>Date:</strong> {new Date(caseItem.date).toLocaleDateString()}</p>
                          <p><strong>Location:</strong> {caseItem.case_location}</p>
                          <p><strong>City:</strong> {caseItem.city}</p>
                          <p><strong>Town:</strong> {caseItem.town}</p>
                          <p><strong>Police Station:</strong> {caseItem.police_station}</p>
                        </div>
                        
                        <p className="case-detail">
                          <strong>Details:</strong> {caseItem.case_detail}
                        </p>
                        
                        <div className="acceptance-info">
                          <div className={`status-indicator ${caseItem.status}`}>
                            <span className="status-icon">
                              {caseItem.status === 'accepted_by_prosecutor' ? '✓' : '⚖️'}
                            </span>
                            <span>
                              {caseItem.status === 'accepted_by_prosecutor' ? 
                                translations[language].readyForTrial : 
                                translations[language].sentToJudge
                              }
                            </span>
                          </div>
                          
                          {/* Show progress bar */}
                          <div className="progress-bar">
                            <div className="progress-step completed">Assigned</div>
                            <div className="progress-step completed">Sent to Prosecutor</div>
                            <div className="progress-step completed">Accepted</div>
                            <div className={`progress-step ${caseItem.status === 'sent_to_judge' ? 'completed' : ''}`}>
                              With Judge
                            </div>
                          </div>
                        </div>
                        
                        <div className="case-actions">
                         
                          
                          {caseItem.status === 'accepted_by_prosecutor' && (
                            <button className="view-status-btn" disabled>
                              Awaiting Trial
                            </button>
                          )}
                          
                          {caseItem.status === 'sent_to_judge' && (
                            <button className="view-status-btn" disabled>
                              In Court
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="no-cases">
                      <p>No cases have been accepted by prosecutor yet.</p>
                      <p>Cases will appear here once prosecutor accepts them.</p>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Evidence Tab */}
            {activeTab === "evidence" && selectedCase && (
              <section className="cases-section with-evidence">
                <div className="section-header">
                  <h3>
                    {translations[language].casesWithEvidence} #{selectedCaseDetails?.case_number || ""}
                  </h3>
                </div>
                <div className="cases-grid">
                  {evidenceList.length > 0 ? (
                    evidenceList.map((evidence) => (
                      <div key={evidence.evidence_id} className="evidence-card">
                        <div>
                          <strong>{translations[language].viewEvidence}:</strong>
                          <a
                            href={evidence.document}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {evidence.document}
                          </a>
                        </div>
                        <div>
                          <strong>{translations[language].submit}:</strong> {evidence.description}
                        </div>
                        <div><strong>{translations[language].evidenceType}</strong>: {evidence.evidence_type}</div>
                        <div><strong>{translations[language].evidenceDescription}</strong>: {evidence.description}</div>
                        <div><strong>{translations[language].date}</strong>: {new Date(evidence.date).toLocaleDateString()}</div>
                        <div><strong>{translations[language].firNo}</strong>: {evidence.fir_no}</div>
                        <div><strong>{translations[language].city}</strong>: {evidence.city}</div>
                        <div><strong>{translations[language].town}</strong>: {evidence.town}</div>
                        <div><strong>{translations[language].policeStation}</strong>: {evidence.police_station}</div>
                        <div><strong>{translations[language].requested}</strong>: {evidence.requested ? translations[language].yes : translations[language].no}</div>
                        <div><strong>{translations[language].image}</strong>: {evidence.image ? <a href={evidence.image} target="_blank" rel="noopener noreferrer">View Image</a> : translations[language].noImage}</div>
                        <div><strong>{translations[language].video}</strong>: {evidence.video ? <a href={evidence.video} target="_blank" rel="noopener noreferrer">View Video</a> : translations[language].noVideo}</div>
                        <div><strong>{translations[language].audio}</strong>: {evidence.audio ? <a href={evidence.audio} target="_blank" rel="noopener noreferrer">Listen to Audio</a> : translations[language].noAudio}</div>
                      </div>
                    ))
                  ) : (
                    <div className="no-evidence">{translations[language].noEvidenceFound}</div>
                  )}
                </div>

                {/* Evidence Upload Form */}
                <div className="evidence-upload-section">
                  <h4>{translations[language].uploadEvidence}</h4>
                  <EvidenceUploadForm />
                </div>
              </section>
            )}

            {/* Forensic Evidence Tab */}
            {activeTab === "forensic" && selectedCase && (
              <section className="cases-section forensic-evidence">
                <div className="section-header">
                  <h3>{translations[language].forensicEvidence}</h3>
                  <button
                    onClick={() => fetchForensicEvidence(selectedCase)}
                    className="refresh-btn"
                  >
                    {translations[language].refreshEvidence}
                  </button>
                </div>

                <div className="cases-grid">
                  {forensicEvidence.length > 0 ? (
                    forensicEvidence.map((evidence) => (
                      <div key={evidence.id} className="evidence-card forensic">
                        <div className="case-header">
                          <span className="evidence-id">case #{evidence.case_number}</span>
                          <span className="evidence-date">
                            {new Date(evidence.shared_at || evidence.collection_date).toLocaleDateString()}
                          </span>
                        </div>

                        <div>
                          <strong>Type:</strong> {evidence.evidence_type || "Unknown"}
                        </div>

                        <div>
                          <strong>Description:</strong> {evidence.description || "No description"}
                        </div>

                        {evidence.image && (
                          <div className="evidence-image">
                            <strong>Image:</strong>
                            <img
                              src={evidence.image.startsWith('http')
                                ? evidence.image
                                : `http://localhost:8000${evidence.image}`}
                              alt="Evidence"
                              className="evidence-thumbnail"
                              onClick={() => {
                                setModalImage(
                                  evidence.image.startsWith('http')
                                    ? evidence.image
                                    : `http://localhost:8000${evidence.image}`
                                );
                              }}
                            />
                          </div>
                        )}

                        {evidence.video && (
                          <div>
                            <strong>{translations[language].video}:</strong>
                            <a
                              href={evidence.video.startsWith('http')
                                ? evidence.video
                                : `http://localhost:8000${evidence.video}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="evidence-link"
                            >
                              {translations[language].video}
                            </a>
                          </div>
                        )}

                        {evidence.audio && (
                          <div>
                            <strong>{translations[language].audio}:</strong>
                            <a
                              href={evidence.audio.startsWith('http')
                                ? evidence.audio
                                : `http://localhost:8000${evidence.audio}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="evidence-link"
                            >
                              {translations[language].audio}
                            </a>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="no-cases">{translations[language].noForensicEvidence}</div>
                  )}
                </div>

                <div style={{ marginTop: '20px', padding: '10px', background: '#f8f9fa', borderRadius: '4px' }}>
                  <p>{translations[language].evidenceCount}: {forensicEvidence.length}</p>
                </div>
              </section>
            )}

            {/* Requested Evidence Tab */}
            {activeTab === "requested" && selectedCase && (
              <section className="cases-section requested-evidence">
                <div className="section-header">
                  <h3>{translations[language].requestedEvidence}</h3>
                </div>
                <div className="cases-grid">
                  {requestedEvidence.length > 0 ? (
                    requestedEvidence.map((evidence) => (
                      <div key={evidence.id} className="evidence-card requested">
                        <div className="case-header">
                          <span className="evidence-id">Request #{evidence.request_id}</span>
                          <span className="evidence-date">
                            {new Date(evidence.requested_at).toLocaleDateString()}
                          </span>
                        </div>

                        <div>
                          <strong>Type:</strong> {evidence.evidence_type || "Unknown"}
                        </div>

                        <div>
                          <strong>Description:</strong> {evidence.description || "No description"}
                        </div>

                        {evidence.image && (
                          <div className="evidence-image">
                            <strong>Image:</strong>
                            <img
                              src={evidence.image.startsWith('http')
                                ? evidence.image
                                : `http://localhost:8000${evidence.image}`}
                              alt="Evidence"
                              className="evidence-thumbnail"
                              onClick={() => {
                                setModalImage(
                                  evidence.image.startsWith('http')
                                    ? evidence.image
                                    : `http://localhost:8000${evidence.image}`
                                );
                              }}
                            />
                          </div>
                        )}

                        {evidence.video && (
                          <div>
                            <strong>{translations[language].video}:</strong>
                            <a
                              href={evidence.video.startsWith('http')
                                ? evidence.video
                                : `http://localhost:8000${evidence.video}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="evidence-link"
                            >
                              {translations[language].video}
                            </a>
                          </div>
                        )}

                        {evidence.audio && (
                          <div>
                            <strong>Audio:</strong>
                            <a
                              href={evidence.audio.startsWith('http')
                                ? evidence.audio
                                : `http://localhost:8000${evidence.audio}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="evidence-link"
                            >
                              Listen to Audio
                            </a>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="no-cases">{translations[language].noRequestedEvidence}</div>
                  )}
                </div>
              </section>
            )}

            {/* Prosecutor Assignment Tab */}
            {activeTab === "assign" && selectedCase && (
              <section className="cases-section assign-prosecutor">
                <div className="section-header">
                  <h3>
                    {translations[language].assignToProsecutor} - Case #{selectedCaseDetails?.case_number || ""}
                  </h3>
                </div>
                
                <div className="assignment-container">
                  <div className="case-summary">
                    <h4>Case Summary</h4>
                    <p><strong>Case Number:</strong> {selectedCaseDetails?.case_number}</p>
                    <p><strong>Details:</strong> {selectedCaseDetails?.case_detail}</p>
                  </div>
                  
                  <ProsecutorAssignmentForm />
                </div>
              </section>
            )}

            {/* NEW: Prosecutor Feedback Tab */}
            {activeTab === "feedback" && (
              <section className="cases-section prosecutor-feedback">
                <div className="section-header">
                  <h3>{translations[language].prosecutorFeedback}</h3>
                </div>
                
                <div className="feedback-summary">
                  <div className="feedback-stats">
                    <div className="stat-card rejected">
                      <h4>{prosecutorFeedback.filter(f => f.status === 'rejected').length}</h4>
                      <p>{translations[language].rejectedCases}</p>
                    </div>
                    <div className="stat-card improvement">
                      <h4>{prosecutorFeedback.filter(f => f.status === 'need_improvement').length}</h4>
                      <p>{translations[language].improvementNeeded}</p>
                    </div>
                  </div>
                </div>

                <div className="feedback-list">
                  {prosecutorFeedback.length > 0 ? prosecutorFeedback.map((feedback) => (
                    <div key={feedback.request_id} className={`feedback-card ${feedback.status}`}>
                      <div className="feedback-header">
                        <h4>Case #{feedback.case.case_number}</h4>
                        <span className={`status-badge ${feedback.status}`}>
                          {feedback.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>
                      
                      <div className="feedback-content">
                        <p><strong>Case:</strong> {feedback.case.case_detail}</p>
                        <p><strong>Prosecutor:</strong> {feedback.prosecutor?.username}</p>
                        <p><strong>Reviewed:</strong> {new Date(feedback.original_submission.reviewed_at).toLocaleDateString()}</p>
                      </div>

                      <div className="prosecutor-feedback-details">
                        {feedback.feedback.prosecutor_comments && (
                          <div className="feedback-item">
                            <strong>{translations[language].prosecutorComments}:</strong>
                            <p>{feedback.feedback.prosecutor_comments}</p>
                          </div>
                        )}
                        
                        {feedback.feedback.rejection_reason && (
                          <div className="feedback-item rejection">
                            <strong>{translations[language].rejectionReason}:</strong>
                            <p>{feedback.feedback.rejection_reason}</p>
                          </div>
                        )}
                        
                        {feedback.feedback.improvement_suggestions && (
                          <div className="feedback-item improvement">
                            <strong>{translations[language].improvementSuggestions}:</strong>
                            <p>{feedback.feedback.improvement_suggestions}</p>
                          </div>
                        )}
                      </div>

                      {feedback.actions_required && feedback.actions_required.length > 0 && (
                        <div className="actions-required">
                          <strong>{translations[language].actionsRequired}:</strong>
                          <ul>
                            {feedback.actions_required.map((action, index) => (
                              <li key={index}>{action}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {feedback.can_resubmit && (
                        <div className="resubmission-actions">
                          <button
                            className="resubmit-btn"
                            onClick={() => setSelectedFeedback(feedback)}
                          >
                            {translations[language].resubmitCase}
                          </button>
                        </div>
                      )}
                    </div>
                  )) : (
                    <div className="no-feedback">
                      <p>No prosecutor feedback available yet.</p>
                    </div>
                  )}
                </div>

                {/* Resubmission Modal */}
                {selectedFeedback && (
                  <div className="resubmission-modal">
                    <div className="modal-content">
                      <div className="modal-header">
                        <h3>Resubmit Case #{selectedFeedback.case.case_number}</h3>
                        <button 
                          className="close-btn"
                          onClick={() => setSelectedFeedback(null)}
                        >
                          ×
                        </button>
                      </div>
                      
                      <div className="modal-body">
                        <div className="form-group">
                          <label>{translations[language].improvementsMade} *</label>
                          <textarea
                            value={resubmissionData.improvements_made}
                            onChange={(e) => setResubmissionData({
                              ...resubmissionData,
                              improvements_made: e.target.value
                            })}
                            placeholder="Describe what improvements you made..."
                            rows={3}
                          />
                        </div>

                        <div className="form-group">
                          <label>{translations[language].investigationSummary} *</label>
                          <textarea
                            value={resubmissionData.investigation_summary}
                            onChange={(e) => setResubmissionData({
                              ...resubmissionData,
                              investigation_summary: e.target.value
                            })}
                            placeholder="Updated investigation summary..."
                            rows={4}
                            required
                            className="investigation-textarea"
                          />
                        </div>

                        <div className="form-group">
                          <label>{translations[language].evidenceSummary}</label>
                          <textarea
                            value={resubmissionData.evidence_summary}
                            onChange={(e) => setResubmissionData({
                              ...resubmissionData,
                              evidence_summary: e.target.value
                            })}
                            placeholder="Updated evidence summary..."
                            rows={3}
                          />
                        </div>
                      </div>

                      <div className="modal-footer">
                        <button
                          className="cancel-btn"
                          onClick={() => setSelectedFeedback(null)}
                        >
                          Cancel
                        </button>
                        <button
                          className="resubmit-btn"
                          onClick={() => handleResubmitCase(selectedFeedback.request_id)}
                          disabled={assignmentLoading}
                        >
                          {assignmentLoading ? translations[language].resubmitting : translations[language].resubmitCase}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        </main>
      </div>
    </ErrorBoundary>
  );
}