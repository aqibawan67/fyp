import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { judgeTranslations } from '../translations/judgeTranslations';
import './judge.css';

const JudgeDashboard = () => {
  const { user,logout } = useContext(AuthContext);
  const { language, toggleLanguage } = useLanguage();
  const t = judgeTranslations[language];

  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardStats, setDashboardStats] = useState({});
  const [recentCases, setRecentCases] = useState([]);
  const [allCases, setAllCases] = useState([]);
  const [profile, setProfile] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [reportRequests, setReportRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedCase, setSelectedCase] = useState(null);
  const [showCaseModal, setShowCaseModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const [caseUpdate, setCaseUpdate] = useState({
    status: '',
    judge_remarks: '',
    hearing_date: '',
    verdict: '',
    final_decision: ''
  });

  const [reportRequest, setReportRequest] = useState({
    report_type: '',
    requested_from: '',
    request_details: '',
    urgency: 'medium',
    deadline: ''
  });

  const [remarksHistory, setRemarksHistory] = useState([]);
  const [allCommunications, setAllCommunications] = useState([]);
  const [showRemarksModal, setShowRemarksModal] = useState(false);
  const [selectedCaseForRemarks, setSelectedCaseForRemarks] = useState(null);

  const judgeId = user?.id;

  // Fetch dashboard data
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:8000/judge/dashboard/${judgeId}/`);
      const data = await response.json();
      setDashboardStats(data.stats);
      setRecentCases(data.recent_cases);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch all cases
  const fetchAllCases = async (statusFilter = '') => {
    try {
      const url = statusFilter
        ? `http://localhost:8000/judge/cases/${judgeId}/?status=${statusFilter}`
        : `http://localhost:8000/judge/cases/${judgeId}/`;
      const response = await fetch(url);
      const data = await response.json();
      setAllCases(data.cases);
    } catch (error) {
      console.error('Error fetching cases:', error);
    }
  };

  // Fetch profile
  const fetchProfile = async () => {
    try {
      const response = await fetch(`http://localhost:8000/judge/profile/${judgeId}/`);
      const data = await response.json();
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const response = await fetch(`http://localhost:8000/judge/notifications/${judgeId}/`);
      const data = await response.json();
      setNotifications(data.notifications);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  // Fetch report requests
  const fetchReportRequests = async () => {
    try {
      const response = await fetch(`http://localhost:8000/judge/report-requests/${judgeId}/`);
      const data = await response.json();
      setReportRequests(data.report_requests);
    } catch (error) {
      console.error('Error fetching report requests:', error);
    }
  };

  // Fetch remarks history
  const fetchRemarksHistory = async (caseNumber = '') => {
    try {
      const url = caseNumber 
        ? `http://localhost:8000/judge/remarks-history/${judgeId}/?case_number=${caseNumber}`
        : `http://localhost:8000/judge/remarks-history/${judgeId}/`;
      const response = await fetch(url);
      const data = await response.json();
      setRemarksHistory(data.remarks_by_case || []);
      return data;
    } catch (error) {
      console.error('Error fetching remarks history:', error);
    }
  };

  // Fetch all communications
  const fetchAllCommunications = async (caseNumber = '') => {
    try {
      const url = caseNumber 
        ? `http://localhost:8000/judge/all-communications/${judgeId}/?case_number=${caseNumber}`
        : `http://localhost:8000/judge/all-communications/${judgeId}/`;
      const response = await fetch(url);
      const data = await response.json();
      setAllCommunications(data.all_communications || []);
      return data;
    } catch (error) {
      console.error('Error fetching communications:', error);
    }
  };

  // Update case status
  const updateCaseStatus = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:8000/judge/update-case/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({

          case_id: selectedCase.id,
          judge_id: user?.id || user?.user_id, // Make sure to include judge_id

          ...caseUpdate
        })
      });

      if (response.ok) {
        alert(t.caseUpdatedSuccess);
        setShowCaseModal(false);
        fetchDashboardData();
        fetchAllCases();
        setCaseUpdate({
          status: '',
          judge_remarks: '',
          hearing_date: '',
          verdict: '',
          final_decision: ''
        });
      } else {
        alert('Failed to update case');
      }
    } catch (error) {
      console.error('Error updating case:', error);
      alert('Error updating case');
    } finally {
      setLoading(false);
    }
  };

  // Request case report
  const requestCaseReport = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:8000/judge/request-report/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          case_id: selectedCase.id,
          judge_id: judgeId,
          ...reportRequest
        })
      });

      if (response.ok) {
        alert(t.reportRequestSuccess);
        setShowReportModal(false);
        fetchReportRequests();
        setReportRequest({
          report_type: '',
          requested_from: '',
          request_details: '',
          urgency: 'medium',
          deadline: ''
        });
      } else {
        alert('Failed to submit report request');
      }
    } catch (error) {
      console.error('Error requesting report:', error);
      alert('Error requesting report');
    } finally {
      setLoading(false);
    }
  };

  // Update profile
  const updateProfile = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:8000/judge/profile/${judgeId}/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(profile)
      });

      if (response.ok) {
        alert(t.profileUpdatedSuccess);
        setShowProfileModal(false);
        fetchProfile();
      } else {
        alert('Failed to update profile');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      alert('Error updating profile');
    } finally {
      setLoading(false);
    }
  };

  // Mark notification as read
  const markNotificationAsRead = async (notificationId) => {
    try {
      await fetch(`http://localhost:8000/judge/notifications/${judgeId}/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ notification_id: notificationId })
      });
      fetchNotifications();
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // Open case modal
  const openCaseModal = (caseItem) => {
    setSelectedCase(caseItem);
    setCaseUpdate({
      status: caseItem.status,
      judge_remarks: caseItem.judge_remarks || '',
      hearing_date: caseItem.hearing_date ? caseItem.hearing_date.split('T')[0] : '',
      verdict: caseItem.verdict || '',
      final_decision: caseItem.final_decision || ''
    });
    setShowCaseModal(true);
  };

  // Open report modal
  const openReportModal = (caseItem) => {
    setSelectedCase(caseItem);
    setShowReportModal(true);
  };

  // Open remarks modal for a specific case
  const openRemarksModal = (caseItem) => {
    setSelectedCaseForRemarks(caseItem);
    fetchRemarksHistory(caseItem.case_number);
    fetchAllCommunications(caseItem.case_number);
    setShowRemarksModal(true);
  };

  useEffect(() => {
    if (judgeId) {
      fetchDashboardData();
      fetchProfile();
      fetchNotifications();
      fetchReportRequests();
    }
  }, [judgeId]);

  useEffect(() => {
    if (activeTab === 'cases') {
      fetchAllCases();
    }
  }, [activeTab]);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString(language === 'ur' ? 'ur-PK' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const statusColors = {
      pending_review: 'badge-warning',
      under_review: 'badge-info',
      hearing_scheduled: 'badge-primary',
      verdict_given: 'badge-success',
      case_closed: 'badge-secondary',
      dismissed: 'badge-danger'
    };
    return statusColors[status] || 'badge-secondary';
  };

  const getPriorityBadge = (priority) => {
    const priorityColors = {
      low: 'badge-success',
      medium: 'badge-warning',
      high: 'badge-danger',
      urgent: 'badge-danger'
    };
    return priorityColors[priority] || 'badge-secondary';
  };

  return (
    <div className={`judge-container ${language === 'ur' ? 'rtl' : 'ltr'}`}>
      <div className="judge-wrapper">
        <div className="judge-header">
          <h1>{t.judgeDashboard}</h1>
          <div className="judge-actions">
            {/* Language Toggle */}
            <button
              className="btn-language"
              onClick={toggleLanguage}
              title={t.language}
            >
              {language === 'en' ? 'اردو' : 'English'}
            </button>

            {/* Logout Button */}
            <button
              className="btn-logout"
              onClick={() => {
                if (window.confirm(t.confirmLogout || 'Are you sure you want to logout?')) {
                  logout();
                }
              }}
              title={t.logout}
            >
              🚪 {t.logout || 'Logout'}
            </button>

            <div className="notification-bell">
              <span className="bell-icon">🔔</span>
              {dashboardStats.unread_notifications > 0 && (
                <span className="notification-count">{dashboardStats.unread_notifications}</span>
              )}
            </div>
          </div>
        </div>

        {/* Dashboard Stats */}
        <div className="judge-stats">
          <div className="stat-card">
            <h3>{dashboardStats.pending_cases || 0}</h3>
            <p>{t.pendingCases}</p>
          </div>
          <div className="stat-card">
            <h3>{dashboardStats.under_review || 0}</h3>
            <p>{t.underReview}</p>
          </div>
          <div className="stat-card">
            <h3>{dashboardStats.upcoming_hearings || 0}</h3>
            <p>{t.upcomingHearings}</p>
          </div>
          <div className="stat-card">
            <h3>{dashboardStats.unread_notifications || 0}</h3>
            <p>{t.notifications}</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="judge-tabs">
          <button
            className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            {t.dashboard}
          </button>
          <button
            className={`tab-btn ${activeTab === 'cases' ? 'active' : ''}`}
            onClick={() => setActiveTab('cases')}
          >
            {t.allCases}
          </button>
          <button
            className={`tab-btn ${activeTab === 'remarks' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('remarks');
              fetchRemarksHistory();
              fetchAllCommunications();
            }}
          >
            {t.remarksHistory || 'Remarks History'}
          </button>
          <button
            className={`tab-btn ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => setActiveTab('notifications')}
          >
            {t.notifications} ({notifications.filter(n => !n.is_read).length})
          </button>
          <button
            className={`tab-btn ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => setActiveTab('reports')}
          >
            {t.reportRequests}
          </button>
        </div>

        <div className="judge-content">
          {loading && <div className="loading">{t.loading}</div>}

          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <div className="dashboard-section">
              <h2>{t.recentCases}</h2>
              {recentCases.length === 0 ? (
                <div className="no-data">{t.noRecentCases}</div>
              ) : (
                <div className="cases-grid">
                  {recentCases.map((caseItem) => (
                    <div key={caseItem.id} className="case-card">
                      <div className="case-header">
                        <h3>{t.caseNumber}{caseItem.case_number}</h3>
                        <div className="case-badges">
                          <span className={`badge ${getStatusBadge(caseItem.status)}`}>
                            {t[caseItem.status] || caseItem.status.replace('_', ' ')}
                          </span>
                          <span className={`badge ${getPriorityBadge(caseItem.priority)}`}>
                            {t[caseItem.priority] || caseItem.priority}
                          </span>
                        </div>
                      </div>
                      <div className="case-body">
                        <p><strong>{t.prosecutor}:</strong> {caseItem.prosecutor_name}</p>
                        <p><strong>{t.details}:</strong> {caseItem.case_detail}</p>
                        <p><strong>{t.assigned}:</strong> {formatDate(caseItem.assigned_at)}</p>
                      </div>
                      <div className="case-actions">
                        <button
                          className="btn-review"
                          onClick={() => openCaseModal(caseItem)}
                        >
                          {t.reviewCase}
                        </button>
                        <button
                          className="btn-report"
                          onClick={() => openReportModal(caseItem)}
                        >
                          {t.requestReport}
                        </button>
                        <button
                          className="btn-remarks"
                          onClick={() => openRemarksModal(caseItem)}
                        >
                          {t.viewRemarks || 'View Remarks'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* All Cases Tab */}
          {activeTab === 'cases' && (
            <div className="cases-section">
              <div className="cases-header">
                <h2>{t.allCases}</h2>
                <div className="case-filters">
                  <button onClick={() => fetchAllCases('')} className="filter-btn">{t.all}</button>
                  <button onClick={() => fetchAllCases('pending_review')} className="filter-btn">{t.pending}</button>
                  <button onClick={() => fetchAllCases('under_review')} className="filter-btn">{t.underReview}</button>
                  <button onClick={() => fetchAllCases('hearing_scheduled')} className="filter-btn">{t.hearings}</button>
                  <button onClick={() => fetchAllCases('verdict_given')} className="filter-btn">{t.completed}</button>
                </div>
              </div>
              {allCases.length === 0 ? (
                <div className="no-data">{t.noCasesFound}</div>
              ) : (
                <div className="cases-table">
                  <table>
                    <thead>
                      <tr>
                        <th>{t.caseNumber}</th>
                        <th>{t.prosecutor}</th>
                        <th>{t.caseType}</th>
                        <th>{t.priority}</th>
                        <th>{t.status}</th>
                        <th>{t.assignedDate}</th>
                        <th>{t.actions}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allCases.map((caseItem) => (
                        <tr key={caseItem.id}>
                          <td>{caseItem.case_number}</td>
                          <td>{caseItem.prosecutor_name}</td>
                          <td>{caseItem.case_type || 'N/A'}</td>
                          <td>
                            <span className={`badge ${getPriorityBadge(caseItem.priority)}`}>
                              {t[caseItem.priority] || caseItem.priority}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${getStatusBadge(caseItem.status)}`}>
                              {t[caseItem.status] || caseItem.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td>{formatDate(caseItem.assigned_at)}</td>
                          <td>
                            <button
                              className="btn-action"
                              onClick={() => openCaseModal(caseItem)}
                            >
                              {t.review}
                            </button>
                            <button
                              className="btn-action"
                              onClick={() => openReportModal(caseItem)}
                            >
                              {t.requestReport}
                            </button>
                            <button
                              className="btn-action btn-remarks"
                              onClick={() => openRemarksModal(caseItem)}
                            >
                              {t.remarks || 'Remarks'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Remarks History Tab */}
          {activeTab === 'remarks' && (
            <div className="remarks-section">
              <div className="remarks-header">
                <h2>{t.remarksHistory || 'Remarks History'}</h2>
                <div className="remarks-filters">
                  <button 
                    onClick={() => fetchRemarksHistory()} 
                    className="filter-btn"
                  >
                    {t.allCases || 'All Cases'}
                  </button>
                  <input
                    type="number"
                    placeholder={t.searchByCaseNumber || 'Search by case number...'}
                    onChange={(e) => {
                      if (e.target.value) {
                        fetchRemarksHistory(e.target.value);
                        fetchAllCommunications(e.target.value);
                      } else {
                        fetchRemarksHistory();
                        fetchAllCommunications();
                      }
                    }}
                    className="case-search"
                  />
                </div>
              </div>

              {remarksHistory.length === 0 ? (
                <div className="no-data">{t.noRemarksFound || 'No remarks found'}</div>
              ) : (
                <div className="remarks-timeline">
                  {remarksHistory.map((caseWithRemarks) => (
                    <div key={caseWithRemarks.case_number} className="case-remarks-block">
                      <div className="case-remarks-header">
                        <h3>
                          {t.caseNumber}{caseWithRemarks.case_number} - {caseWithRemarks.prosecutor_name}
                        </h3>
                        <span className={`badge ${getStatusBadge(caseWithRemarks.case_status)}`}>
                          {t[caseWithRemarks.case_status] || caseWithRemarks.case_status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="case-details-summary">{caseWithRemarks.case_detail}</p>
                      
                      <div className="remarks-timeline-items">
                        {caseWithRemarks.remarks_history.map((remark, index) => (
                          <div key={remark.id} className="remark-timeline-item">
                            <div className="remark-timestamp">
                              <small>{formatDate(remark.updated_at)}</small>
                            </div>
                            <div className="remark-content">
                              {remark.judge_remarks && (
                                <div className="remark-section">
                                  <h5>{t.judgeRemarks || 'Judge Remarks'}:</h5>
                                  <p>{remark.judge_remarks}</p>
                                </div>
                              )}
                              {remark.judge_decision && (
                                <div className="remark-section">
                                  <h5>{t.decision || 'Decision'}:</h5>
                                  <p>{remark.judge_decision}</p>
                                  <span className={`badge ${getStatusBadge(remark.status)}`}>
                                    {t[remark.status] || remark.status.replace('_', ' ')}
                                  </span>
                                </div>
                              )}
                              {remark.verdict && (
                                <div className="remark-section">
                                  <h5>{t.verdict || 'Verdict'}:</h5>
                                  <p>{remark.verdict}</p>
                                </div>
                              )}
                              {remark.final_decision && (
                                <div className="remark-section">
                                  <h5>{t.finalDecision || 'Final Decision'}:</h5>
                                  <p>{remark.final_decision}</p>
                                </div>
                              )}
                              {remark.hearing_date && (
                                <div className="remark-section">
                                  <h5>{t.hearingScheduled || 'Hearing Scheduled'}:</h5>
                                  <p>{formatDate(remark.hearing_date)}</p>
                                  {remark.hearing_location && (
                                    <p><strong>{t.location || 'Location'}:</strong> {remark.hearing_location}</p>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* All Communications Summary */}
              <div className="communications-summary">
                <h3>{t.allCommunications || 'All Communications'}</h3>
                {allCommunications.length === 0 ? (
                  <div className="no-data">{t.noCommunications || 'No communications found'}</div>
                ) : (
                  <div className="communications-list">
                    {allCommunications.slice(0, 10).map((comm, index) => (
                      <div key={`${comm.type}-${comm.id}`} className={`communication-item ${comm.type}`}>
                        <div className="comm-header">
                          <span className={`comm-type-badge ${comm.type}`}>
                            {comm.type === 'remark' && '💬'}
                            {comm.type === 'report_request' && '📋'}
                            {comm.type === 'notification' && '🔔'}
                            {t[comm.type] || comm.type.replace('_', ' ')}
                          </span>
                          <span className="comm-timestamp">{formatDate(comm.timestamp)}</span>
                        </div>
                        <div className="comm-content">
                          {comm.title && <h5>{comm.title}</h5>}
                          <p>{comm.content}</p>
                          {comm.case_number && (
                            <small>{t.caseNumber}{comm.case_number}</small>
                          )}
                          {comm.recipient && (
                            <small> → {comm.recipient}</small>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div className="notifications-section">
              <h2>{t.notifications}</h2>
              {notifications.length === 0 ? (
                <div className="no-data">{t.noNotifications}</div>
              ) : (
                <div className="notifications-list">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`notification-item ${notification.is_read ? 'read' : 'unread'}`}
                      onClick={() => !notification.is_read && markNotificationAsRead(notification.id)}
                    >
                      <div className="notification-header">
                        <h4>{notification.title}</h4>
                        <span className={`badge ${getPriorityBadge(notification.priority)}`}>
                          {t[notification.priority] || notification.priority}
                        </span>
                      </div>
                      <p>{notification.message}</p>
                      <small>{formatDate(notification.created_at)}</small>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Reports Tab */}
          {activeTab === 'reports' && (
            <div className="reports-section">
              <h2>{t.reportRequests}</h2>
              {reportRequests.length === 0 ? (
                <div className="no-data">{t.noReportRequests}</div>
              ) : (
                <div className="reports-list">
                  {reportRequests.map((request) => (
                    <div key={request.id} className="report-item">
                      <div className="report-header">
                        <h4>{t[request.report_type] || request.report_type} - {t.caseNumber}{request.case_number}</h4>
                        <span className={`badge ${getStatusBadge(request.status)}`}>
                          {t[request.status] || request.status}
                        </span>
                      </div>
                      <p><strong>{t.requestedFrom}:</strong> {request.requested_from}</p>
                      <p><strong>{t.details}:</strong> {request.request_details}</p>
                      <p><strong>{t.urgency}:</strong> {t[request.urgency] || request.urgency}</p>
                      <p><strong>{t.requestedAt}:</strong> {formatDate(request.requested_at)}</p>
                      {request.deadline && (
                        <p><strong>{t.deadline}:</strong> {formatDate(request.deadline)}</p>
                      )}
                      {request.response_document && (
                        <p>
                          <strong>{t.responseDocument}:</strong>
                          <a href={request.response_document} target="_blank" rel="noopener noreferrer">
                            {t.viewDocument}
                          </a>
                        </p>
                      )}
                      {request.response_notes && (
                        <p><strong>{t.notes}:</strong> {request.response_notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Case Review Modal */}
        {showCaseModal && selectedCase && (
          <div className="modal-overlay">
            <div className="modal">
              <div className="modal-header">
                <h3>{t.reviewCaseModal}{selectedCase.case_number}</h3>
                <button className="close-btn" onClick={() => setShowCaseModal(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="case-details">
                  <p><strong>{t.prosecutorName}:</strong> {selectedCase.prosecutor_name}</p>
                  <p><strong>{t.caseDetails}:</strong> {selectedCase.case_detail}</p>
                  <p><strong>{t.prosecutorNotes}:</strong> {selectedCase.prosecutor_notes}</p>
                  <p><strong>{t.recommendedAction}:</strong> {selectedCase.recommended_action}</p>
                  {selectedCase.prosecution_case_file && (
                    <p>
                      <strong>{t.caseFile}:</strong>
                      <a href={selectedCase.prosecution_case_file} target="_blank" rel="noopener noreferrer">
                        {t.viewFile}
                      </a>
                    </p>
                  )}
                </div>

                <div className="form-group">
                  <label>{t.status}:</label>
                  <select
                    value={caseUpdate.status}
                    onChange={(e) => setCaseUpdate({ ...caseUpdate, status: e.target.value })}
                  >
                    <option value="pending_review">{t.pending_review}</option>
                    <option value="under_review">{t.under_review}</option>
                    <option value="hearing_scheduled">{t.hearing_scheduled}</option>
                    <option value="verdict_given">{t.verdict_given}</option>
                    <option value="case_closed">{t.case_closed}</option>
                    <option value="dismissed">{t.dismissed}</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>{t.judgeRemarks}:</label>
                  <textarea
                    value={caseUpdate.judge_remarks}
                    onChange={(e) => setCaseUpdate({ ...caseUpdate, judge_remarks: e.target.value })}
                    rows="4"
                    placeholder={t.enterRemarks}
                  />
                </div>

                {caseUpdate.status === 'hearing_scheduled' && (
                  <div className="form-group">
                    <label>{t.hearingDate}:</label>
                    <input
                      type="datetime-local"
                      value={caseUpdate.hearing_date}
                      onChange={(e) => setCaseUpdate({ ...caseUpdate, hearing_date: e.target.value })}
                    />
                  </div>
                )}

                {(caseUpdate.status === 'verdict_given' || caseUpdate.status === 'case_closed') && (
                  <>
                    <div className="form-group">
                      <label>{t.verdict}:</label>
                      <textarea
                        value={caseUpdate.verdict}
                        onChange={(e) => setCaseUpdate({ ...caseUpdate, verdict: e.target.value })}
                        rows="4"
                        placeholder={t.enterVerdict}
                      />
                    </div>

                    <div className="form-group">
                      <label>{t.finalDecision}:</label>
                      <input
                        type="text"
                        value={caseUpdate.final_decision}
                        onChange={(e) => setCaseUpdate({ ...caseUpdate, final_decision: e.target.value })}
                        placeholder={t.finalDecisionPlaceholder}
                      />
                    </div>
                  </>
                )}
              </div>
              <div className="modal-footer">
                <button className="btn-cancel" onClick={() => setShowCaseModal(false)}>
                  {t.cancel}
                </button>
                <button
                  className="btn-confirm btn-primary"
                  onClick={updateCaseStatus}
                  disabled={loading}
                >
                  {loading ? t.updating : t.updateCase}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Report Request Modal */}
        {showReportModal && selectedCase && (
          <div className="modal-overlay">
            <div className="modal">
              <div className="modal-header">
                <h3>{t.requestReportModal}{selectedCase.case_number}</h3>
                <button className="close-btn" onClick={() => setShowReportModal(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label>{t.reportType}:</label>
                  <select
                    value={reportRequest.report_type}
                    onChange={(e) => setReportRequest({ ...reportRequest, report_type: e.target.value })}
                  >
                    <option value="">{t.selectReportType}</option>
                    <option value="investigation">{t.investigation}</option>
                    <option value="forensic">{t.forensic}</option>
                    <option value="evidence">{t.evidence}</option>
                    <option value="witness">{t.witness}</option>
                    <option value="medical">{t.medical}</option>
                    <option value="financial">{t.financial}</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>{t.requestFrom}:</label>
                  <select
                    value={reportRequest.requested_from}
                    onChange={(e) => setReportRequest({ ...reportRequest, requested_from: e.target.value })}
                  >
                    <option value="">{t.selectDepartment}</option>
                    <option value="prosecutor">{t.prosecutor}</option>
                    <option value="investigator">{t.investigator}</option>
                    <option value="forensic">{t.forensicTeam}</option>
                    <option value="lawyer">{t.lawyer}</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>{t.urgency}:</label>
                  <select
                    value={reportRequest.urgency}
                    onChange={(e) => setReportRequest({ ...reportRequest, urgency: e.target.value })}
                  >
                    <option value="low">{t.low}</option>
                    <option value="medium">{t.medium}</option>
                    <option value="high">{t.high}</option>
                    <option value="urgent">{t.urgent}</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>{t.deadline}:</label>
                  <input
                    type="datetime-local"
                    value={reportRequest.deadline}
                    onChange={(e) => setReportRequest({ ...reportRequest, deadline: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>{t.requestDetails}:</label>
                  <textarea
                    value={reportRequest.request_details}
                    onChange={(e) => setReportRequest({ ...reportRequest, request_details: e.target.value })}
                    rows="4"
                    placeholder={t.describeRequest}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn-cancel" onClick={() => setShowReportModal(false)}>
                  {t.cancel}
                </button>
                <button
                  className="btn-confirm btn-primary"
                  onClick={requestCaseReport}
                  disabled={!reportRequest.report_type || !reportRequest.requested_from || !reportRequest.request_details || loading}
                >
                  {loading ? t.submitting : t.submitRequest}
                </button>
              </div>
            </div>
          </div>
        )}

       

        {/* Remarks History Modal */}
        {showRemarksModal && selectedCaseForRemarks && (
          <div className="modal-overlay">
            <div className="modal modal-large">
              <div className="modal-header">
                <h3>
                  {t.remarksHistory || 'Remarks History'} - {t.caseNumber}{selectedCaseForRemarks.case_number}
                </h3>
                <button className="close-btn" onClick={() => setShowRemarksModal(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="case-summary">
                  <h4>{t.caseDetails || 'Case Details'}</h4>
                  <p><strong>{t.prosecutor}:</strong> {selectedCaseForRemarks.prosecutor_name}</p>
                  <p><strong>{t.details}:</strong> {selectedCaseForRemarks.case_detail}</p>
                  <p><strong>{t.currentStatus}:</strong> 
                    <span className={`badge ${getStatusBadge(selectedCaseForRemarks.status)}`}>
                      {t[selectedCaseForRemarks.status] || selectedCaseForRemarks.status.replace('_', ' ')}
                    </span>
                  </p>
                </div>

                <div className="modal-tabs">
                  <div className="tab-content">
                    <h4>{t.judgeActions || 'Judge Actions History'}</h4>
                    <div className="remarks-detailed-timeline">
                      {remarksHistory
                        .filter(caseItem => caseItem.case_number === selectedCaseForRemarks.case_number)
                        .flatMap(caseItem => caseItem.remarks_history)
                        .map((remark, index) => (
                          <div key={remark.id} className="detailed-remark-item">
                            <div className="remark-meta">
                              <span className="remark-date">{formatDate(remark.updated_at)}</span>
                              <span className={`status-badge ${getStatusBadge(remark.status)}`}>
                                {t[remark.status] || remark.status.replace('_', ' ')}
                              </span>
                            </div>
                            
                            <div className="remark-details">
                              {remark.judge_remarks && (
                                <div className="detail-section">
                                  <h6>{t.remarks || 'Remarks'}:</h6>
                                  <p>{remark.judge_remarks}</p>
                                </div>
                              )}
                              
                              {remark.judge_decision && (
                                <div className="detail-section">
                                  <h6>{t.decision || 'Decision'}:</h6>
                                  <p>{remark.judge_decision}</p>
                                </div>
                              )}
                              
                              {remark.verdict && (
                                <div className="detail-section">
                                  <h6>{t.verdict || 'Verdict'}:</h6>
                                  <p>{remark.verdict}</p>
                                </div>
                              )}
                              
                              {remark.final_decision && (
                                <div className="detail-section">
                                  <h6>{t.finalDecision || 'Final Decision'}:</h6>
                                  <p>{remark.final_decision}</p>
                                </div>
                              )}
                              
                              {remark.hearing_date && (
                                <div className="detail-section">
                                  <h6>{t.hearingScheduled || 'Hearing Scheduled'}:</h6>
                                  <p>{formatDate(remark.hearing_date)}</p>
                                  {remark.hearing_location && (
                                    <p><strong>{t.location || 'Location'}:</strong> {remark.hearing_location}</p>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>

                    <h4>{t.allCommunications || 'All Communications'}</h4>
                    <div className="communications-detailed">
                      {allCommunications
                        .filter(comm => comm.case_number === selectedCaseForRemarks.case_number)
                        .map((comm, index) => (
                          <div key={`${comm.type}-${comm.id}`} className={`detailed-comm-item ${comm.type}`}>
                            <div className="comm-meta">
                              <span className={`comm-type ${comm.type}`}>
                                {comm.type === 'remark' && '💬 Remark'}
                                {comm.type === 'report_request' && '📋 Report Request'}
                                {comm.type === 'notification' && '🔔 Notification'}
                              </span>
                              <span className="comm-date">{formatDate(comm.timestamp)}</span>
                            </div>
                            <div className="comm-detail">
                              {comm.title && <h6>{comm.title}</h6>}
                              <p>{comm.content}</p>
                              {comm.recipient && (
                                <p><strong>{t.sentTo || 'Sent to'}:</strong> {comm.recipient}</p>
                              )}
                              {comm.status && (
                                <span className={`badge ${getStatusBadge(comm.status)}`}>
                                  {t[comm.status] || comm.status.replace('_', ' ')}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn-cancel" onClick={() => setShowRemarksModal(false)}>
                  {t.close || 'Close'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default JudgeDashboard;