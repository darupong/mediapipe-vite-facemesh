import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "@/pages/Home";
import FaceMeshPage from "@/pages/FaceMesh";
import HandsPage from "@/pages/Hands";
import SelfieSegmentationPage from "@/pages/SelfieSegmentation";
import HairSegmentationPage from "@/pages/HairSegmentation";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/facemesh" element={<FaceMeshPage />} />
        <Route path="/hands" element={<HandsPage />} />
        <Route path="/segmentation" element={<SelfieSegmentationPage />} />
        <Route path="/hair" element={<HairSegmentationPage />} />
      </Routes>
    </Router>
  );
}
