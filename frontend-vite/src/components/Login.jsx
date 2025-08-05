import React, { useState, useContext } from 'react';
import axios from 'axios';
import './Login.css';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { LanguageContext } from '../context/LanguageContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [userId, setUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const { language, toggleLanguage } = useContext(LanguageContext);

  const handleLogin = async () => {
    setLoading(true);
    try {
      const response = await axios.post('http://localhost:8000/api/login/', {
        email,
        password,
      });
      setOtpSent(true);
      setUserId(response.data.user_id);
      toast.success(response.data.detail);
    } catch (error) {
      console.error(error);
      toast.error('Failed to login. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setLoading(true);
    try {
      const response = await axios.post('http://localhost:8000/api/verify-otp/', {
        user_id: userId,
        otp,
      });
      console.log(response.data);
      localStorage.setItem('token', response.data.token);
      toast.success('Login successful!');
      const userRole = response.data.role;
    
    switch(userRole) {
      // Admin roles - redirect to admin dashboard
      case 'superadmin':
      case 'usermanager':
      case 'casecreator':
        window.location.href = '/admin/dashboard';
        break;
        
      // Forensic expert
      case 'forensic':
        window.location.href = '/forensic';
        break;
        
      // Investigator
      case 'investigator':
        window.location.href = '/Investigator';
        break;
        
      // Lawyer
      case 'lawyer':
        window.location.href = '/lawyerportal';
        break;
        
      // Public/Citizen
      case 'public':
      case 'citizen':
        window.location.href = '/public';
        break;
        
      // Prosecutor
      case 'prosecutor':
        window.location.href = '/prosecutor';
        break;
        
      // Judge
      case 'judge':
        window.location.href = '/judge';
        break;
        
      default:
        // For undefined roles, redirect to public interface
        window.location.href = '/'
    }
    
  } catch (error) {
    console.error(error);
    toast.error(language === 'en' ? 'Failed to verify OTP. Please try again.' : 'او ٹی پی کی تصدیق ناکام۔ دوبارہ کوشش کریں۔');
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="login-container">
      <h1>EVidence GUard</h1>
      <button onClick={toggleLanguage} className="language-btn">
        {language === 'en' ? 'اردو' : 'English'}
      </button>
      <h2>{language === 'en' ? 'Login' : 'لاگ ان'}</h2>
      {!otpSent ? (
        <>
          <div className="form-group">
            <label htmlFor="email">{language === 'en' ? 'Email' : 'ای میل'}</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={language === 'en' ? 'Enter your email' : 'اپنا ای میل درج کریں'}
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">{language === 'en' ? 'Password' : 'پاس ورڈ'}</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={language === 'en' ? 'Enter your password' : 'اپنا پاس ورڈ درج کریں'}
            />
          </div>
          <button onClick={handleLogin} className="btn" disabled={loading}>{language === 'en' ? 'Login' : 'لاگ ان'}</button>
        </>
      ) : (
        <>
          <div className="form-group">
            <label htmlFor="otp">{language === 'en' ? 'OTP' : 'او ٹی پی'}</label>
            <input
              type="text"
              id="otp"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder={language === 'en' ? 'Enter the OTP' : 'او ٹی پی درج کریں'}
            />
          </div>
          <button onClick={handleVerifyOtp} className="btn" disabled={loading}>{language === 'en' ? 'Verify OTP' : 'او ٹی پی کی تصدیق کریں'}</button>
        </>
      )}
    </div>
  );
}