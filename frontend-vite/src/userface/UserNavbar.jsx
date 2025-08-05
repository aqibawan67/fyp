import React, { useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export default function UserNavbar({name}) {
  const { user, logout } = useContext(AuthContext);
  const { language, toggleLanguage } = useLanguage();
  const [showProfile, setShowProfile] = useState(false);

  const t = {
    en: { website: "EvidenceGuard", logout: "Logout", hello: "Hello", urdu: "اردو", english: "English" },
    ur: { website: "ایویڈینس گارڈ", logout: "لاگ آؤٹ", hello: "خوش آمدید", urdu: "اردو", english: "انگریزی" }
  }[language];

  return (
    <nav className="navbar">
      <div className="navbar__brand">{t.website}</div>
      <div className="navbar__actions">
        <button className="navbar__lang-btn" onClick={toggleLanguage}>
          {language === "en" ? t.urdu : t.english}
        </button>
        {user && (
          <div className="navbar__profile">
            <span className="navbar__avatar" onClick={() => setShowProfile(v => !v)}>
              {user.name ? user.name[0].toUpperCase() : "U"}
            </span>
            {showProfile && (
              <div className="navbar__dropdown">
                <div className="navbar__dropdown-item">{t.hello}, {name ? name : "null"}</div>
                <button className="navbar__dropdown-item navbar__logout" onClick={logout}>{t.logout}</button>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}