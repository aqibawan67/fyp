import React, { useContext, useRef, useEffect, useState } from 'react';
import './styles/admin.css';
import { AuthContext } from '../context/AuthContext';
import { LanguageContext } from '../context/LanguageContext';

export default function Navbar() {
  const { user } = useContext(AuthContext);
  const { language } = useContext(LanguageContext);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // Sidebar starts closed
  const sidebarRef = useRef(null); // Reference for the sidebar
  const toggleButtonRef = useRef(null); // Reference for the toggle button

  const links = [
    { path: '/admin/create-user', label: language === 'en' ? 'Create User' : 'صارف بنائیں', roles: ['superadmin'] },
    { path: '/admin/users', label: language === 'en' ? 'User List' : 'صارفین کی فہرست', roles: ['superadmin', 'usermanager'] },
    { path: '/admin/users/:user_id', label: language === 'en' ? 'User Detail' : 'صارف کی تفصیل', roles: ['superadmin', 'usermanager'] },
    { path: '/usermanager', label: language === 'en' ? 'User Manager' : 'صارف مینیجر', roles: ['superadmin', 'usermanager'] },
    { path: '/casecreator', label: language === 'en' ? 'Case Creator' : 'کیس تخلیق کار', roles: ['superadmin', 'casecreator'] },
  ];

  // Close sidebar when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Check if the click is outside both the sidebar and the toggle button
      if (
        sidebarRef.current &&
        !sidebarRef.current.contains(event.target) &&
        toggleButtonRef.current &&
        !toggleButtonRef.current.contains(event.target)
      ) {
        setIsSidebarOpen(false); // Close the sidebar
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <>
      {/* Menu Toggle Button */}
      <button
        ref={toggleButtonRef} // Attach the ref to the toggle button
        className="menu-toggle"
        onClick={() => setIsSidebarOpen((prev) => !prev)} // Toggle sidebar visibility
      >
        {isSidebarOpen ? '✖' : '☰'}
      </button>

      {/* Sidebar */}
      {isSidebarOpen && (
        <div
          ref={sidebarRef} // Attach the ref to the sidebar
          className={`admin-sidebar ${language === 'ur' ? 'urdu' : ''}`}
        >
          <div className="sidebar-title">
            <span>{language === 'en' ? 'Admin Panel' : 'ایڈمن پینل'}</span>
          </div>
          <nav>
            <ul className="navbar-links">
              {links.map(
                (link) =>
                  user &&
                  link.roles.includes(user.role) && (
                    <li key={link.path} className="nav-link">
                      <a href={link.path}>{link.label}</a>
                    </li>
                  )
              )}
            </ul>
          </nav>
        </div>
      )}
    </>
  );
}
