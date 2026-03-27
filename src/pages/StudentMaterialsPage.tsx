import { apiFetch } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, Download, FileText } from "lucide-react";

export default function StudentMaterialsPage() {
  const { data: notes = [], isLoading } = useQuery({
    queryKey: ["all-notes"],
    queryFn: () => apiFetch('/notes'),
  });

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-display font-bold flex items-center gap-2">
        <BookOpen className="h-5 w-5 text-primary" /> Study Materials
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {notes.map((note) => (
          <Card key={note.id} className="shadow-card hover:shadow-elevated transition-shadow">
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm truncate">{note.subject}</h3>
                  <p className="text-xs text-muted-foreground">{note.unit}{note.chapter ? ` • ${note.chapter}` : ""}</p>
                  {note.syllabus_content && (
                    <p className="text-xs text-muted-foreground mt-2 line-clamp-3">{note.syllabus_content}</p>
                  )}
                  {note.file_url && (
                    <a href={note.file_url.startsWith('http') ? note.file_url : `https://ai-qp-generation.onrender.com${note.file_url}`} target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" size="sm" className="mt-2">
                        <Download className="h-3 w-3 mr-1" /> {note.file_name || "Download"}
                      </Button>
                    </a>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {!isLoading && notes.length === 0 && (
          <p className="text-muted-foreground col-span-full text-center py-8">No study materials available yet.</p>
        )}
      </div>
    </div>
  );
}
