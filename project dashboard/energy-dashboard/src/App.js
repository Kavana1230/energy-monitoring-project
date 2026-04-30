// App.js
import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LoginPage from './LoginPage';
import Front1 from './Front1';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/Front1" element={<Front1 />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
