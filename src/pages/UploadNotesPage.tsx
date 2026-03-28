import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Upload, FileUp, Loader2, History, FileText, Download, Trash2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

const UNITS = ["Unit 1", "Unit 2", "Unit 3", "Unit 4", "Unit 5"];

export default function UploadNotesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [subject, setSubject] = useState("");
  const [unit, setUnit] = useState("");
  const [chapter, setChapter] = useState("");
  const [syllabusContent, setSyllabusContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ["all-notes"],
    queryFn: () => apiFetch('/notes'),
  });

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !user) {
      toast.error("Please select a file first");
      return;
    }

    // Client-side file size check (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File too large. Maximum size is 10MB.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('subject', subject);
      formData.append('unit', unit);
      formData.append('chapter', chapter);
      formData.append('syllabus_content', syllabusContent);
      formData.append('file', file);
      const token = localStorage.getItem("auth_token");
      const res = await fetch("https://ai-qp-generation.onrender.com/api/notes", {
        method: 'POST',
        headers: {
          "Authorization": `Bearer ${token}`
        },
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Upload failed");
      }

      // Refresh notes list in background
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      queryClient.invalidateQueries({ queryKey: ["all-notes"] });

      toast.success("Notes uploaded successfully!");
      setFile(null);
      setSubject("");
      setUnit("Unit 1");
      setChapter("");
      setSyllabusContent("");
    } catch (err: any) {
      toast.error("Upload failed: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string, fileName?: string) => {
    if (!confirm(`Are you sure you want to delete ${fileName || 'this file'}? This action cannot be undone.`)) return;

    try {
      await apiFetch(`/notes/${id}`, { method: 'DELETE' });
      toast.success("File deleted successfully");
      await queryClient.invalidateQueries({ queryKey: ["notes"] });
      await queryClient.invalidateQueries({ queryKey: ["all-notes"] });
    } catch (err: any) {
      toast.error("Failed to delete file: " + err.message);
    }
  };

  return (
    <div className="w-full">
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display">
            <Upload className="h-5 w-5 text-primary" /> Upload Study Materials
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpload} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="subject">Subject *</Label>
                <Input id="subject" value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Data Structures" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit">Unit *</Label>
                <Select value={unit} onValueChange={setUnit} required>
                  <SelectTrigger><SelectValue placeholder="Select unit" /></SelectTrigger>
                  <SelectContent>
                    {UNITS.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="chapter">Chapter (optional)</Label>
              <Input id="chapter" value={chapter} onChange={e => setChapter(e.target.value)} placeholder="e.g. Arrays and Linked Lists" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="syllabus">Syllabus Content</Label>
              <Textarea
                id="syllabus"
                value={syllabusContent}
                onChange={e => setSyllabusContent(e.target.value)}
                placeholder="Enter or paste the syllabus content here. The AI will use this to generate questions..."
                className="min-h-[200px]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="file">Upload File (PDF, DOC, DOCX, TXT)</Label>
              <div className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary/50 transition-colors">
                <FileUp className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                <Input
                  id="file"
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={e => setFile(e.target.files?.[0] ?? null)}
                  className="max-w-xs mx-auto"
                />
                {file && <p className="text-sm text-muted-foreground mt-2">{file.name}</p>}
              </div>
            </div>

            <Button type="submit" className="w-full gradient-primary text-primary-foreground" disabled={uploading || !subject || !unit}>
              {uploading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Uploading...</> : "Upload Notes"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Upload History Section */}
      <h3 className="text-xl font-display font-bold mt-8 mb-4 flex items-center gap-2">
        <History className="h-5 w-5 text-primary" /> Upload History
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {notes.length > 0 ? (
          notes.map((note: any) => (
            <Card key={note.id} className="shadow-card hover:shadow-elevated transition-shadow">
              <CardContent className="pt-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm truncate">{note.subject}</h3>
                    <p className="text-xs text-muted-foreground">{note.unit}{note.chapter ? ` • ${note.chapter}` : ""}</p>
                    <p className="text-xs text-muted-foreground mt-1">Uploaded: {new Date(note.created_at).toLocaleDateString()}</p>
                    
                    <div className="flex items-center gap-2 mt-3">
                      {note.file_url && (
                        <a href={note.file_url.startsWith('http') ? note.file_url : `https://ai-qp-generation.onrender.com${note.file_url}`} target="_blank" rel="noopener noreferrer" className="flex-1">
                          <Button variant="outline" size="sm" className="w-full">
                            <Download className="h-3 w-3 mr-1" /> Download
                          </Button>
                        </a>
                      )}
                      
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        className="px-3"
                        onClick={() => handleDelete(note.id, note.file_name)}
                        title="Delete this file"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          !isLoading && (
            <p className="text-muted-foreground col-span-full text-center py-8 bg-card rounded-lg border border-dashed">
              No notes uploaded yet. Check back here once you've uploaded your first file!
            </p>
          )
        )}
      </div>

    </div>
  );
}
