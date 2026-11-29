import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom';
import { ConsoleLayout, type ConsoleTab } from '@/components/ConsoleLayout';
import { TransitionProvider } from '@/components/PageTransition';
import { Launch } from '@/pages/Launch';
import { MyCargo } from '@/pages/MyCargo';
import { CargoHistory } from '@/pages/CargoHistory';
import { GoodsChecker } from '@/pages/GoodsChecker';
import { MerchantProfilePage } from '@/pages/MerchantProfile';
import { TransporterBids, TransporterCombine, TransporterHome, TransporterPath, TransporterRequests, TransporterShell } from '@/pages/Transporter';
import { TransporterTruck } from '@/pages/TransporterTruck';
import { AdminRequests } from '@/pages/AdminRequests';
import { TrucksMapPage } from '@/pages/TrucksMapPage';
import { AvailableLoads } from '@/pages/AvailableLoads';
import { AddCargo } from '@/pages/AddCargo';
import { ShareLoads } from '@/pages/ShareLoads';
import { Reports } from '@/pages/Reports';
import { AdminProblems } from '@/pages/AdminProblems';
import { ProfileNudge } from '@/components/ProfileNudge';

const merchantTabs: ConsoleTab[] = [
  { to: '/merchant', label: 'My cargo', end: true },
  { to: '/merchant/loads', label: 'Add cargo' },
  { to: '/merchant/safety', label: 'Safe to load together?' },
  { to: '/merchant/combine', label: 'Combine cargo' },
  { to: '/merchant/history', label: 'Cargo history' },
  { to: '/merchant/profile', label: 'Profile' },
];

const transporterTabs: ConsoleTab[] = [
  { to: '/transporter', label: 'Home', end: true },
  { to: '/transporter/requests', label: 'Requests' },
  { to: '/transporter/combine', label: 'Combine cargo' },
  { to: '/transporter/bids', label: 'Bids' },
  { to: '/transporter/path', label: 'Path' },
  { to: '/transporter/profile', label: 'My profile' },
];

const adminTabs: ConsoleTab[] = [
  { to: '/admin/warnings', label: 'Warnings' },
  { to: '/admin/cargo', label: 'Cargo' },
  { to: '/admin/fleet', label: 'Live fleet' },
  { to: '/admin/problems', label: 'Problems' },
  { to: '/admin/reports', label: 'Reports' },
];

export default function App() {
  return (
    <BrowserRouter>
      <TransitionProvider>
      <Routes>
        <Route index element={<Launch />} />

        <Route path="merchant" element={<ConsoleLayout roleLabel="Merchant" tabs={merchantTabs} notice={<ProfileNudge />} />}>
          <Route index element={<MyCargo />} />
          <Route path="loads" element={<AddCargo />} />
          <Route path="safety" element={<GoodsChecker />} />
          <Route path="combine" element={<ShareLoads />} />
          {/* Transport cost now lives inside Combine cargo. */}
          <Route path="cost" element={<Navigate to="/merchant/combine" replace />} />
          <Route path="history" element={<CargoHistory />} />
          <Route path="profile" element={<MerchantProfilePage />} />
        </Route>

        <Route path="transporter" element={<TransporterShell tabs={transporterTabs} />}>
          <Route index element={<TransporterHome />} />
          <Route path="requests" element={<TransporterRequests />} />
          <Route path="combine" element={<TransporterCombine />} />
          <Route path="loads" element={<Navigate to="/transporter/combine" replace />} />
          <Route path="freight" element={<Navigate to="/transporter/requests" replace />} />
          <Route path="share" element={<Navigate to="/transporter/combine" replace />} />
          <Route path="bids" element={<TransporterBids />} />
          <Route path="path" element={<TransporterPath />} />
          <Route path="profile" element={<TransporterTruck />} />
          <Route path="truck" element={<Navigate to="/transporter/profile" replace />} />
          <Route path="trips" element={<Navigate to="/transporter" replace />} />
          <Route path="return-loads" element={<Navigate to="/transporter" replace />} />
        </Route>

        <Route path="admin" element={<ConsoleLayout roleLabel="Admin console" tabs={adminTabs} />}>
          <Route index element={<Navigate to="/admin/warnings" replace />} />
          <Route path="warnings" element={<AdminRequests />} />
          <Route path="cargo" element={<AvailableLoads />} />
          <Route path="fleet" element={<TrucksMapPage />} />
          <Route path="problems" element={<AdminProblems />} />
          <Route path="reports" element={<Reports />} />
          {/* Old addresses of removed or renamed pages. */}
          <Route path="requests" element={<Navigate to="/admin/warnings" replace />} />
          <Route path="loads" element={<Navigate to="/admin/cargo" replace />} />
          <Route path="assign" element={<Navigate to="/admin/warnings" replace />} />
          <Route path="combine" element={<Navigate to="/admin/warnings" replace />} />
          <Route path="safety" element={<Navigate to="/admin/warnings" replace />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </TransitionProvider>
    </BrowserRouter>
  );
}
