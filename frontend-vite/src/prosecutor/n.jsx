// Create components/Navbar.jsx
import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import NotificationBell from '../components/NotificationBell';
import './Navbar.css';

const Navbar = ({ userRole, userId }) => {
  const { user, logout } = useContext(AuthContext);
  const { language, toggleLanguage } = useLanguage(); // Only get language and toggleLanguage

  // Create local translations for navbar
  const navbarTranslations = {
    en: {
      justiceSystem: "Justice System",
      dashboard: "Dashboard",
      prosecutor: "Prosecutor",
      judge: "Judge",
      investigator: "Investigator",
      forensic: "Forensic Expert",
      lawyer: "Lawyer",
      publicUser: "Public User",
      caseAdmin: "Case Admin",
      profile: "Profile",
      settings: "Settings",
      help: "Help",
      logout: "Logout",
      confirmLogout: "Are you sure you want to logout?",
      user: "User",
    },
    ur: {
      justiceSystem: "انصاف کا نظام",
      dashboard: "ڈیش بورڈ",
      prosecutor: "پراسیکیوٹر",
      judge: "جج",
      investigator: "تحقیقات",
      forensic: "فرانزک ماہر",
      lawyer: "وکیل",
      publicUser: "عوامی صارف",
      caseAdmin: "کیس ایڈمن",
      profile: "پروفائل",
      settings: "ترتیبات",
      help: "مدد",
      logout: "لاگ آؤٹ",
      confirmLogout: "کیا آپ واقعی لاگ آؤٹ کرنا چاہتے ہیں؟",
      user: "صارف",
    }
  };

  // Get translation function for current language
  const t = (key) => {
    return navbarTranslations[language]?.[key] || navbarTranslations['en']?.[key] || key;
  };

  const handleLogout = () => {
    if (window.confirm(t('confirmLogout'))) {
      logout();
    }
  };

  const getRoleDisplayName = (role) => {
    const roleNames = {
      prosecutor: t('prosecutor'),
      judge: t('judge'),
      investigator: t('investigator'),
      forensic: t('forensic'),
      lawyer: t('lawyer'),
      publicuser: t('publicUser'),
      caseadmin: t('caseAdmin')
    };
    return roleNames[role] || role;
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        {/* Logo/Brand */}
        <div className="navbar-brand">
          <div className="brand-icon">⚖️</div>
          <div className="brand-text">
            <h2>EvidenceGuard</h2>
            <span className="role-indicator">
              {getRoleDisplayName(userRole)} {t('dashboard')}
            </span>
          </div>
        </div>

        {/* Center - Navigation Links (Optional) */}
        <div className="navbar-nav">
          {/* Add navigation links here if needed */}
        </div>

        {/* Right Side Actions */}
        <div className="navbar-actions">
          {/* Language Toggle */}
          <button 
            className="language-toggle"
            onClick={toggleLanguage}
            title={language === 'en' ? 'Switch to Urdu' : 'Switch to English'}
          >
            <span className="language-flag">
              {language === 'en' ? '🇵🇰' : '🇺🇸'}
            </span>
            <span className="language-text">
              {language === 'en' ? 'اردو' : 'ENG'}
            </span>
          </button>

          {/* Notification Bell */}
          <NotificationBell 
            userId={userId}
            userRole={userRole}
            apiBaseUrl="http://localhost:8000"
          />

          {/* User Profile Dropdown */}
          <div className="user-profile-dropdown">
            <div className="user-profile-trigger">
              <div className="user-avatar">
                {user?.username?.charAt(0).toUpperCase() || '👤'}
              </div>
              <div className="user-info">
                <span className="user-name">{user?.username || t('user')}</span>
                <span className="user-role">{getRoleDisplayName(userRole)}</span>
              </div>
              <div className="dropdown-arrow">▼</div>
            </div>
            
            <div className="user-dropdown-menu">
              <div className="dropdown-header">
                <div className="user-details">
                  <strong>{user?.username}</strong>
                  <small>{user?.email}</small>
                  <span className="role-badge">{getRoleDisplayName(userRole)}</span>
                </div>
              </div>
              
              <div className="dropdown-divider"></div>
              
              <div className="dropdown-items">
               

                
                
              </div>
              
              <div className="dropdown-divider"></div>
              
              <button className="dropdown-item logout-item" onClick={handleLogout}>
                <span className="item-icon">🚪</span>
                {t('logout')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;