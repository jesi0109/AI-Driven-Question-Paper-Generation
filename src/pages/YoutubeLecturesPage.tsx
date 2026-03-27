import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Youtube, Plus, Trash2 } from "lucide-react";

const UNITS = ["Unit 1", "Unit 2", "Unit 3", "Unit 4", "Unit 5"];

export default function YoutubeLecturesPage() {
  const { user, role } = useAuth();
  const queryClient = useQueryClient();
  const [subject, setSubject] = useState("");
  const [unit, setUnit] = useState("");
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [adding, setAdding] = useState(false);

  const { data: lectures = [], isLoading } = useQuery({
    queryKey: ["youtube-lectures"],
    queryFn: () => apiFetch('/youtube-lectures'),
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setAdding(true);
    try {
      await apiFetch('/youtube-lectures', {
        method: 'POST',
        body: JSON.stringify({
          subject,
          unit,
          lecture_title: title,
          youtube_url: url,
        })
      });
      toast.success("Lecture added!");
      queryClient.invalidateQueries({ queryKey: ["youtube-lectures"] });
      setSubject(""); setUnit(""); setTitle(""); setUrl("");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiFetch(`/youtube-lectures/${id}`, { method: 'DELETE' });
      toast.success("Deleted");
      queryClient.invalidateQueries({ queryKey: ["youtube-lectures"] });
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const getYoutubeId = (youtubeUrl: string) => {
    const match = youtubeUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?\s]+)/);
    return match?.[1] ?? "";
  };

  return (
    <div className="space-y-6">
      {role === "teacher" && (
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display">
              <Plus className="h-5 w-5 text-primary" /> Add YouTube Lecture
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Data Structures" required />
                </div>
                <div className="space-y-2">
                  <Label>Unit</Label>
                  <Select value={unit} onValueChange={setUnit} required>
                    <SelectTrigger><SelectValue placeholder="Select unit" /></SelectTrigger>
                    <SelectContent>
                      {UNITS.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Lecture Title</Label>
                <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Introduction to Stacks" required />
              </div>
              <div className="space-y-2">
                <Label>YouTube URL</Label>
                <Input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." required />
              </div>
              <Button type="submit" className="gradient-primary text-primary-foreground" disabled={adding}>
                {adding ? "Adding..." : "Add Lecture"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {lectures.map((lec) => (
          <Card key={lec.id} className="shadow-card overflow-hidden">
            <div className="aspect-video bg-muted">
              {getYoutubeId(lec.youtube_url) ? (
                <iframe
                  src={`https://www.youtube.com/embed/${getYoutubeId(lec.youtube_url)}`}
                  className="w-full h-full"
                  allowFullScreen
                  title={lec.lecture_title}
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <Youtube className="h-12 w-12 text-muted-foreground" />
                </div>
              )}
            </div>
            <CardContent className="pt-4">
              <h3 className="font-semibold text-sm">{lec.lecture_title}</h3>
              <p className="text-xs text-muted-foreground mt-1">{lec.subject} • {lec.unit}</p>
              {role === "teacher" && (
                <Button variant="ghost" size="sm" onClick={() => handleDelete(lec.id)} className="mt-2 text-destructive hover:text-destructive">
                  <Trash2 className="h-3 w-3 mr-1" /> Delete
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
        {!isLoading && lectures.length === 0 && (
          <p className="text-muted-foreground col-span-full text-center py-8">No lectures uploaded yet.</p>
        )}
      </div>
    </div>
  );
}
