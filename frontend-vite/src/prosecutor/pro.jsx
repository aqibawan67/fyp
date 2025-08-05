import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import Navbar from './n'; // Add this import
import './p.css';

const ProsecutorDashboard = () => {
  const { user } = useContext(AuthContext);
  const { language } = useLanguage(); // Change this line - remove useTranslation()
  
  // Create local translations for prosecutor dashboard
  const prosecutorTranslations = {
    en: {
      prosecutorDashboard: "Prosecutor Dashboard",
      pendingCases: "Pending Cases", 
      newRequests: "New Requests",
      acceptedCases: "Accepted Cases",
      caseHistory: "Case History",
      loading: "Loading...",
      pendingCasesForReview: "Pending Cases for Review",
      noPendingCases: "No pending cases",
      caseNumber: "Case",
      investigator: "Investigator",
      details: "Details",
      evidenceSummary: "Evidence Summary",
      requested: "Requested",
      report: "Report",
      viewReport: "View Report",
      accept: "Accept",
      reject: "Reject",
      needImprovement: "Need Improvement",
      newRequestsFromInvestigators: "New Requests from Investigators",
      noNewRequests: "No new requests",
      summary: "Summary",
      evidence: "Evidence",
      assignToMe: "Assign to Me",
      noCasesInThisStatus: "No cases in this status",
      reviewed: "Reviewed",
      comments: "Comments",
      rejectionReason: "Rejection Reason",
      improvementSuggestions: "Improvement Suggestions",
      sendToJudge: "Send to Judge",
      acceptCase: "Accept Case",
      rejectCase: "Reject Case",
      requestImprovement: "Request Improvement",
      case: "Case",
      acceptanceComments: "Acceptance Comments",
      enterYourComments: "Enter your comments...",
      cancel: "Cancel",
      confirm: "Confirm",
      processing: "Processing...",
      sendCaseToJudge: "Send Case to Judge",
      selectJudge: "Select Judge",
      selectAJudge: "Select a judge...",
      priority: "Priority",
      low: "Low",
      medium: "Medium", 
      high: "High",
      urgent: "Urgent",
      caseType: "Case Type",
      recommendedAction: "Recommended Action",
      prosecutorNotes: "Prosecutor Notes",
      additionalNotesForTheJudge: "Additional notes for the judge...",
      sending: "Sending...",
      // Add status translations
      pending: "Pending",
      accepted: "Accepted", 
      rejected: "Rejected",
      need_improvement: "Need Improvement",
      sent_to_judge: "Sent to Judge"
    },
    ur: {
      prosecutorDashboard: "پراسیکیوٹر ڈیش بورڈ",
      pendingCases: "زیر التواء کیسز",
      newRequests: "نئی درخواستیں",
      acceptedCases: "منظور شدہ کیسز",
      caseHistory: "کیس کی تاریخ",
      loading: "لوڈ ہو رہا ہے...",
      pendingCasesForReview: "جائزے کے لیے زیر التواء کیسز",
      noPendingCases: "کوئی زیر التواء کیس نہیں",
      caseNumber: "کیس",
      investigator: "تحقیقات",
      details: "تفصیلات",
      evidenceSummary: "ثبوت کا خلاصہ",
      requested: "درخواست",
      report: "رپورٹ",
      viewReport: "رپورٹ دیکھیں",
      accept: "قبول",
      reject: "مسترد",
      needImprovement: "بہتری درکار",
      newRequestsFromInvestigators: "تحقیقاتی افسران سے نئی درخواستیں",
      noNewRequests: "کوئی نئی درخواست نہیں",
      summary: "خلاصہ",
      evidence: "ثبوت",
      assignToMe: "مجھے تفویض کریں",
      noCasesInThisStatus: "اس حالت میں کوئی کیس نہیں",
      reviewed: "جائزہ لیا گیا",
      comments: "تبصرے",
      rejectionReason: "مسترد کرنے کی وجہ",
      improvementSuggestions: "بہتری کی تجاویز",
      sendToJudge: "جج کو بھیجیں",
      acceptCase: "کیس قبول کریں",
      rejectCase: "کیس مسترد کریں",
      requestImprovement: "بہتری کی درخواست",
      case: "کیس",
      acceptanceComments: "قبولیت کے تبصرے",
      enterYourComments: "اپنے تبصرے درج کریں...",
      cancel: "منسوخ",
      confirm: "تصدیق",
      processing: "کارروائی جاری...",
      sendCaseToJudge: "کیس جج کو بھیجیں",
      selectJudge: "جج منتخب کریں",
      selectAJudge: "ایک جج منتخب کریں...",
      priority: "ترجیح",
      low: "کم",
      medium: "درمیانہ",
      high: "زیادہ",
      urgent: "فوری",
      caseType: "کیس کی قسم",
      recommendedAction: "تجویز کردہ کارروائی",
      prosecutorNotes: "پراسیکیوٹر کے نوٹس",
      additionalNotesForTheJudge: "جج کے لیے اضافی نوٹس...",
      sending: "بھیجا جا رہا ہے...",
      // Add status translations
      pending: "زیر التواء",
      accepted: "منظور",
      rejected: "مسترد",
      need_improvement: "بہتری درکار",
      sent_to_judge: "جج کو بھیجا گیا"
    }
  };

  // Get translation function for current language
  const t = (key) => {
    return prosecutorTranslations[language]?.[key] || prosecutorTranslations['en']?.[key] || key;
  };

  const [activeTab, setActiveTab] = useState('pending');
  const [pendingCases, setPendingCases] = useState([]);
  const [caseHistory, setCaseHistory] = useState({});
  const [pendingRequests, setPendingRequests] = useState([]);
  const [availableJudges, setAvailableJudges] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedCase, setSelectedCase] = useState(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [showJudgeModal, setShowJudgeModal] = useState(false);
  const [actionType, setActionType] = useState('');
  const [comments, setComments] = useState('');
  const [judgeData, setJudgeData] = useState({
    judge_id: '',
    prosecutor_notes: '',
    priority: 'medium',
    case_type: '',
    recommended_action: ''
  });

  const prosecutorId = user?.id;

  // Fetch pending cases for prosecutor
  const fetchPendingCases = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:8000/prosecutor/dashboard/${prosecutorId}/`);
      const data = await response.json();
      setPendingCases(data.pending_cases || []);
    } catch (error) {
      console.error('Error fetching pending cases:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch case history by status
  const fetchCaseHistory = async () => {
    try {
      const response = await fetch(`http://localhost:8000/prosecutor/case-status/${prosecutorId}/`);
      const data = await response.json();
      setCaseHistory(data);
    } catch (error) {
      console.error('Error fetching case history:', error);
    }
  };

  // Fetch pending requests from investigators
  const fetchPendingRequests = async () => {
    try {
      const response = await fetch(`http://localhost:8000/prosecutor/pending-requests/`);
      const data = await response.json();
      setPendingRequests(data.pending_requests || []);
    } catch (error) {
      console.error('Error fetching pending requests:', error);
    }
  };

  // Fetch available judges
  const fetchAvailableJudges = async () => {
    try {
      const response = await fetch(`http://localhost:8000/prosecutor/available-judges/`);
      const data = await response.json();
      setAvailableJudges(data.judges || []);
    } catch (error) {
      console.error('Error fetching judges:', error);
    }
  };

  // Create prosecutor case from investigator request
  const createProsecutorCase = async (requestId) => {
    try {
      const response = await fetch(`http://localhost:8000/prosecutor/create-case/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prosecutor_request_id: requestId,
          prosecutor_id: prosecutorId
        })
      });
      
      if (response.ok) {
        alert('Case assigned to you successfully!');
        fetchPendingRequests();
        fetchPendingCases();
      } else {
        alert('Failed to assign case');
      }
    } catch (error) {
      console.error('Error creating prosecutor case:', error);
      alert('Error assigning case');
    }
  };

  // Handle case action (accept, reject, need_improvement)
  const handleCaseAction = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:8000/prosecutor/case-action/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          case_id: selectedCase.id,
          action: actionType,
          prosecutor_id: prosecutorId,
          comments: comments
        })
      });

      if (response.ok) {
        const data = await response.json();
        alert(data.message);
        setShowActionModal(false);
        setComments('');
        fetchPendingCases();
        fetchCaseHistory();
      } else {
        alert('Failed to process action');
      }
    } catch (error) {
      console.error('Error processing action:', error);
      alert('Error processing action');
    } finally {
      setLoading(false);
    }
  };

  // Send case to judge
  const sendToJudge = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:8000/prosecutor/send-to-judge/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          case_id: selectedCase.id,
          prosecutor_id: prosecutorId,
          ...judgeData
        })
      });

      if (response.ok) {
        const data = await response.json();
        alert('Case sent to judge successfully!');
        setShowJudgeModal(false);
        setJudgeData({
          judge_id: '',
          prosecutor_notes: '',
          priority: 'medium',
          case_type: '',
          recommended_action: ''
        });
        fetchCaseHistory();
      } else {
        alert('Failed to send case to judge');
      }
    } catch (error) {
      console.error('Error sending to judge:', error);
      alert('Error sending case to judge');
    } finally {
      setLoading(false);
    }
  };

  // Open action modal
  const openActionModal = (caseItem, action) => {
    setSelectedCase(caseItem);
    setActionType(action);
    setShowActionModal(true);
  };

  // Open judge modal
  const openJudgeModal = (caseItem) => {
    setSelectedCase(caseItem);
    setShowJudgeModal(true);
    fetchAvailableJudges();
  };

  useEffect(() => {
    if (prosecutorId) {
      fetchPendingCases();
      fetchCaseHistory();
      fetchPendingRequests();
    }
  }, [prosecutorId]);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const statusColors = {
      pending: 'badge-warning',
      accepted: 'badge-success',
      rejected: 'badge-danger',
      need_improvement: 'badge-info',
      sent_to_judge: 'badge-primary'
    };
    return statusColors[status] || 'badge-secondary';
  };

  return (
    <div className="prosecutor-container">
      {/* Add the Navbar */}
      <Navbar 
        userRole="prosecutor"
        userId={prosecutorId}
      />
      
      <div className="prosecutor-header">
        <h1>{t('prosecutorDashboard')}</h1>
      
        <div className="prosecutor-stats">
          <div className="stat-card">
            <h3>{pendingCases.length}</h3>
            <p>{t('pendingCases')}</p>
          </div>
          <div className="stat-card">
            <h3>{pendingRequests.length}</h3>
            <p>{t('newRequests')}</p>
          </div>
          <div className="stat-card">
            <h3>{caseHistory.accepted?.length || 0}</h3>
            <p>{t('acceptedCases')}</p>
          </div>
        </div>
      </div>
  
      <div className="prosecutor-tabs">
        <button
          className={`tab-btn ${activeTab === 'pending' ? 'active' : ''}`}
          onClick={() => setActiveTab('pending')}
        >
          {t('pendingCases')} ({pendingCases.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'requests' ? 'active' : ''}`}
          onClick={() => setActiveTab('requests')}
        >
          {t('newRequests')} ({pendingRequests.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          {t('caseHistory')}
        </button>
      </div>

      <div className="prosecutor-content">
        {loading && <div className="loading">{t('loading')}</div>}

        {/* Pending Cases Tab */}
        {activeTab === 'pending' && (
          <div className="cases-section">
            <h2>{t('pendingCasesForReview')}</h2>
            {pendingCases.length === 0 ? (
              <div className="no-data">{t('noPendingCases')}</div>
            ) : (
              <div className="cases-grid">
                {pendingCases.map((caseItem) => (
                  <div key={caseItem.id} className="case-card">
                    <div className="case-header">
                      <h3>{t('caseNumber')} #{caseItem.case_number}</h3>
                      <span className={`badge ${getStatusBadge(caseItem.status)}`}>
                        {t(caseItem.status) || caseItem.status}
                      </span>
                    </div>
                    <div className="case-body">
                      <p><strong>{t('investigator')}:</strong> {caseItem.investigator_name}</p>
                      <p><strong>{t('details')}:</strong> {caseItem.case_detail}</p>
                      <p><strong>{t('evidenceSummary')}:</strong> {caseItem.evidence_summary}</p>
                      <p><strong>{t('requested')}:</strong> {formatDate(caseItem.requested_at)}</p>
                      {caseItem.investigation_report && (
                        <p>
                          <strong>{t('report')}:</strong>
                          <a href={caseItem.investigation_report} target="_blank" rel="noopener noreferrer">
                            {t('viewReport')}
                          </a>
                        </p>
                      )}
                    </div>
                    <div className="case-actions">
                      <button
                        className="btn-accept"
                        onClick={() => openActionModal(caseItem, 'accept')}
                      >
                        {t('accept')}
                      </button>
                      <button
                        className="btn-reject"
                        onClick={() => openActionModal(caseItem, 'reject')}
                      >
                        {t('reject')}
                      </button>
                      <button
                        className="btn-improve"
                        onClick={() => openActionModal(caseItem, 'need_improvement')}
                      >
                        {t('needImprovement')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* New Requests Tab */}
        {activeTab === 'requests' && (
          <div className="requests-section">
            <h2>{t('newRequestsFromInvestigators')}</h2>
            {pendingRequests.length === 0 ? (
              <div className="no-data">{t('noNewRequests')}</div>
            ) : (
              <div className="requests-grid">
                {pendingRequests.map((request) => (
                  <div key={request.id} className="request-card">
                    <div className="request-header">
                      <h3>{t('caseNumber')} #{request.case_number}</h3>
                      <span className={`badge ${getStatusBadge(request.status)}`}>
                        {request.status}
                      </span>
                    </div>
                    <div className="request-body">
                      <p><strong>{t('investigator')}:</strong> {request.investigator_name}</p>
                      <p><strong>{t('summary')}:</strong> {request.investigation_summary}</p>
                      <p><strong>{t('evidence')}:</strong> {request.evidence_collected}</p>
                      <p><strong>{t('requested')}:</strong> {formatDate(request.requested_at)}</p>
                      {request.investigation_report && (
                        <p>
                          <strong>{t('report')}:</strong>
                          <a href={request.investigation_report} target="_blank" rel="noopener noreferrer">
                            {t('viewReport')}
                          </a>
                        </p>
                      )}
                    </div>
                    <div className="request-actions">
                      <button
                        className="btn-assign"
                        onClick={() => createProsecutorCase(request.id)}
                      >
                        {t('assignToMe')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Case History Tab */}
        {activeTab === 'history' && (
          <div className="history-section">
            <h2>{t('caseHistory')}</h2>
            {Object.keys(caseHistory).map((status) => (
              <div key={status} className="status-section">
                <h3>{status.replace('_', ' ').toUpperCase()} ({caseHistory[status]?.length || 0})</h3>
                {caseHistory[status]?.length === 0 ? (
                  <div className="no-data">{t('noCasesInThisStatus')}</div>
                ) : (
                  <div className="history-grid">
                    {caseHistory[status]?.map((caseItem) => (
                      <div key={caseItem.id} className="history-card">
                        <div className="history-header">
                          <h4>{t('caseNumber')} #{caseItem.case_number}</h4>
                          <span className={`badge ${getStatusBadge(caseItem.status)}`}>
                            {caseItem.status}
                          </span>
                        </div>
                        <div className="history-body">
                          <p><strong>{t('investigator')}:</strong> {caseItem.investigator_name}</p>
                          <p><strong>{t('requested')}:</strong> {formatDate(caseItem.requested_at)}</p>
                          {caseItem.reviewed_at && (
                            <p><strong>{t('reviewed')}:</strong> {formatDate(caseItem.reviewed_at)}</p>
                          )}
                          {caseItem.prosecutor_comments && (
                            <p><strong>{t('comments')}:</strong> {caseItem.prosecutor_comments}</p>
                          )}
                          {caseItem.rejection_reason && (
                            <p><strong>{t('rejectionReason')}:</strong> {caseItem.rejection_reason}</p>
                          )}
                          {caseItem.improvement_suggestions && (
                            <p><strong>{t('improvementSuggestions')}:</strong> {caseItem.improvement_suggestions}</p>
                          )}
                        </div>
                        {caseItem.status === 'accepted' && (
                          <div className="history-actions">
                            <button
                              className="btn-judge"
                              onClick={() => openJudgeModal(caseItem)}
                            >
                              {t('sendToJudge')}
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Action Modal */}
      {showActionModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>
                {actionType === 'accept' && t('acceptCase')}
                {actionType === 'reject' && t('rejectCase')}
                {actionType === 'need_improvement' && t('requestImprovement')}
              </h3>
              <button className="close-btn" onClick={() => setShowActionModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p><strong>{t('case')}:</strong> #{selectedCase?.case_number}</p>
              <p><strong>{t('investigator')}:</strong> {selectedCase?.investigator_name}</p>
              <div className="form-group">
                <label>
                  {actionType === 'accept' && t('acceptanceComments')}
                  {actionType === 'reject' && t('rejectionReason')}
                  {actionType === 'need_improvement' && t('improvementSuggestions')}
                </label>
                <textarea
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  rows="4"
                  placeholder={t('enterYourComments')}
                  required
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setShowActionModal(false)}>
                {t('cancel')}
              </button>
              <button
                className={`btn-confirm ${actionType === 'accept' ? 'btn-success' : actionType === 'reject' ? 'btn-danger' : 'btn-warning'}`}
                onClick={handleCaseAction}
                disabled={!comments.trim() || loading}
              >
                {loading ? t('processing') : t('confirm')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Judge Assignment Modal */}
      {showJudgeModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>{t('sendCaseToJudge')}</h3>
              <button className="close-btn" onClick={() => setShowJudgeModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p><strong>{t('case')}:</strong> #{selectedCase?.case_number}</p>
              <div className="form-group">
                <label>{t('selectJudge')}:</label>
                <select
                  value={judgeData.judge_id}
                  onChange={(e) => setJudgeData({...judgeData, judge_id: e.target.value})}
                >
                  <option value="">{t('selectAJudge')}</option>
                  {availableJudges.map((judge) => (
                    <option key={judge.id} value={judge.id}>
                      {judge.name} - {judge.specialization}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>{t('priority')}:</label>
                <select
                  value={judgeData.priority}
                  onChange={(e) => setJudgeData({...judgeData, priority: e.target.value})}
                >
                  <option value="low">{t('low')}</option>
                  <option value="medium">{t('medium')}</option>
                  <option value="high">{t('high')}</option>
                  <option value="urgent">{t('urgent')}</option>
                </select>
              </div>
              <div className="form-group">
                <label>{t('caseType')}:</label>
                <input
                  type="text"
                  value={judgeData.case_type}
                  onChange={(e) => setJudgeData({...judgeData, case_type: e.target.value})}
                  placeholder={""}
                />
              </div>
              <div className="form-group">
                <label>{t('recommendedAction')}:</label>
                <input
                  type="text"
                  value={judgeData.recommended_action}
                  onChange={(e) => setJudgeData({...judgeData, recommended_action: e.target.value})}
                  placeholder={""}
                />
              </div>
              <div className="form-group">
                <label>{t('prosecutorNotes')}:</label>
                <textarea
                  value={judgeData.prosecutor_notes}
                  onChange={(e) => setJudgeData({...judgeData, prosecutor_notes: e.target.value})}
                  rows="4"
                  placeholder={t('additionalNotesForTheJudge')}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setShowJudgeModal(false)}>
                {t('cancel')}
              </button>
              <button
                className="btn-confirm btn-primary"
                onClick={sendToJudge}
                disabled={!judgeData.judge_id || loading}
              >
                {loading ? t('sending') : t('sendToJudge')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProsecutorDashboard;