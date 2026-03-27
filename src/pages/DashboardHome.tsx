import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Upload, Youtube, Megaphone, BookOpen, PlusCircle, ArrowRight, History, Brain, GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function DashboardHome() {
  const { role, user } = useAuth();

  const { data: notes = [] } = useQuery({
    queryKey: ["all-notes"],
    queryFn: () => apiFetch('/notes'),
  });

  const { data: papers = [] } = useQuery({
    queryKey: ["all-papers"],
    queryFn: () => apiFetch('/papers'),
    enabled: role === "teacher",
  });

  const { data: lectures = [] } = useQuery({
    queryKey: ["all-lectures"],
    queryFn: () => apiFetch('/youtube-lectures'),
  });

  const { data: announcements = [] } = useQuery({
    queryKey: ["all-announcements"],
    queryFn: () => apiFetch('/announcements'),
  });

  const notesCount = notes.length;
  const papersCount = papers.length;
  const lecturesCount = lectures.length;
  const announcementsCount = announcements.length;

  const recentPapers = papers.slice(0, 3);
  const recentNotes = notes.slice(0, 3);
  const recentAnnouncements = announcements.slice(0, 3);

  const teacherStats = [
    { label: "Uploaded Notes", value: notesCount, icon: Upload, color: "text-primary" },
    { label: "Generated Papers", value: papersCount, icon: FileText, color: "text-accent" },
    { label: "YouTube Lectures", value: lecturesCount, icon: Youtube, color: "text-destructive" },
    { label: "Announcements", value: announcementsCount, icon: Megaphone, color: "text-warning" },
  ];

  const studentStats = [
    { label: "Study Materials", value: notesCount, icon: BookOpen, color: "text-primary" },
    { label: "YouTube Lectures", value: lecturesCount, icon: Youtube, color: "text-destructive" },
    { label: "Teacher Announcements", value: announcementsCount, icon: Megaphone, color: "text-warning" },
    { label: "AI Help Sessions", value: 0, icon: Brain, color: "text-accent" },
  ];

  const stats = role === "teacher" ? teacherStats : studentStats;

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold">Welcome back!</h2>
          <p className="text-muted-foreground">Here&apos;s an overview of your {role === "teacher" ? "teaching" : "learning"} activities.</p>
        </div>
        <div className="flex gap-2">
          {role === "teacher" ? (
            <Link to="/dashboard/generate-paper">
              <Button className="gradient-primary">
                <PlusCircle className="mr-2 h-4 w-4" /> Generate Paper
              </Button>
            </Link>
          ) : (
            <Link to="/dashboard/materials">
              <Button className="gradient-primary">
                <BookOpen className="mr-2 h-4 w-4" /> Browse Materials
              </Button>
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="shadow-card hover:shadow-elevated transition-shadow border-none bg-white/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-medium">{stat.label}</p>
                  <p className="text-3xl font-display font-bold mt-1">{stat.value ?? "—"}</p>
                </div>
                <div className={`p-3 rounded-xl bg-muted/50`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions / Recent Activity Area */}
        <div className="lg:col-span-2 space-y-6">
          {role === "teacher" ? (
            <Card className="border-none shadow-card bg-white/50 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-xl font-display flex items-center gap-2">
                  <History className="h-5 w-5 text-primary" /> Recent Question Papers
                </CardTitle>
                <Link to="/dashboard/papers-history" className="text-sm text-primary hover:underline flex items-center">
                  View all <ArrowRight className="ml-1 h-3 w-3" />
                </Link>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentPapers && recentPapers.length > 0 ? (
                    recentPapers.map((paper) => (
                      <div key={paper.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="p-2 rounded-lg bg-accent/10">
                            <FileText className="h-5 w-5 text-accent" />
                          </div>
                          <div>
                            <p className="font-semibold">{paper.subject}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(paper.created_at).toLocaleDateString()} • {paper.duration} min
                            </p>
                          </div>
                        </div>
                        <Link to="/dashboard/papers-history">
                          <Button variant="ghost" size="sm" className="text-xs">Preview</Button>
                        </Link>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground italic">No papers generated yet.</p>
                      <Link to="/dashboard/generate-paper" className="text-primary hover:underline text-sm font-medium mt-2 inline-block">
                        Generate your first paper →
                      </Link>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-none shadow-card bg-white/50 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-xl font-display flex items-center gap-2">
                  <Megaphone className="h-5 w-5 text-warning" /> Recent Announcements
                </CardTitle>
                <Link to="/dashboard/announcements" className="text-sm text-primary hover:underline flex items-center">
                  View all <ArrowRight className="ml-1 h-3 w-3" />
                </Link>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentAnnouncements && recentAnnouncements.length > 0 ? (
                    recentAnnouncements.map((announcement) => (
                      <div key={announcement.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="p-2 rounded-lg bg-warning/10">
                            <Megaphone className="h-5 w-5 text-warning" />
                          </div>
                          <div className="flex-1">
                            <p className="font-semibold line-clamp-1">{announcement.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(announcement.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <Link to="/dashboard/announcements">
                          <Button variant="ghost" size="sm" className="text-xs">Read</Button>
                        </Link>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground italic">No announcements yet.</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quick Actions Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link to={role === "teacher" ? "/dashboard/upload-notes" : "/dashboard/materials"} className="group">
              <Card className="border-none shadow-card bg-white/50 backdrop-blur-sm group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                <CardContent className="p-4 flex flex-col items-center text-center gap-2">
                  {role === "teacher" ? (
                    <>
                      <Upload className="h-6 w-6 text-primary group-hover:text-primary-foreground" />
                      <span className="text-sm font-semibold">Upload Notes</span>
                    </>
                  ) : (
                    <>
                      <BookOpen className="h-6 w-6 text-primary group-hover:text-primary-foreground" />
                      <span className="text-sm font-semibold">Study Notes</span>
                    </>
                  )}
                </CardContent>
              </Card>
            </Link>
            <Link to={role === "teacher" ? "/dashboard/announcements" : "/dashboard/lectures"} className="group">
              <Card className="border-none shadow-card bg-white/50 backdrop-blur-sm group-hover:bg-warning group-hover:text-warning-foreground transition-all duration-300">
                <CardContent className="p-4 flex flex-col items-center text-center gap-2">
                  {role === "teacher" ? (
                    <>
                      <Megaphone className="h-6 w-6 text-warning group-hover:text-warning-foreground" />
                      <span className="text-sm font-semibold">Post Alert</span>
                    </>
                  ) : (
                    <>
                      <Youtube className="h-6 w-6 text-warning group-hover:text-warning-foreground" />
                      <span className="text-sm font-semibold">Video Lectures</span>
                    </>
                  )}
                </CardContent>
              </Card>
            </Link>
            <Link to="/dashboard/chatbot" className="group">
              <Card className="border-none shadow-card bg-white/50 backdrop-blur-sm group-hover:bg-accent group-hover:text-accent-foreground transition-all duration-300">
                <CardContent className="p-4 flex flex-col items-center text-center gap-2">
                  <Brain className="h-6 w-6 text-accent group-hover:text-accent-foreground" />
                  <span className="text-sm font-semibold">AI Assistant</span>
                </CardContent>
              </Card>
            </Link>
          </div>

          {/* Additional Section for Students: Recent Uploaded Materials */}
          {role === "student" && (
             <Card className="border-none shadow-card bg-white/50 backdrop-blur-sm">
             <CardHeader className="flex flex-row items-center justify-between">
               <CardTitle className="text-xl font-display flex items-center gap-2">
                 <History className="h-5 w-5 text-accent" /> Recent Study Materials
               </CardTitle>
               <Link to="/dashboard/materials" className="text-sm text-primary hover:underline flex items-center">
                 View all <ArrowRight className="ml-1 h-3 w-3" />
               </Link>
             </CardHeader>
             <CardContent>
               <div className="space-y-4">
                 {recentNotes && recentNotes.length > 0 ? (
                   recentNotes.map((note) => (
                     <div key={note.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                       <div className="flex items-center gap-4">
                         <div className="p-2 rounded-lg bg-accent/10">
                           <BookOpen className="h-5 w-5 text-accent" />
                         </div>
                         <div>
                           <p className="font-semibold">{note.title}</p>
                           <p className="text-xs text-muted-foreground">{note.subject} • {new Date(note.created_at).toLocaleDateString()}</p>
                         </div>
                       </div>
                       <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-xs" 
                        onClick={() => {
                          if (note.file_url) {
                            const url = note.file_url.startsWith('http') ? note.file_url : `https://ai-qp-generation.onrender.com${note.file_url}`;
                            window.open(url, '_blank');
                          }
                        }}
                       >
                         Download
                       </Button>
                     </div>
                   ))
                 ) : (
                   <div className="text-center py-8">
                     <p className="text-muted-foreground italic">No materials found.</p>
                   </div>
                 )}
               </div>
             </CardContent>
           </Card>
          )}
        </div>

        {/* Sidebar Space for more info */}
        <div className="space-y-6">
          <Card className="border-none shadow-card bg-gradient-to-br from-primary/10 to-accent/10 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-lg font-display">System Status</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">AI Engine</span>
                <span className="px-2 py-0.5 rounded-full bg-success/10 text-success text-[10px] font-bold uppercase">Ready</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Database</span>
                <span className="px-2 py-0.5 rounded-full bg-success/10 text-success text-[10px] font-bold uppercase">Online</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Storage</span>
                <span className="px-2 py-0.5 rounded-full bg-success/10 text-success text-[10px] font-bold uppercase">Normal</span>
              </div>
              <div className="pt-2">
                <div className="p-3 rounded-lg bg-white/40 text-xs italic text-muted-foreground">
                  &quot;AI model updated to version 2.4. Improved question variety and Blooms taxonomy mapping.&quot;
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-card bg-white/50 backdrop-blur-sm overflow-hidden">
            <div className="h-24 bg-gradient-to-r from-blue-500 to-emerald-500 relative flex items-center justify-center">
              <GraduationCap className="h-10 w-10 text-white/50 absolute -right-2 -bottom-2 rotate-12" />
              <p className="text-white font-bold font-display z-10 text-center px-4">
                {role === "teacher" ? "Maximize Your Productivity" : "Ace Your Exams with AI"}
              </p>
            </div>
            <CardContent className="pt-4 text-xs text-muted-foreground leading-relaxed">
              {role === "teacher" 
                ? "Use the AI Chatbot to refine your questions or generate lecture outlines from your uploaded notes seamlessly." 
                : "Need help understanding a concept? Chat with our AI assistant or browse through the latest study materials."}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
