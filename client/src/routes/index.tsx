import { Navigate, Route, Routes } from "react-router-dom";

import { MainLayout } from "../components/MainLayout";
import { CampaignsPage } from "../pages/CampaignsPage";
import { DashboardPage } from "../pages/DashboardPage";
import { DonatePage } from "../pages/DonatePage";
import { IdentityPage } from "../pages/IdentityPage";
import { HomePage } from "../pages/HomePage";

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        <Route index element={<HomePage />} />
        <Route path="identity" element={<IdentityPage />} />
        <Route path="campaigns" element={<CampaignsPage />} />
        <Route path="donate" element={<DonatePage />} />
        <Route path="dashboard" element={<DashboardPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/identity" replace />} />
    </Routes>
  );
}

