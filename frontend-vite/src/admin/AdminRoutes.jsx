import React from 'react';
import { Route, Routes } from 'react-router-dom';
import CreateUser from './CreateUser';
import UserList from './UserList';
import UserDetail from './UserDetail';
import UserManager from './UserManager';
import CaseCreator from './CaseCreator';
import Dashboard from './Dashboard';
import Caselist from './caselist.jsx';
import AdminNavbar from './AdminNavbar';
export default function AdminRoutes() {  return (
    <>
    <AdminNavbar />
    <Routes>
      
      <Route path="create-user" element={<CreateUser />} />
      <Route path="users" element={<UserList />} />
      <Route path="users/:user_id" element={<UserDetail />} />
      <Route path="usermanager" element={<UserManager />} />
      <Route path="casecreator" element={<CaseCreator />} />
      <Route path="dashboard" element={<Dashboard />} />
      <Route path="cases" element={<Caselist />} />
    </Routes></>
  );
}
