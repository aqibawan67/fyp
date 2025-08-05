import React, { useState, useEffect } from "react";
import Select from "react-select";
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useLanguage } from ".././context/LanguageContext";
import "./CaseCreator.css";

// Update initialForm to include separate time field and ensure date works
const initialForm = {
  phone: "",
  case_detail: "",
  date: new Date().toISOString().split('T')[0], // Format: YYYY-MM-DD
  time: new Date().toTimeString().slice(0, 5), // Format: HH:MM
  fir_number: "",
  fir_date: "", // Add separate field for FIR date
  fir_time: "", // Keep the existing fir_time field
  cnic: "",
  case_type: "",
  forensic_needed: false,
  location: "",
  city: "",
  town: "",
  police_station: "",
  status: "pending",
};

const translations = {
  en: {
    title: "Create Case",
    phone: "Client Phone Number (11 digits)",
    caseDetail: "Case Detail",
    firNumber: "FIR Number",
    cnic: "CNIC Number",
   
    caseType: "Case Type",
    forensicNeeded: "Forensic Investigation Required",
    location: "Location",
    selectCity: "Select City",
    selectTown: "Select Town",
    policeStation: "Police Station",
    status: "Status",
    statusOptions: {
      pending: "Pending",
      active: "Active",
      complete: "Complete"
    },
    create: "Create Case",
    cancel: "Cancel",
    loading: "Creating case...",
    success: "Case created successfully!",
    error: {
      phone: "Please enter a valid 11-digit phone number",
      cnic: "Please enter a valid 13-digit CNIC number",
      failed: "Failed to create case.",
      cityRequired: "Please select a city first",
      townRequired: "Please select a town"
    },
    firUpload: "Upload FIR Document",
    noFileChosen: "No file chosen",
    chooseFile: "Choose File",
    sectionBasic: "Basic Information",
    sectionClassification: "Case Classification",
    sectionFir: "FIR Information (Optional)",
    sectionLocation: "Location Details",
    // Add these new translations
    caseDate: "Case Date",
    caseTime: "Case Time",
    firDate: "FIR Date",
    firTime: "FIR Time",
  },
  ur: {
    title: "کیس بنائیں",
    phone: "کلائنٹ کا فون نمبر (11 ہندسے)",
    caseDetail: "کیس کی تفصیل",
    firNumber: "ایف آئی آر نمبر",
    cnic: "شناختی کارڈ نمبر",
    
    caseType: "کیس کی قسم",
    forensicNeeded: "فارینسک تحقیقات درکار ہے",
    location: "مقام",
    selectCity: "شہر منتخب کریں",
    selectTown: "قصبہ منتخب کریں",
    policeStation: "پولیس اسٹیشن",
    status: "حالت",
    statusOptions: {
      pending: "زیر التوا",
      active: "فعال",
      complete: "مکمل"
    },
    create: "کیس بنائیں",
    cancel: "منسوخ کریں",
    loading: "کیس بنایا جا رہا ہے...",
    success: "کیس کامیابی سے بن گیا!",
    error: {
      phone: "براہ کرم 11 ہندسوں کا درست فون نمبر درج کریں",
      cnic: "براہ کرم 13 ہندسوں کا درست شناختی کارڈ نمبر درج کریں",
      failed: "کیس بنانے میں ناکام۔",
      cityRequired: "پہلے شہر منتخب کریں",
      townRequired: "قصبہ منتخب کریں"
    },
    firUpload: "ایف آئی آر دستاویز اپلوڈ کریں",
    noFileChosen: "کوئی فائل منتخب نہیں کی گئی",
    chooseFile: "فائل منتخب کریں",
    sectionBasic: "بنیادی معلومات",
    sectionClassification: "کیس کی درجہ بندی",
    sectionFir: "ایف آئی آر کی معلومات (اختیاری)",
    sectionLocation: "مقام کی تفصیلات",
    // Add these new translations
    caseDate: "کیس کی تاریخ",
    caseTime: "کیس کا وقت",
    firDate: "ایف آئی آر کی تاریخ",
    firTime: "ایف آئی آر کا وقت",
  }
};

const caseTypeOptions = [
  "Theft", "Assault", "Fraud", "Burglary", "Robbery", 
  "Kidnapping", "Murder", "Drug Possession", "Cybercrime", 
  "Domestic Violence", "Identity Theft", "Extortion"
];

export default function CreateCase() {
  const { language } = useLanguage();
  const t = translations[language];
  
  const [form, setForm] = useState(initialForm);
  const [locationData, setLocationData] = useState({
    cities: [],
    city_town_mapping: {},
    town_station_mapping: {}
  });
  
  const [selectedCity, setSelectedCity] = useState(null);
  const [selectedTown, setSelectedTown] = useState(null);
  const [selectedStation, setSelectedStation] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [resetCounter, setResetCounter] = useState(0);
  const [fileName, setFileName] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Derived state - generate options based on selections
  const cityOptions = locationData.cities.map(city => ({ value: city, label: city }));
  
  const townOptions = selectedCity 
    ? (locationData.city_town_mapping[selectedCity.value] || []).map(town => ({ value: town, label: town }))
    : [];
    
  const stationOptions = (selectedCity && selectedTown) 
    ? ((locationData.town_station_mapping[selectedCity.value] || {})[selectedTown.value] || [])
        .map(station => ({ value: station, label: station }))
    : [];

  useEffect(() => {
    // Fetch locations data from API
    setIsLoading(true);
    fetch("http://localhost:8000/caseadmin/locations-data/")
      .then((res) => res.json())
      .then((data) => {
        setLocationData(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Error fetching location data:", err);
        setIsLoading(false);
      });
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;
    
    if (type === 'file') {
      if (files && files[0]) {
        setSelectedFile(files[0]);
        setFileName(files[0].name);
      }
      return;
    }
    
    setForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleCityChange = (selected) => {
    setSelectedCity(selected);
    
    // Clear town and police station when city changes
    setSelectedTown(null);
    setSelectedStation(null);
    
    setForm(prev => ({
      ...prev,
      city: selected ? selected.value : "",
      town: "",
      police_station: ""
    }));
  };

  const handleTownChange = (selected) => {
    setSelectedTown(selected);
    
    // Clear police station when town changes
    setSelectedStation(null);
    
    setForm(prev => ({
      ...prev,
      town: selected ? selected.value : "",
      police_station: ""
    }));
  };

  const handleStationChange = (selected) => {
    setSelectedStation(selected);
    setForm(prev => ({
      ...prev,
      police_station: selected ? selected.value : ""
    }));
  };

  const validatePhone = (phone) => {
    const phoneRegex = /^[\d]{11}$/;
    return phoneRegex.test(phone);
  };

  const validateCNIC = (cnic) => {
    if (!cnic) return true; // Optional field
    const cnicRegex = /^[0-9]{5}-[0-9]{7}-[0-9]{1}$|^[0-9]{13}$/;
    return cnicRegex.test(cnic);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validations
    if (!validatePhone(form.phone)) {
      toast.error(t.error.phone);
      return;
    }

    if (form.cnic && !validateCNIC(form.cnic)) {
      toast.error(t.error.cnic);
      return;
    }
    
    if (!form.city) {
      toast.error(t.error.cityRequired);
      return;
    }
    
    if (!form.town) {
      toast.error(t.error.townRequired);
      return;
    }

    const loadingToast = toast.loading(t.loading);

    try {
      // Create FormData to handle file upload
      const formData = new FormData();
      
      // Add all form fields to FormData
      Object.keys(form).forEach(key => {
        // Skip the time field since we'll combine it with date
        if (key !== 'time') {
          formData.append(key, form[key]);
        }
      });
      
      // Format the date+time for the backend
      // This creates a proper ISO datetime string that Django can parse
      const dateTimeStr = `${form.date}T${form.time}:00`;
      formData.append('datetime', dateTimeStr);
      
      // Add file if selected
      if (selectedFile) {
        formData.append("fir_upload", selectedFile);
      }

      const res = await fetch("http://localhost:8000/caseadmin/cases/create/", {
        method: "POST",
        body: formData,
      });
      
      if (res.ok) {
        toast.update(loadingToast, {
          render: t.success,
          type: "success",
          isLoading: false,
          autoClose: 3000
        });
        
        // Reset form
        const now = new Date();
        setForm({
          ...initialForm, 
          date: now.toISOString().split('T')[0],
          time: now.toTimeString().slice(0, 5)
        });
        setSelectedCity(null);
        setSelectedTown(null);
        setSelectedStation(null);
        setSelectedFile(null);
        setFileName("");
        setResetCounter(prev => prev + 1);
      } else {
        const data = await res.json();
        throw new Error(data.detail || t.error.failed);
      }
    } catch (error) {
      toast.update(loadingToast, {
        render: error.message,
        type: "error",
        isLoading: false,
        autoClose: 3000
      });
    }
  };

  return (
    <div className="pageWrapper">
      <ToastContainer 
        position={language === 'ur' ? "top-left" : "top-right"}
        theme="dark"
        autoClose={3000}
      />
      <div className={`container ${language === 'ur' ? 'rtl' : 'ltr'}`}>
        <h2 className="header">{t.title}</h2>
        
        {isLoading ? (
          <div className="loadingContainer">
            <div className="spinner"></div>
            <p>Loading form data...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="form" encType="multipart/form-data">
            
            {/* Basic Information */}
            <div className="sectionTitle">{t.sectionBasic}</div>
            <div className="inputGroup">
              <input
                className="input"
                name="phone"
                placeholder={t.phone}
                value={form.phone}
                onChange={handleChange}
                pattern="[0-9]{11}"
                required
              />
              <div className="dateTimeGroup">
                <div className="dateInputContainer">
                  <label className="inputLabel">{t.caseDate}</label>
                  <input
                    className="input dateInput"
                    name="date"
                    type="date"
                    value={form.date}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="timeInputContainer">
                  <label className="inputLabel">{t.caseTime}</label>
                  <input
                    className="input timeInput"
                    name="time"
                    type="time"
                    value={form.time}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </div>

            
            <div className="inputGroup">
              <textarea
                className="textArea"
                name="case_detail"
                placeholder={t.caseDetail}
                value={form.case_detail}
                onChange={handleChange}
                required
              ></textarea>
            </div>

            {/* Case Type and FIR Information */}
            <div className="sectionTitle">{t.sectionClassification}</div>
            <div className="inputGroup">
              <select
                className="select"
                name="case_type"
                value={form.case_type}
                onChange={handleChange}
              >
                <option value="">{t.caseType}</option>
                {caseTypeOptions.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
              
              <div className="checkboxContainer">
                <label className="checkboxLabel">
                  <input
                  style={{ color: "white" }}
                    type="checkbox"
                    name="forensic_needed"
                    checked={form.forensic_needed}
                    onChange={handleChange}
                    className="checkboxInput"
                  />
                  <span className="checkboxText">{t.forensicNeeded}</span>
                </label>
              </div>
            </div>
            
            {/* FIR Details */}
            <div className="sectionTitle">{t.sectionFir}</div>
            <div className="inputGroup">
              <input
                className="input"
                name="fir_number"
                placeholder={t.firNumber}
                value={form.fir_number}
                onChange={handleChange}
              />
              <input
                className="input"
                name="cnic"
                placeholder={t.cnic}
                value={form.cnic}
                onChange={handleChange}
              />
            </div>

            {/* FIR Date and Time */}
            <div className="inputGroup">
              <div className="dateTimeGroup">
                <div className="dateInputContainer">
                  <label className="inputLabel">{t.firDate}</label>
                  <input
                    className="input dateInput"
                    name="fir_date"
                    type="date"
                    value={form.fir_date}
                    onChange={handleChange}
                  />
                </div>
                <div className="timeInputContainer">
                  <label className="inputLabel">{t.firTime}</label>
                  <input
                    className="input timeInput"
                    name="fir_time"
                    type="time"
                    value={form.fir_time}
                    onChange={handleChange}
                  />
                </div>
              </div>
              
              <div className="fileInputContainer">
                <label className="fileInputLabel">
                  <span>{fileName || t.noFileChosen}</span>
                  <div className="fileButton">{t.chooseFile}</div>
                  <input
                    type="file"
                    name="fir_upload"
                    onChange={handleChange}
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    className="fileInput"
                  />
                </label>
              </div>
            </div>

            {/* Location Information */}
            <div className="sectionTitle">{t.sectionLocation}</div>
            <div className="inputGroup">
              <input
                className="input"
                name="location"
                placeholder={t.location}
                value={form.location}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="inputGroup">
              {/* City dropdown - shows all cities */}
              <Select
                key={`city-select-${resetCounter}`}
                options={cityOptions}
                onChange={handleCityChange}
                value={selectedCity}
                placeholder={t.selectCity}
                isClearable
                className="reactSelect"
                isSearchable
                isDisabled={isLoading}
              />
              
              {/* Town dropdown - shows only towns for selected city */}
              <Select
                key={`town-select-${resetCounter}`}
                options={townOptions}
                onChange={handleTownChange}
                value={selectedTown}
                placeholder={t.selectTown}
                isClearable
                className="reactSelect"
                isSearchable
                isDisabled={!selectedCity || townOptions.length === 0}
              />
            </div>
            
            <div className="inputGroup">
              {/* Police Station dropdown - shows only stations for selected town */}
              <Select
                key={`station-select-${resetCounter}`}
                options={stationOptions}
                onChange={handleStationChange}
                value={selectedStation}
                placeholder={t.policeStation}
                isClearable
                className="reactSelect"
                isSearchable
                isDisabled={!selectedTown || stationOptions.length === 0}
              />
              
              {/* Status dropdown */}
              <select
                className="select"
                name="status"
                value={form.status}
                onChange={handleChange}
                required
              >
                <option value="pending">{t.statusOptions.pending}</option>
                <option value="active">{t.statusOptions.active}</option>
                <option value="complete">{t.statusOptions.complete}</option>
              </select>
            </div>
            
            {/* Form Actions */}
            <div className="buttonGroup">
              <button type="submit" className="button primaryButton">
                {t.create}
              </button>
              <button 
                type="button" 
                className="button secondaryButton"
                onClick={() => {
                  setForm({...initialForm, date: new Date().toISOString().split('T')[0]});
                  setSelectedCity(null);
                  setSelectedTown(null);
                  setSelectedStation(null);
                  setSelectedFile(null);
                  setFileName("");
                }}
              >
                {t.cancel}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}