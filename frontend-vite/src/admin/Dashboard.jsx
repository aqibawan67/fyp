import React, { useEffect, useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import './Dashboard.css';
import { useLanguage } from "../context/LanguageContext.jsx";
import { AuthContext } from "../context/AuthContext";

const translations = {
  en: {
    adminDashboard: "Admin Dashboard",
    welcomeMessage: "Welcome to the Justice Management System",
    quickActions: "Quick Actions",
    systemOverview: "System Overview",
    caseStatistics: "Case Statistics",
    totalCases: "Total Cases",
    pendingCases: "Pending Cases",
    activeCases: "Active Cases",
    completedCases: "Completed Cases",
    progress: "Progress",
    manageUsers: "Manage Users",
    createCase: "Create New Case",
    viewReports: "View Reports",
    systemSettings: "System Settings",
    recentActivity: "Recent Activity",
    reportProblem: "Report a Problem",
    userManagement: "User Management",
    caseManagement: "Case Management",
    caseslist: "Cases List"
  },
  ur: {
    adminDashboard: "ایڈمن ڈیش بورڈ",
    welcomeMessage: "انصاف کے نظام میں خوش آمدید",
    quickActions: "فوری اعمال",
    systemOverview: "سسٹم کا جائزہ",
    caseStatistics: "کیس کی رپورٹ",
    totalCases: "کل کیسز",
    pendingCases: "زیر التواء کیسز",
    activeCases: "فعال کیسز",
    completedCases: "مکمل کیسز",
    progress: "پیش قدمی",
    manageUsers: "صارفین کا انتظام",
    createCase: "نیا کیس بنائیں",
    viewReports: "رپورٹس دیکھیں",
    systemSettings: "سسٹم کی ترتیبات",
    recentActivity: "حالیہ سرگرمی",
    reportProblem: "مسئلہ کی اطلاع دیں",
    userManagement: "صارف مینجمنٹ",
    caseManagement: "کیس مینجمنٹ",
    caseslist: "کیسز کی فہرست"
  }
};

export default function Dashboard() {
  const [stats, setStats] = useState({ total: 0, pending: 0, active: 0, complete: 0, progress: 0 });
  const [recentCases, setRecentCases] = useState([]);
  const { language } = useLanguage();
  const { user } = useContext(AuthContext);
  const t = translations[language];
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await axios.get('http://localhost:8000/caseadmin/cases/stats/');
        setStats(response.data);
      } catch (error) {
        console.error('Failed to fetch case stats:', error);
      }
    };

    const fetchRecentCases = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:8000/caseadmin/cases/stats/', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setRecentCases(response.data.slice(0, 5)); // Get last 5 cases
      } catch (error) {
        console.error('Failed to fetch recent cases:', error);
      }
    };

    fetchStats();
    fetchRecentCases();
  }, []);

  const hasAccess = (allowedRoles) => {
    if (!user || !user.role) return false;
    return allowedRoles.includes(user.role);
  };

  return (
    <div className={`dashboard-container ${language === 'ur' ? 'urdu' : ''}`}>
      <div className={`dashboard-content ${language === 'ur' ? 'urdu' : ''}`}>
        {/* Website Name */}
        <div className="website-name">
          <h1>EvidenceGuard</h1>
        </div>

        {/* Dashboard Header */}
        <div className="dashboard-header">
          <h1>{t.adminDashboard}</h1>
          <p className="welcome-message">{t.welcomeMessage}</p>
          {user && user.role && (
            <p className="user-role">
              {language === "en" ? `Role: ${user.role}` : `کردار: ${user.role}`}
            </p>
          )}
        </div>

        {/* Quick Actions Section */}
        <div className="quick-actions-section">
          <h2>{t.quickActions}</h2>
          <div className="action-cards">
            {hasAccess(["superadmin", "usermanager"]) && (
              <Link to="/admin/usermanager" className="action-card">
                <div className="card-icon">👥</div>
                <h3>{t.manageUsers}</h3>
                <p>{t.userManagement}</p>
              </Link>
            )}

            {hasAccess(["superadmin", "casecreator"]) && (
              <Link to="/admin/casecreator" className="action-card">
                <div className="card-icon">📝</div>
                <h3>{t.createCase}</h3>
                <p>{t.caseManagement}</p>
              </Link>
            )}
            {hasAccess(["superadmin", "casecreator"]) && (
              <Link to="/admin/cases" className="action-card">
                <div className="card-icon">📝</div>
                <h3>{t.caseslist}</h3>
                <p>{t.caseManagement}</p>
              </Link>
            )}

            <div className="action-card" onClick={() => alert('Settings feature coming soon!')}>
              <div className="card-icon">⚙️</div>
              <h3>{t.systemSettings}</h3>
              <p>Configure System</p>
            </div>
          </div>
        </div>

        {/* Statistics Section */}
        <div className="statistics-section">
          <h2>{t.caseStatistics}</h2>
          <div className="stats-grid">
            <div className="stat-card total">
              <div className="stat-number">{stats.total}</div>
              <div className="stat-label">{t.totalCases}</div>
            </div>
            <div className="stat-card pending">
              <div className="stat-number">{stats.pending}</div>
              <div className="stat-label">{t.pendingCases}</div>
            </div>
            <div className="stat-card active">
              <div className="stat-number">{stats.active}</div>
              <div className="stat-label">{t.activeCases}</div>
            </div>
            <div className="stat-card completed">
              <div className="stat-number">{stats.complete}</div>
              <div className="stat-label">{t.completedCases}</div>
            </div>
          </div>
          
          {/* Progress Chart */}
          <div className="chart-container">
            <div className="progress-chart">
              <div className="chart-title">{t.progress}: {stats.progress}%</div>
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${stats.progress}%` }}
                ></div>
              </div>
              <div className="chart-legend">
                <div className="legend-item">
                  <span className="legend-color pending"></span>
                  <span>{t.pendingCases}: {stats.pending}</span>
                </div>
                <div className="legend-item">
                  <span className="legend-color active"></span>
                  <span>{t.activeCases}: {stats.active}</span>
                </div>
                <div className="legend-item">
                  <span className="legend-color completed"></span>
                  <span>{t.completedCases}: {stats.complete}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity Section */}
        <div className="recent-activity-section">
          <h2>{t.recentActivity}</h2>
          <div className="activity-list">
            {recentCases.length > 0 ? (
              recentCases.map((caseItem, index) => (
                <div key={index} className="activity-item">
                  <div className="activity-icon">📋</div>
                  <div className="activity-content">
                    <div className="activity-title">Case #{caseItem.id}</div>
                    <div className="activity-description">{caseItem.title || 'Case created'}</div>
                    <div className="activity-time">{new Date(caseItem.created_at).toLocaleDateString()}</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="no-activity">No recent activity</div>
            )}
          </div>
        </div>

        {/* Support Section */}
        <div className="support-section">
          <button 
            className="support-button" 
            onClick={() => alert('Support team contacted!')}
          >
            {t.reportProblem}
          </button>
        </div>
      </div>
    </div>
  );
}
