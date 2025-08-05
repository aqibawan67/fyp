import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom"; // Import useNavigate for navigation
import { useLanguage } from "../context/LanguageContext"; // Import Language Context
import "./CreateCase.css";

const translations = {
  en: {
    header: "Cases List",
    searchPlaceholder: "Search cases (min 5 characters)...",
    loading: "Loading cases...",
    error: "An error occurred while fetching cases.",
    viewAssignedUsers: "View Assigned Users",
    backToList: "Back to Cases List",
    backToDashboard: "Back to Dashboard", // Added translation for back to dashboard
    assignedUsersHeader: "Assigned User Details for Case ID",
    phone: "Phone",
    caseDetail: "Case Detail",
    date: "Date",
    location: "Location",
    city: "City",
    town: "Town",
    policeStation: "Police Station",
    id: "ID",
    username: "Name",
    email: "Email",
    role: "Role",
    selectPoliceStation: "Filter by Police Station", // Changed translation for police station filter
    selectCity: "Filter by City", // Added translation for city filter
    selectDate: "Filter by Date", // New translation
  },
  ur: {
    header: "کیس کی فہرست",
    searchPlaceholder: "کیس تلاش کریں (کم از کم 5 حروف)...",
    loading: "کیس لوڈ ہو رہے ہیں...",
    error: "کیسز حاصل کرنے میں خرابی ہوئی۔",
    viewAssignedUsers: "تفویض کردہ صارفین دیکھیں",
    backToList: "کیس کی فہرست پر واپس جائیں",
    backToDashboard: "ڈیش بورڈ پر واپس جائیں", // Added translation for back to dashboard
    assignedUsersHeader: "کیس آئی ڈی کے لیے تفویض کردہ صارف کی تفصیلات",
    phone: "فون",
    caseDetail: "کیس کی تفصیل",
    date: "تاریخ",
    location: "مقام",
    city: "شہر",
    town: "قصبہ",
    policeStation: "پولیس اسٹیشن",
    id: "شناخت",
    username: "نام",
    email: "ای میل",
    role: "کردار",
    selectPoliceStation: "پولیس اسٹیشن کے ذریعے فلٹر کریں", // Changed translation for police station filter
    selectCity: "شہر کے ذریعے فلٹر کریں", // Added translation for city filter
    selectDate: "تاریخ کے ذریعے فلٹر کریں", // New translation
  },
};

export default function CreateCase() {
  const { language } = useLanguage(); // Get language
  const t = translations[language]; // Get translations based on selected language
  const navigate = useNavigate(); // Initialize useNavigate for navigation

  const [cases, setCases] = useState([]);
  const [filteredCases, setFilteredCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [assignedUserDetails, setAssignedUserDetails] = useState(null);
  const [selectedCase, setSelectedCase] = useState(null);
  const [policeStationFilter, setPoliceStationFilter] = useState(""); // State for police station filter
  const [cityFilter, setCityFilter] = useState(""); // State for city filter
  const [dateFilter, setDateFilter] = useState(""); // State for date filter

  useEffect(() => {
    // Fetch cases from the endpoint
    fetch("http://localhost:8000/caseadmin/cases/list/")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Failed to fetch cases: ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        setCases(data); // Set the cases data
        setFilteredCases(data); // Initialize filtered cases
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  const handleSearch = (e) => {
    const term = e.target.value;
    setSearchTerm(term);

    if (term.length >= 5) {
      const filtered = cases.filter((caseItem) =>
        Object.values(caseItem).some((value) =>
          value.toString().toLowerCase().includes(term.toLowerCase())
        )
      );
      setFilteredCases(filtered);
    } else {
      setFilteredCases(cases); // Reset to all cases if search term is less than 5 characters
    }
  };

  const handlePoliceStationFilter = (station) => {
    setPoliceStationFilter(station);

    if (station) {
      const filtered = cases.filter(
        (caseItem) => caseItem.police_station === station
      );
      setFilteredCases(filtered);
    } else {
      setFilteredCases(cases); // Reset to all cases if no station is selected
    }
  };

  const handleCityFilter = (city) => {
    setCityFilter(city);

    if (city) {
      const filtered = cases.filter((caseItem) => caseItem.city === city);
      setFilteredCases(filtered);
    } else {
      setFilteredCases(cases); // Reset to all cases if no city is selected
    }
  };

  const handleDateFilter = (date) => {
    setDateFilter(date);

    if (date) {
      const filtered = cases.filter((caseItem) => caseItem.date === date);
      setFilteredCases(filtered);
    } else {
      setFilteredCases(cases); // Reset to all cases if no date is selected
    }
  };

  const fetchAssignedUserDetails = (caseItem) => {
    fetch(
      `http://localhost:8000/caseadmin/cases/check-assigned/?case_id=${caseItem.id}`
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error(
            `Failed to fetch assigned user details: ${response.status}`
          );
        }
        return response.json();
      })
      .then((data) => {
        setAssignedUserDetails(data); // Set the assigned user details
        setSelectedCase(caseItem); // Set the selected case
      })
      .catch((err) => {
        console.error("Error fetching assigned user details:", err);
      });
  };

  const handleBackToList = () => {
    setSelectedCase(null); // Reset the selected case
    setAssignedUserDetails(null); // Clear assigned user details
  };

  const handleBackToDashboard = () => {
    navigate("/admin/dashboard"); // Navigate to the dashboard route
  };

  return (
    <div className="create-case-container">
      <button className="back-button" onClick={handleBackToDashboard}>
        {t.backToDashboard}
      </button>
      <h2 className="header">{t.header}</h2>
      {!selectedCase && (
        <div className="filters-container">
          <div className="search-filter">
            <input
              type="text"
              className="search-input"
              placeholder={t.searchPlaceholder}
              value={searchTerm}
              onChange={handleSearch}
            />
          </div>
          <div className="dropdown-filter">
            <select
              className="police-station-filter"
              onChange={(e) => handlePoliceStationFilter(e.target.value)}
            >
              <option value="">{t.selectPoliceStation}</option>
              {Array.from(new Set(cases.map((caseItem) => caseItem.police_station)))
                .filter((station) => station) // Filter out empty or null values
                .map((station) => (
                  <option key={station} value={station}>
                    {station}
                  </option>
                ))}
            </select>
          </div>
          <div className="dropdown-filter">
            <select
              className="city-filter"
              onChange={(e) => handleCityFilter(e.target.value)}
            >
              <option value="">{t.selectCity}</option>
              {Array.from(new Set(cases.map((caseItem) => caseItem.city)))
                .filter((city) => city) // Filter out empty or null values
                .map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
            </select>
          </div>
          <div className="date-filter">
            <input
              type="date"
              className="date-input"
              onChange={(e) => handleDateFilter(e.target.value)}
            />
          </div>
        </div>
      )}
      {loading && <p className="loading">{t.loading}</p>}
      {error && <p className="error">{t.error}</p>}
      {!loading && !error && !selectedCase && (
        <table className="cases-table">
          <thead>
            <tr>
              <th>{t.id}</th>
              <th>{t.phone}</th>
              <th>{t.caseDetail}</th>
              <th>{t.date}</th>
              <th>{t.location}</th>
              <th>{t.city}</th>
              <th>{t.town}</th>
              <th>{t.policeStation}</th>
              <th>{t.viewAssignedUsers}</th>
            </tr>
          </thead>
          <tbody>
            {filteredCases.map((caseItem) => (
              <tr key={caseItem.id}>
                <td>{caseItem.id}</td>
                <td>{caseItem.phone}</td>
                <td>{caseItem.case_detail}</td>
                <td>{caseItem.date}</td>
                <td>{caseItem.location}</td>
                <td>{caseItem.city}</td>
                <td>{caseItem.town}</td>
                <td>{caseItem.police_station}</td>
                <td>
                  <button
                    className="assigned-button"
                    onClick={() => fetchAssignedUserDetails(caseItem)}
                  >
                    {t.viewAssignedUsers}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {selectedCase && assignedUserDetails && (
        <div className="assigned-user-details">
          <h3>
            {t.assignedUsersHeader}: {selectedCase.id}
          </h3>
          <table className="assigned-user-table">
            <thead>
              <tr>
                <th>{t.id}</th>
                <th>{t.username}</th>
                <th>{t.email}</th>
                <th>{t.role}</th>
                <th>{t.policeStation}</th>
                <th>{t.city}</th>
              </tr>
            </thead>
            <tbody>
              {assignedUserDetails.map((user) => (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>{user.username}</td>
                  <td>{user.email}</td>
                  <td>{user.role}</td>
                  <td>{user.police_station}</td>
                  <td>{user.city}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3 className="header">Cases Assigned to Users</h3>
          <table className="cases-table">
            <thead>
              <tr>
                <th>{t.id}</th>
                <th>{t.phone}</th>
                <th>{t.caseDetail}</th>
                <th>{t.date}</th>
                <th>{t.location}</th>
                <th>{t.city}</th>
                <th>{t.town}</th>
                <th>{t.policeStation}</th>
              </tr>
            </thead>
            <tbody>
              {filteredCases
                .filter((caseItem) =>
                  caseItem.assigned_to.some((userId) =>
                    assignedUserDetails.some((user) => user.id === userId)
                  )
                )
                .map((caseItem) => (
                  <tr key={caseItem.id}>
                    <td>{caseItem.id}</td>
                    <td>{caseItem.phone}</td>
                    <td>{caseItem.case_detail}</td>
                    <td>{caseItem.date}</td>
                    <td>{caseItem.location}</td>
                    <td>{caseItem.city}</td>
                    <td>{caseItem.town}</td>
                    <td>{caseItem.police_station}</td>
                  </tr>
                ))}
            </tbody>
          </table>

          <button className="back-button" onClick={handleBackToList}>
            {t.backToList}
          </button>
        </div>
      )}
    </div>
  );
}