import { Route, Routes } from 'react-router-dom';
import AdminLayout from '../components/layout/AdminLayout';
import PublicLayout from '../components/layout/PublicLayout';
import StudentLayout from '../components/layout/StudentLayout';
import AdminDashboardPage from '../pages/admin/DashboardPage';
import CompetitionListPage from '../pages/admin/CompetitionListPage';
import CompetitionCreatePage from '../pages/admin/CompetitionCreatePage';
import CompetitionEditPage from '../pages/admin/CompetitionEditPage';
import AdminCompetitionDetailPage from '../pages/admin/CompetitionDetailPage';
import CategoryListPage from '../pages/admin/CategoryListPage';
import AdminGalleryPage from '../pages/admin/AdminGalleryPage';
import AdminRegistrationPage from '../pages/admin/AdminRegistrationPage';
import AdminTeamApprovalPage from '../pages/admin/AdminTeamApprovalPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
import ForbiddenPage from '../pages/errors/ForbiddenPage';
import NotFoundPage from '../pages/errors/NotFoundPage';
import StudentDashboardPage from '../pages/student/DashboardPage';
import ExploreCompetitionPage from '../pages/student/ExploreCompetitionPage';
import StudentCompetitionDetailPage from '../pages/student/CompetitionDetailPage';
import LandingPage from '../pages/public/LandingPage';
import AchievementDetailPage from '../pages/public/AchievementDetailPage';
import AchievementListPage from '../pages/public/AchievementListPage';
import GalleryPage from '../pages/public/GalleryPage';
import PublicPortfolioPage from '../pages/public/PublicPortfolioPage';
import StudentRegistrationsPage from '../pages/student/RegistrationsPage';
import StudentCreateTeamPage from '../pages/student/StudentCreateTeamPage';
import StudentTeamsPage from '../pages/student/StudentTeamsPage';
import StudentInvitationsPage from '../pages/student/StudentInvitationsPage';
import StudentSubmissionPage from '../pages/student/StudentSubmissionPage';
import AdminSubmissionPage from '../pages/admin/AdminSubmissionPage';
import AdminAchievementVerificationPage from '../pages/admin/AdminAchievementVerificationPage';
import StudentAchievementPage from '../pages/student/StudentAchievementPage';
import StudentProfilePage from '../pages/student/StudentProfilePage';
import AdminMentorAssignmentPage from '../pages/admin/AdminMentorAssignmentPage';
import MentorDashboardPage from '../pages/admin/MentorDashboardPage';
import TeamDetailPage from '../pages/student/TeamDetailPage';
import NotificationsPage from '../pages/NotificationsPage';
import StudentCalendarPage from '../pages/student/StudentCalendarPage';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import AdminUsersPage from '../pages/admin/AdminUsersPage';
import PembinaLayout from '../components/layout/PembinaLayout';
import PembinaProfilePage from '../pages/pembina/PembinaProfilePage';
import OrganizerLayout from '../components/layout/OrganizerLayout';
import OrganizerDashboardPage from '../pages/organizer/OrganizerDashboardPage';
import AccountProfilePage from '../pages/AccountProfilePage';
import AnalyticsPage from '../pages/admin/AnalyticsPage';
import AuditLogsPage from '../pages/admin/AuditLogsPage';

export default function AppRouter() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/competitions" element={<ExploreCompetitionPage />} />
        <Route path="/competitions/:slug" element={<StudentCompetitionDetailPage />} />
        <Route path="/achievements" element={<AchievementListPage />} />
        <Route path="/achievements/:id" element={<AchievementDetailPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/portfolio/:slug" element={<PublicPortfolioPage />} />
      </Route>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
      <Route path="/403" element={<ForbiddenPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<RoleRoute allowedRoles={['mahasiswa']} />}>
          <Route path="/student" element={<StudentLayout />}>
            <Route path="dashboard" element={<StudentDashboardPage />} />
            <Route path="profile" element={<StudentProfilePage />} />
            <Route path="registrations" element={<StudentRegistrationsPage />} />
            <Route path="teams" element={<StudentTeamsPage />} />
            <Route path="teams/:id" element={<TeamDetailPage />} />
            <Route path="teams/create" element={<StudentCreateTeamPage />} />
            <Route path="invitations" element={<StudentInvitationsPage />} />
            <Route path="submissions" element={<StudentSubmissionPage />} />
            <Route path="achievements" element={<StudentAchievementPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="calendar" element={<StudentCalendarPage />} />
          </Route>
        </Route>
        <Route element={<RoleRoute allowedRoles={['admin_pka', 'super_admin', 'verifier', 'pimpinan', 'prodi']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route element={<RoleRoute allowedRoles={['admin_pka', 'super_admin', 'verifier', 'pimpinan', 'prodi']} />}>
              <Route path="analytics" element={<AnalyticsPage />} />
            </Route>
            <Route element={<RoleRoute allowedRoles={['admin_pka', 'super_admin']} />}>
              <Route path="audit-logs" element={<AuditLogsPage />} />
            </Route>
            <Route element={<RoleRoute allowedRoles={['admin_pka', 'super_admin']} />}>
              <Route path="competitions" element={<CompetitionListPage />} />
              <Route path="competitions/create" element={<CompetitionCreatePage />} />
              <Route path="competitions/:id" element={<AdminCompetitionDetailPage />} />
              <Route path="competitions/:id/edit" element={<CompetitionEditPage />} />
              <Route path="categories" element={<CategoryListPage />} />
              <Route path="gallery" element={<AdminGalleryPage />} />
              <Route path="registrations" element={<AdminRegistrationPage />} />
              <Route path="teams" element={<AdminTeamApprovalPage />} />
              <Route path="mentors" element={<AdminMentorAssignmentPage />} />
              <Route path="submissions" element={<AdminSubmissionPage />} />
            </Route>
            <Route element={<RoleRoute allowedRoles={['super_admin']} />}>
              <Route path="users" element={<AdminUsersPage />} />
            </Route>
            <Route element={<RoleRoute allowedRoles={['admin_pka', 'super_admin', 'verifier']} />}>
              <Route path="mentor/teams" element={<MentorDashboardPage />} />
              <Route path="mentor/teams/:teamId" element={<MentorDashboardPage />} />
            </Route>
            <Route element={<RoleRoute allowedRoles={['admin_pka', 'super_admin', 'verifier']} />}>
              <Route path="achievements" element={<AdminAchievementVerificationPage />} />
            </Route>
          </Route>
          <Route path="/admin/profile" element={<AdminLayout />}>
            <Route index element={<AccountProfilePage />} />
          </Route>
          <Route path="/verifier/profile" element={<AdminLayout />}>
            <Route index element={<AccountProfilePage />} />
          </Route>
          <Route path="/pimpinan/profile" element={<AdminLayout />}>
            <Route index element={<AccountProfilePage />} />
          </Route>
          <Route path="/prodi/profile" element={<AdminLayout />}>
            <Route index element={<AccountProfilePage />} />
          </Route>
        </Route>
        <Route element={<RoleRoute allowedRoles={['pembina']} />}>
          <Route path="/pembina" element={<PembinaLayout />}>
            <Route path="dashboard" element={<MentorDashboardPage basePath="/pembina/teams" />} />
            <Route path="teams" element={<MentorDashboardPage basePath="/pembina/teams" />} />
            <Route path="teams/:teamId" element={<MentorDashboardPage basePath="/pembina/teams" />} />
            <Route path="profile" element={<PembinaProfilePage />} />
          </Route>
        </Route>
        <Route element={<RoleRoute allowedRoles={['competition_organizer']} />}>
          <Route path="/organizer" element={<OrganizerLayout />}>
            <Route path="dashboard" element={<OrganizerDashboardPage />} />
            <Route path="profile" element={<AccountProfilePage />} />
            <Route path="competitions" element={<CompetitionListPage />} />
            <Route path="competitions/create" element={<CompetitionCreatePage />} />
            <Route path="competitions/:id" element={<AdminCompetitionDetailPage />} />
            <Route path="competitions/:id/edit" element={<CompetitionEditPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}