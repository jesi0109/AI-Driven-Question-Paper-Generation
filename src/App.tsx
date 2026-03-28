import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/useAuth";

// Lazy load pages
const LandingPage = lazy(() => import("./pages/LandingPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const SignupPage = lazy(() => import("./pages/SignupPage"));
const DashboardHome = lazy(() => import("./pages/DashboardHome"));
const UploadNotesPage = lazy(() => import("./pages/UploadNotesPage"));
const YoutubeLecturesPage = lazy(() => import("./pages/YoutubeLecturesPage"));
const GeneratePaperPage = lazy(() => import("./pages/GeneratePaperPage"));
const PapersHistoryPage = lazy(() => import("./pages/PapersHistoryPage"));
const AnnouncementsPage = lazy(() => import("./pages/AnnouncementsPage"));
const ChatbotPage = lazy(() => import("./pages/ChatbotPage"));
const StudentMaterialsPage = lazy(() => import("./pages/StudentMaterialsPage"));
const AnalyzePapersPage = lazy(() => import("./pages/AnalyzePapersPage"));
const DashboardLayout = lazy(() => import("./components/DashboardLayout"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Loading component
const PageLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
  </div>
);

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return <DashboardLayout>{children}</DashboardLayout>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>}>
            <Routes>
              <Route path="/" element={<PublicRoute><LandingPage /></PublicRoute>} />
              <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
              <Route path="/signup" element={<PublicRoute><SignupPage /></PublicRoute>} />
              <Route path="/dashboard" element={<ProtectedRoute><DashboardHome /></ProtectedRoute>} />
              <Route path="/dashboard/upload-notes" element={<ProtectedRoute><UploadNotesPage /></ProtectedRoute>} />
              <Route path="/dashboard/youtube-lectures" element={<ProtectedRoute><YoutubeLecturesPage /></ProtectedRoute>} />
              <Route path="/dashboard/generate-paper" element={<ProtectedRoute><GeneratePaperPage /></ProtectedRoute>} />
              <Route path="/dashboard/analyze-papers" element={<ProtectedRoute><AnalyzePapersPage /></ProtectedRoute>} />
              <Route path="/dashboard/papers-history" element={<ProtectedRoute><PapersHistoryPage /></ProtectedRoute>} />
              <Route path="/dashboard/announcements" element={<ProtectedRoute><AnnouncementsPage /></ProtectedRoute>} />
              <Route path="/dashboard/chatbot" element={<ProtectedRoute><ChatbotPage /></ProtectedRoute>} />
              <Route path="/dashboard/materials" element={<ProtectedRoute><StudentMaterialsPage /></ProtectedRoute>} />
              <Route path="/dashboard/lectures" element={<ProtectedRoute><YoutubeLecturesPage /></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
