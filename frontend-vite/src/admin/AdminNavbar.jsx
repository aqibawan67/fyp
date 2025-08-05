import React, { useContext, useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import "./Navbar.css";

const translations = {
  en: {
    adminPanel: "Admin Panel",
    dashboard: "Dashboard",
    userManagement: "User Management",
    createCase: "Create Case",
    logout: "Logout",
    changeLanguage: "اردو میں دیکھیں",
    menu: "Menu",
    cases: "Cases list",
  },
  ur: {
    adminPanel: "ایڈمن پینل",
    dashboard: "ڈیش بورڈ",
    userManagement: "صارفین کا انتظام",
    createCase: "نیا کیس",
    logout: "لاگ آؤٹ",
    changeLanguage: "View in English",
    menu: "مینو",
    cases: "کیسز کی فہرست",
  },
};

export default function AdminNavbar({ currentPath }) {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const { language, toggleLanguage } = useLanguage();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const sidebarRef = useRef(null); // Reference for the sidebar
  const toggleButtonRef = useRef(null); // Reference for the toggle button
  const t = translations[language];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const hasAccess = (allowedRoles) => {
    if (!user || !user.role) return false;
    return allowedRoles.includes(user.role);
  };

  const toggleSidebar = () => {
    setIsMenuOpen((prev) => !prev);
  };

  // Close sidebar when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        sidebarRef.current &&
        !sidebarRef.current.contains(event.target) &&
        toggleButtonRef.current &&
        !toggleButtonRef.current.contains(event.target)
      ) {
        setIsMenuOpen(false); // Close the sidebar
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <>
      <button
        ref={toggleButtonRef} // Attach the ref to the toggle button
        className={`menu-toggle ${language === "ur" ? "urdu" : ""}`}
        onClick={toggleSidebar}
      >
        {isMenuOpen ? t.menu + " ✖" : t.menu + " ☰"}
      </button>
      <div
        ref={sidebarRef} // Attach the ref to the sidebar
        className={`admin-sidebar ${
          language === "ur" ? "urdu" : ""
        } ${isMenuOpen ? "show" : "hide"}`}
      >
        <div className="sidebar-title">
          <span>{t.adminPanel}</span>
          <button onClick={toggleLanguage} className="language-btn">
            {t.changeLanguage}
          </button>
        </div>
        <nav>
          <Link
            to="/admin/dashboard"
            className={`nav-link ${
              currentPath === "/admin/dashboard" ? "active" : ""
            }`}
            onClick={toggleSidebar}
          >
            {t.dashboard}
          </Link>

          {hasAccess(["superadmin", "usermanager"]) && (
            <Link
              to="/admin/usermanager"
              className={`nav-link ${
                currentPath === "/admin/usermanager" ? "active" : ""
              }`}
              onClick={toggleSidebar}
            >
              {t.userManagement}
            </Link>
          )}

          {hasAccess(["superadmin", "casecreator"]) && (
            <Link
              to="/admin/casecreator"
              className={`nav-link ${
                currentPath === "/admin/casecreator" ? "active" : ""
              }`}
              onClick={toggleSidebar}
            >
              {t.createCase}
            </Link>
          )}
          {hasAccess(["superadmin", "casecreator"]) && (
            <Link
              to="/admin/cases"
              className={`nav-link ${
                currentPath === "/admin/cases" ? "active" : ""
              }`}
              onClick={toggleSidebar}
            >
              {t.cases}
            </Link>
          )}
        </nav>
        <button onClick={handleLogout} className="nav-link logout-btn">
          {t.logout}
        </button>
      </div>
    </>
  );
}
