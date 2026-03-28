import { ReactNode, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard, Upload, Youtube, FileText, History,
  Megaphone, MessageCircle, LogOut, GraduationCap, BookOpen, Menu, X, Search
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { warmUpServer } from "@/lib/api";

const teacherNav = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { label: "Upload Notes", icon: Upload, href: "/dashboard/upload-notes" },
  { label: "YouTube Lectures", icon: Youtube, href: "/dashboard/youtube-lectures" },
  { label: "Paper Generator", icon: FileText, href: "/dashboard/generate-paper" },
  { label: "Analyze Papers", icon: Search, href: "/dashboard/analyze-papers" },
  { label: "Generated Papers", icon: History, href: "/dashboard/papers-history" },
  { label: "Announcements", icon: Megaphone, href: "/dashboard/announcements" },
  { label: "AI Chatbot", icon: MessageCircle, href: "/dashboard/chatbot" },
];

const studentNav = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { label: "Study Materials", icon: BookOpen, href: "/dashboard/materials" },
  { label: "YouTube Lectures", icon: Youtube, href: "/dashboard/lectures" },
  { label: "Announcements", icon: Megaphone, href: "/dashboard/announcements" },
  { label: "AI Chatbot", icon: MessageCircle, href: "/dashboard/chatbot" },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { role, user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const nav = role === "teacher" ? teacherNav : studentNav;

  useEffect(() => { warmUpServer(); }, []);

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-foreground/20 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed lg:static inset-y-0 left-0 z-50 w-64 bg-sidebar text-sidebar-foreground flex flex-col transition-transform duration-200 no-print",
        sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        <div className="flex items-center gap-3 px-5 py-5 border-b border-sidebar-border">
          <div className="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center">
            <GraduationCap className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h2 className="font-display font-bold text-sm text-sidebar-primary-foreground">SmartPaper AI</h2>
            <p className="text-xs text-sidebar-foreground/60 capitalize">{role} Panel</p>
          </div>
          <button className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {nav.map((item) => {
            const active = location.pathname === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-primary"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-sidebar-border">
          <div className="px-3 py-2 mb-2">
            <p className="text-xs text-sidebar-foreground/50 truncate">{user?.email}</p>
          </div>
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start gap-3 text-sidebar-foreground/70 hover:text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-4 w-4" /> Logout
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-screen">
        <header className="sticky top-0 z-30 h-14 bg-card/80 backdrop-blur border-b flex items-center px-4 lg:px-6 no-print">
          <button className="lg:hidden mr-3" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="font-display font-semibold text-lg">
            {nav.find(n => n.href === location.pathname)?.label || "Dashboard"}
          </h1>
        </header>
        <main className="flex-1 p-4 lg:p-6 animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
