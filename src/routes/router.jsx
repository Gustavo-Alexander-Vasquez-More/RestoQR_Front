// filepath: c:\Users\tavov\OneDrive\Desktop\nuew\front-end\src\routes\router.jsx
import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Index from '../Pages';
import QrMenu from '../Pages/qrMenu';
function RouterComponent() {
  return (
    <Routes>
      <Route path="/" element={<Index />} /> {/* Nueva ruta */}
      <Route path="/qr-menu/:id" element={<QrMenu />} /> {/* Nueva ruta para QrMenu */}
    </Routes>
  );
}

export default RouterComponent;