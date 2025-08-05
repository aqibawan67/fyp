import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import Login from './components/Login';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoutes from './admin/AdminRoutes';
import Forensix from './forensic/forensix';
import Investigator from './investigator/investigator';
import LawyerRegister from './lawyer/Lawyer.jsx';
import Userinterface from './userface/useerface.jsx';
import Userlawandcase from './userface/usercasesandlawyer.jsx';
import Lawyerportal from './lawyer/laywyerinterface.jsx';
import Procestor from './prosecutor/pro.jsx'
import JudgeDashboard from './judge/judge.jsx';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/admin/*"
          element={
            <ProtectedRoute allowedRoles={['superadmin', 'usermanager', 'casecreator']}>
              <AdminRoutes />
            </ProtectedRoute>

          }
        />
        <Route
          path="/forensic"
          element={
            <ProtectedRoute allowedRoles={['forensic']}>
              <Forensix />
            </ProtectedRoute>
          }
        />
         <Route
          path="/Investigator"
          element={
            <ProtectedRoute allowedRoles={['investigator']}>
              <Investigator />
            </ProtectedRoute>
          }
        />
        <Route
          path="/lawyer"
          element={
          
              <LawyerRegister />
            
          }
        />
        <Route
          path="/public"
          element={
            
              <Userinterface />
           
          }
          />
          <Route
          path="/usercases"
          ProtectedRoute
          element={
              <ProtectedRoute allowedRoles={['public']}>
                  <Userlawandcase />
              </ProtectedRoute>
          }
        />
        <Route
          path="/lawyerportal"
          element={
            <ProtectedRoute allowedRoles={['lawyer']}>
              <Lawyerportal />
            </ProtectedRoute>
          }
        />
        
        <Route
          path='/prosecutor'
          element={
            <ProtectedRoute allowedRoles={['prosecutor']}>
              <Procestor />
            </ProtectedRoute>
          }
        />
         <Route
          path='/judge'
          element={
            <ProtectedRoute allowedRoles={['judge']}>
              <JudgeDashboard />
            </ProtectedRoute>
          }
        />

           </Routes>
    </Router>
  );
}

export default App;
