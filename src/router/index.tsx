import { lazy, Suspense } from "react";
import { createBrowserRouter, Outlet } from "react-router-dom";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { AuthLayout } from "@/layouts/AuthLayout";
import { AppLayout } from "@/layouts/AppLayout";
import { ProtectedRoute } from "@/components/shared/ProtectedRoute";

import { LoginPage } from "@/pages/auth/LoginPage";
import { RegisterPage } from "@/pages/auth/RegisterPage";
import { DashboardPage } from "@/pages/student/DashboardPage";
import { BiletsPage } from "@/pages/student/BiletsPage";
import { AttemptPage } from "@/pages/student/AttemptPage";
import { ProgressPage } from "@/pages/student/ProgressPage";
import { SubscriptionPage } from "@/pages/student/SubscriptionPage";
import { GroupsPage } from "@/pages/teacher/GroupsPage";
import { TestLinksPage } from "@/pages/teacher/TestLinksPage";
import { TopicsPage } from "@/pages/admin/TopicsPage";
import { QuestionsPage } from "@/pages/admin/QuestionsPage";
import { BiletsPage as AdminBiletsPage } from "@/pages/admin/BiletsPage";
import { ApplicationsPage } from "@/pages/admin/ApplicationsPage";
import { PlansPage } from "@/pages/admin/PlansPage";
import { TeacherApplicationPage } from "@/pages/student/TeacherApplicationPage";
import { StudentTopicsPage } from "@/pages/student/TopicsPage";
// Foydali / road-signs are code-split so their JS + images load only on demand.
const FoydaliPage = lazy(() => import("@/pages/student/FoydaliPage").then((m) => ({ default: m.FoydaliPage })));
const RoadSignsPage = lazy(() => import("@/pages/student/RoadSignsPage").then((m) => ({ default: m.RoadSignsPage })));
import { AvtomaktablarPage } from "@/pages/student/AvtomaktablarPage";
import { ProfilePage } from "@/pages/student/ProfilePage";
import { TestLinkPublicPage } from "@/pages/public/TestLinkPublicPage";
import { UsersPage } from "@/pages/admin/UsersPage";
const AdminRoadSignsPage = lazy(() => import("@/pages/admin/RoadSignsPage").then((m) => ({ default: m.RoadSignsPage })));
import { PaymentsPage } from "@/pages/admin/PaymentsPage";

export const router = createBrowserRouter([
  {
    path: "/t/:code",
    element: <TestLinkPublicPage />,
  },
  {
    element: <AuthLayout />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
    ],
  },
  {
    element: <AppLayout />,
    children: [
      // Public (guests allowed): dashboard shell + Foydali
      { path: "/", element: <DashboardPage /> },
      { path: "/dashboard", element: <DashboardPage /> },
      { path: "/foydali", element: <Suspense fallback={<PageLoader />}><FoydaliPage /></Suspense> },
      { path: "/foydali/yol-belgilari", element: <Suspense fallback={<PageLoader />}><RoadSignsPage /></Suspense> },
      // Everything below requires login
      {
        element: (
          <ProtectedRoute>
            <Outlet />
          </ProtectedRoute>
        ),
        children: [
      { path: "/avtomaktablar", element: <AvtomaktablarPage /> },
      { path: "/profil", element: <ProfilePage /> },
      { path: "/bilets", element: <BiletsPage /> },
      { path: "/attempts/:id", element: <AttemptPage /> },
      { path: "/progress", element: <ProgressPage /> },
      { path: "/subscription", element: <SubscriptionPage /> },
      { path: "/teacher-application", element: <TeacherApplicationPage /> },
      { path: "/topics", element: <StudentTopicsPage /> },
      {
        path: "/teacher/groups",
        element: (
          <ProtectedRoute roles={["Teacher", "Admin", "SuperAdmin", "Owner"]}>
            <GroupsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/teacher/test-links",
        element: (
          <ProtectedRoute roles={["Teacher", "Admin", "SuperAdmin", "Owner"]}>
            <TestLinksPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/admin/topics",
        element: (
          <ProtectedRoute roles={["Admin", "SuperAdmin", "Owner"]}>
            <TopicsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/admin/questions",
        element: (
          <ProtectedRoute roles={["Admin", "SuperAdmin", "Owner"]}>
            <QuestionsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/admin/bilets",
        element: (
          <ProtectedRoute roles={["Admin", "SuperAdmin", "Owner"]}>
            <AdminBiletsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/admin/road-signs",
        element: (
          <ProtectedRoute roles={["Admin", "SuperAdmin", "Owner"]}>
            <Suspense fallback={<PageLoader />}><AdminRoadSignsPage /></Suspense>
          </ProtectedRoute>
        ),
      },
      {
        path: "/admin/applications",
        element: (
          <ProtectedRoute roles={["Admin", "SuperAdmin", "Owner"]}>
            <ApplicationsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/admin/plans",
        element: (
          <ProtectedRoute roles={["Admin", "SuperAdmin", "Owner"]}>
            <PlansPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/admin/users",
        element: (
          <ProtectedRoute roles={["Owner"]}>
            <UsersPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/admin/payments",
        element: (
          <ProtectedRoute roles={["Owner"]}>
            <PaymentsPage />
          </ProtectedRoute>
        ),
      },
        ],
      },
    ],
  },
]);
