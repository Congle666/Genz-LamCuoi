import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { MainLayout } from "@/components/layout/MainLayout";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { StaffLayout } from "@/components/layout/StaffLayout";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import { FullPageSpinner } from "@/components/ui/Spinner";

const HomePage = lazy(() => import("@/pages/HomePage"));
const ServicesPage = lazy(() => import("@/pages/ServicesPage"));
const ServiceDetailPage = lazy(() => import("@/pages/ServiceDetailPage"));
const LoginPage = lazy(() => import("@/pages/LoginPage"));
const RegisterPage = lazy(() => import("@/pages/RegisterPage"));
const ProfilePage = lazy(() => import("@/pages/ProfilePage"));
const ProjectsPage = lazy(() => import("@/pages/ProjectsPage"));
const ProjectDetailPage = lazy(() => import("@/pages/ProjectDetailPage"));
const FavoritesPage = lazy(() => import("@/pages/FavoritesPage"));

// Admin pages
const AdminDashboardPage = lazy(() => import("@/pages/admin/AdminDashboardPage"));
const AdminServicesPage = lazy(() => import("@/pages/admin/AdminServicesPage"));
const AdminUsersPage = lazy(() => import("@/pages/admin/AdminUsersPage"));
const AdminProjectsPage = lazy(() => import("@/pages/admin/AdminProjectsPage"));
const AdminReviewsPage = lazy(() => import("@/pages/admin/AdminReviewsPage"));
const AdminTeamsPage = lazy(() => import("@/pages/admin/AdminTeamsPage"));
const AdminStaffPage = lazy(() => import("@/pages/admin/AdminStaffPage"));
const AdminTeamLeadersPage = lazy(() => import("@/pages/admin/AdminTeamLeadersPage"));
const AdminAttendancePage = lazy(() => import("@/pages/admin/AdminAttendancePage"));
const AdminPayrollReviewPage = lazy(() => import("@/pages/admin/AdminPayrollReviewPage"));

// Staff/Leader pages (chấm công + bảng lương)
const StaffTimesheetPage = lazy(() => import("@/pages/staff/StaffTimesheetPage"));
const StaffPayrollPage = lazy(() => import("@/pages/staff/StaffPayrollPage"));

function NotFound() {
  return (
    <div className="container-max py-20 text-center">
      <p className="text-6xl font-bold text-blush-500 mb-2">404</p>
      <h1 className="text-2xl font-bold mb-2">Không tìm thấy trang</h1>
      <p className="text-ink-600 mb-6">Đường dẫn bạn truy cập không tồn tại.</p>
      <a href="/" className="text-blush-600 font-medium hover:underline">
        ← Về trang chủ
      </a>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<FullPageSpinner />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Public + user pages dùng MainLayout */}
        <Route element={<MainLayout />}>
          <Route index element={<HomePage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/services/:id" element={<ServiceDetailPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:id" element={<ProjectDetailPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Admin panel dùng AdminLayout riêng (sidebar) */}
        <Route element={<ProtectedRoute requireAdmin />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="services" element={<AdminServicesPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="projects" element={<AdminProjectsPage />} />
            <Route path="reviews" element={<AdminReviewsPage />} />
            <Route path="staff" element={<AdminStaffPage />} />
            <Route path="team-leaders" element={<AdminTeamLeadersPage />} />
            <Route path="attendance" element={<AdminAttendancePage />} />
            <Route path="payroll" element={<AdminPayrollReviewPage />} />
            <Route path="teams" element={<AdminTeamsPage />} />
          </Route>
        </Route>

        {/* Staff/Leader panel — chấm công + bảng lương */}
        <Route element={<ProtectedRoute />}>
          <Route path="/staff" element={<StaffLayout />}>
            <Route index element={<StaffTimesheetPage />} />
            <Route path="timesheet" element={<StaffTimesheetPage />} />
            <Route path="payroll" element={<StaffPayrollPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
