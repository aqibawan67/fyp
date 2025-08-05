import React, { useEffect, useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import "./UserManager.css";
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Define translations at the top level
const translations = {  en: {
  
    title: "User Management",
    addUser: "Add User",
    email: "Email",
    username: "Username",
    password: "Password",
    role: "Select Role",
    userManager: "User Manager",
    caseCreator: "Case Creator",
    investigator: "Investigator",
    forensic: "Forensic",
    cnic: "CNIC",
    city: "City",
    policeStation: "Police Station",
    towns: "Towns",
    actions: "Actions",
    edit: "Edit",
    delete: "Delete",
    cancel: "Cancel",
    save: "Save",
    search: "Search users...",
    createUser: "Create User",
    newUser: "New User",
    saving: "Saving..."
  },  ur: {
    title: "صارف مینجمنٹ",
    addUser: "صارف شامل کریں",
    email: "ای میل",
    username: "صارف نام",
    forensic: "فورینزک",
    password: "پاس ورڈ",
    role: "کردار منتخب کریں",
    userManager: "صارف مینیجر",
    caseCreator: "کیس کریٹر",
    investigator: "تفتیش کار",
    cnic: "شناختی کارڈ",
    city: "شہر",
    policeStation: "پولیس اسٹیشن",
    towns: "قصبے",
    actions: "اعمال",
    edit: "ترمیم",
    delete: "حذف",
    cancel: "منسوخ",
    save: "محفوظ",
    search: "صارفین تلاش کریں...",
    createUser: "صارف بنائیں",
    newUser: "نیا صارف",
    saving: "محفوظ کر رہا ہے..."
  }
};

export default function UserManager() {
  const { user, logout } = useContext(AuthContext); 
  const { language } = useLanguage();
  const t = translations[language];
  
  // Responsive state
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const isMobile = windowWidth <= 480;
  const isTablet = windowWidth <= 768 && windowWidth > 480;

  // Handle window resize
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Use token from localStorage
  const token = localStorage.getItem('token');
  // Debug logs to help diagnose 403 issues
  console.log("Current auth token:", token);
  console.log("Current user details:", user);
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [editUser, setEditUser] = useState(null);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  
  const [form, setForm] = useState({
    email: "",
    username: "",
    password: "",
    role: "",
    city: "",
    police_station: "",
    towns: "",
    cnic: ""
  });

  const [addForm, setAddForm] = useState({
    email: "",
    username: "",
    password: "",
    role: "",
    city: "",
    police_station: "",
    towns: "",
    cnic: ""
  });

  // Fetch users
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        if (!token) {
          throw new Error('No authentication token available');
        }

        const res = await fetch("http://localhost:8000/api/admin/users/", {
          method: 'GET',
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          }
        });

        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }

        const data = await res.json();
        setUsers(data);
        setFilteredUsers(data);
      } catch (error) {
        console.error('Error fetching users:', error);
        alert("Failed to load users");
        if (error.message.includes('authentication')) {
          logout();
        }
      }
    };

    fetchUsers();
  }, [logout, token, message]);

  // Search functionality
  useEffect(() => {
    const results = users.filter(user => {
      const searchLower = searchTerm.toLowerCase();
      return (
        user.email?.toLowerCase().includes(searchLower) ||
        user.username?.toLowerCase().includes(searchLower) ||
        user.cnic?.toString().includes(searchTerm) ||
        user.city?.toLowerCase().includes(searchLower) ||
        user.police_station?.toLowerCase().includes(searchLower)
      );
    });
    setFilteredUsers(results);
  }, [searchTerm, users]);

  // Handle edit
  const handleEdit = user => {
    setEditUser(user.id);
    setForm({ 
      ...user, 
      towns: (user.towns || []).join(", "),
      cnic: user.cnic // Include CNIC in edit form
    });
    setMessage("");
  };

  // Handle update
  const handleUpdate = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      if (form.cnic && !/^\d{13}$/.test(form.cnic)) {
        throw new Error("CNIC must be 13 digits");
      }

      const payload = {
        ...form,
        towns: form.towns.split(",").map(t => t.trim()),
        cnic: form.cnic ? parseInt(form.cnic) : null
      };

      const res = await fetch(`http://localhost:8000/api/admin/users/${editUser}/`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || "Update failed");
      }

      const updatedUsers = users.map(u => 
        u.id === editUser ? { ...u, ...payload } : u
      );
      setUsers(updatedUsers);
      setFilteredUsers(updatedUsers);
      
      alert("User updated successfully");
      setEditUser(null);
      setMessage("User updated successfully");
    } catch (error) {
      alert(error.message || "Failed to update user");
      console.error('Error updating user:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle delete
  const handleDelete = async id => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    
    try {
      const res = await fetch(`http://localhost:8000/api/admin/users/${id}/`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (!res.ok) throw new Error('Failed to delete user');
      
      setUsers(users.filter(u => u.id !== id));
      setFilteredUsers(filteredUsers.filter(u => u.id !== id));
      alert("User deleted successfully");
      setMessage("User deleted successfully");
    } catch (error) {
      alert("Failed to delete user");
      console.error('Error deleting user:', error);
    }
  };

  // Handle add user
  const [isCreating, setIsCreating] = useState(false);

  const handleAddChange = (e) => {
    setAddForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };
  const handleAddUser = async e => {
    e.preventDefault();
    setIsCreating(true);

    try {
      if (!addForm.email || !addForm.username || !addForm.password || !addForm.role) {
        toast.error("Email, username, password, and role are required");
        setIsCreating(false);
        return;
      }

      if (addForm.cnic && !/^\d{13}$/.test(addForm.cnic)) {
        toast.error("CNIC must be 13 digits");
        setIsCreating(false);
        return;
      }

      const payload = {
        ...addForm,
        towns: addForm.towns ? addForm.towns.split(",").map(t => t.trim()) : [],
        cnic: addForm.cnic ? parseInt(addForm.cnic) : null
      };

      const res = await fetch("http://localhost:8000/api/admin/create-user/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const data = await res.json();
        if (data.email) {
          toast.error("Email already in use");
        } else if (data.cnic) {
          toast.error("CNIC already in use");
        } else {
          toast.error(data.detail || "Failed to create user");
        }
        throw new Error(data.detail || "Failed to create user");
      }

      toast.success("User created successfully");
      setMessage("User created successfully");
      setShowAdd(false);
      setAddForm({
        email: "", username: "", password: "", role: "",
        city: "", police_station: "", towns: "", cnic: ""
      });
    } catch (error) {
      console.error('Error creating user:', error);
    } finally {
      setIsCreating(false);
    }
  };  // Updated getContainerStyles function to handle edge cases
  const getContainerClass = () => {
    let containerClass = "container";

    if (language === "ur") {
      containerClass += " containerRTL";
    }

    if (isTablet) {
      containerClass += language === "ur" ? " containerTabletRTL" : " containerTablet";
    }

    if (isMobile) {
      containerClass += " containerMobile";
    }

    return containerClass;
  };

  // Ensure table and form elements adjust dynamically
  return (
    <div className={getContainerClass()}>
      <div className={`header ${isMobile ? "headerMobile" : ""}`}>
        <h2>{t.title}</h2>
        <button
          onClick={() => setShowAdd(true)}
          className={`addButton ${isMobile ? "addButtonMobile" : ""}`}
        >
          {t.addUser}
        </button>
      </div>

      <div className="searchContainer">
        <input
          type="text"
          placeholder={t.search}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="searchInput"
        />
      </div>

      {showAdd && (
        <form
          onSubmit={handleAddUser}
          className={`form ${isMobile ? "formMobile" : ""} ${isTablet ? "formTablet" : ""}`}
        >
          <h3>{t.newUser}</h3>
          <div className={`formGrid ${isMobile ? "formGridMobile" : ""}`}>
            <input
              className="input"
              name="cnic"
              placeholder={t.cnic}
              value={addForm.cnic}
              onChange={handleAddChange}
              required
            />

            <input 
              className="input"
              name="email" 
              placeholder={t.email}
              value={addForm.email} 
              onChange={handleAddChange} 
              required 
            />
            <input 
              className="input"
              name="username" 
              placeholder={t.username}
              value={addForm.username} 
              onChange={handleAddChange} 
              required 
            />
            <input 
              className="input"
              name="password" 
              type="password" 
              placeholder={t.password}
              value={addForm.password} 
              onChange={handleAddChange} 
              required 
            />
            <select 
              className="input"
              name="role" 
              value={addForm.role} 
              onChange={handleAddChange} 
              required 
            >
              <option value="">{t.role}</option>
              <option value="usermanager">{t.userManager}</option>
              <option value="casecreator">{t.caseCreator}</option>
              <option value="investigator">{t.investigator}</option>
              <option value="forensic">{t.forensic}</option>
            </select>
            <input 
              className="input"
              name="city" 
              placeholder={t.city}
              value={addForm.city} 
              onChange={handleAddChange} 
            />
            <input 
              className="input"
              name="police_station" 
              placeholder={t.policeStation}
              value={addForm.police_station} 
              onChange={handleAddChange} 
            />
            <input 
              className="input"
              name="towns" 
              placeholder={t.towns}
              value={addForm.towns} 
              onChange={handleAddChange} 
            />
          </div>
          <div className="actionButtonsContainer">
            <button
              type="submit"
              className="actionButton"
              style={{ backgroundColor: "#4CAF50", color: "white", marginTop: "1rem", width: "auto" }}
              disabled={isCreating}
            >
              {isCreating ? t.saving : t.createUser}
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="cancelButton"
              style={{ marginTop: "1rem", width: "auto" }}
            >
              {t.cancel}
            </button>
          </div>
        </form>
      )}

      {message && <div className="message">{message}</div>}

      <div className={`tableContainer ${isMobile ? "tableContainerMobile" : ""}`}>
        <table className="table">
          <thead>
            <tr>
              <th className="th">{t.cnic}</th>
              <th className="th">{t.email}</th>
              <th className="th">{t.username}</th>
              <th className="th">{t.role}</th>
              <th className="th">{t.city}</th>
              <th className="th">{t.policeStation}</th>
              <th className="th">{t.towns}</th>
              <th className="th">{t.actions}</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((u) => (
              editUser === u.id ? (
                <tr key={u.id}>
                  <td className="td">
                    <input 
                      className="input"
                      value={form.cnic || ''}
                      onChange={e => setForm({ ...form, cnic: e.target.value })} 
                      placeholder={t.cnic}
                    />
                  </td>
                  <td className="td">
                    <input 
                      className="input"
                      value={form.email} 
                      onChange={e => setForm({ ...form, email: e.target.value })} 
                    />
                  </td>
                  <td className="td">
                    <input 
                      className="input"
                      value={form.username} 
                      onChange={e => setForm({ ...form, username: e.target.value })} 
                    />
                  </td>
                  <td className="td">
                    <select 
                      className="input"
                      value={form.role} 
                      onChange={e => setForm({ ...form, role: e.target.value })}
                    >
                      <option value="usermanager">{t.userManager}</option>
                      <option value="casecreator">{t.caseCreator}</option>
                      <option value="investigator">{t.investigator}</option>
                    </select>
                  </td>
                  <td className="td">
                    <input 
                      className="input"
                      value={form.city} 
                      onChange={e => setForm({ ...form, city: e.target.value })} 
                    />
                  </td>
                  <td className="td">
                    <input 
                      className="input"
                      value={form.police_station} 
                      onChange={e => setForm({ ...form, police_station: e.target.value })} 
                    />
                  </td>
                  <td className="td">
                    <input 
                      className="input"
                      value={form.towns} 
                      onChange={e => setForm({ ...form, towns: e.target.value })} 
                    />
                  </td>
                  <td className="td">
                    <div className={`actionButtonsContainer ${isMobile ? "actionButtonsContainerMobile" : ""}`}>
                      <button 
                        onClick={handleUpdate}
                        className="saveButton"
                        disabled={isLoading}
                      >
                        {isLoading ? t.saving : t.save}
                      </button>
                      <button 
                        onClick={() => setEditUser(null)}
                        className="cancelButton"
                        disabled={isLoading}
                      >
                        {t.cancel}
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                <tr key={u.id}>
                  <td className="td">{u.cnic}</td>
                  <td className="td">{u.email}</td>
                  <td className="td">{u.username}</td>
                  <td className="td">{u.role}</td>
                  <td className="td">{u.city}</td>
                  <td className="td">{u.police_station}</td>
                  <td className="td">{(u.towns || []).join(", ")}</td>
                  <td className="td">
                    <div className={`actionButtonsContainer ${isMobile ? "actionButtonsContainerMobile" : ""}`}>
                      <button 
                        onClick={() => handleEdit(u)}
                        className="actionButton editButton"
                      >
                        {t.edit}
                      </button>
                      <button 
                        onClick={() => handleDelete(u.id)}
                        className="actionButton deleteButton"
                      >
                        {t.delete}
                      </button>
                    </div>
                  </td>
                </tr>
              )
            ))}      </tbody>
      </table>
      </div>
      <ToastContainer />
    </div>
  );
}