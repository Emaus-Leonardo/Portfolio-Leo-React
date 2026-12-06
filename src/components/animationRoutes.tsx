import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Landing from "../pages/Landing";
import Work from "../pages/Work";
import CaseStudy from "../pages/CaseStudy";
import AboutMe from "../pages/AboutMe";

const AnimationRoutes = () => (
  <Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/work" element={<Work />} />
    <Route path="/work/:slug" element={<CaseStudy />} />
    <Route path="/about" element={<AboutMe />} />

    {/* Desktop mode is switched off for now: re-add <Route path="/desktop" element={<MySkills />} /> to bring it back. */}
    <Route path="/desktop" element={<Navigate to="/" replace />} />

    {/* Legacy URLs */}
    <Route path="/myskills" element={<Navigate to="/" replace />} />
    <Route path="/projects" element={<Navigate to="/#projects" replace />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default AnimationRoutes;
