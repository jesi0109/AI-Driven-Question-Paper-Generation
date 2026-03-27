import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Megaphone, Plus, Trash2, Calendar } from "lucide-react";

const CATEGORIES = ["general", "exam", "placement", "event", "holiday"];

export default function AnnouncementsPage() {
  const { user, role } = useAuth();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("general");

  const { data: announcements = [], isLoading } = useQuery({
    queryKey: ["announcements"],
    queryFn: () => apiFetch('/announcements'),
  });

  const addAnnouncement = useMutation({
    mutationFn: (newAnn: { title: string; content: string; category: string }) => 
      apiFetch('/announcements', {
        method: 'POST',
        body: JSON.stringify(newAnn)
      }),
    onMutate: async (newAnn) => {
      await queryClient.cancelQueries({ queryKey: ["announcements"] });
      const previousAnnouncements = queryClient.getQueryData(["announcements"]);
      queryClient.setQueryData(["announcements"], (old: any[] = []) => [
        { 
          id: 'temp-' + Date.now(), 
          title: newAnn.title,
          description: newAnn.content,
          category: newAnn.category,
          teacher_id: user?.id, 
          created_at: new Date().toISOString() 
        },
        ...old
      ]);
      return { previousAnnouncements };
    },
    onError: (err: any, newAnn, context: any) => {
      queryClient.setQueryData(["announcements"], context.previousAnnouncements);
      toast.error(err.message);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
    },
    onSuccess: () => {
      toast.success("Announcement posted!");
      setTitle(""); setContent(""); setCategory("general");
    }
  });

  const deleteAnnouncement = useMutation({
    mutationFn: (id: string) => 
      apiFetch(`/announcements/${id}`, { method: 'DELETE' }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["announcements"] });
      const previousAnnouncements = queryClient.getQueryData(["announcements"]);
      queryClient.setQueryData(["announcements"], (old: any[] = []) => 
        old.filter(ann => ann.id !== id)
      );
      return { previousAnnouncements };
    },
    onError: (err: any, id, context: any) => {
      queryClient.setQueryData(["announcements"], context.previousAnnouncements);
      toast.error(err.message || "Failed to delete announcement");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
    },
    onSuccess: () => {
      toast.success("Announcement deleted successfully!");
    }
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    addAnnouncement.mutate({ title, content, category });
  };

  const handleDelete = (id: string) => {
    deleteAnnouncement.mutate(id);
  };

  const categoryColors: Record<string, string> = {
    general: "bg-primary/10 text-primary",
    exam: "bg-destructive/10 text-destructive",
    placement: "bg-accent/10 text-accent",
    event: "bg-warning/10 text-warning",
    holiday: "bg-info/10 text-info",
  };

  return (
    <div className="space-y-6">
      {role === "teacher" && (
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display">
              <Plus className="h-5 w-5 text-primary" /> New Announcement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Announcement title" required />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Content</Label>
                <Textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Write your announcement..." required />
              </div>
              <Button type="submit" className="gradient-primary text-primary-foreground" disabled={addAnnouncement.isPending}>
                {addAnnouncement.isPending ? "Posting..." : "Post Announcement"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {announcements.map((ann) => (
          <Card key={ann.id} className="shadow-card">
            <CardContent className="pt-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${categoryColors[ann.category || "general"]}`}>
                      {ann.category}
                    </span>
                  </div>
                  <h3 className="font-semibold">{ann.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{ann.description || ann.content}</p>
                  <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> {new Date(ann.created_at).toLocaleDateString()}
                  </p>
                </div>
                {role === "teacher" && ann.teacher_id === user?.id && (
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(ann.id)} className="text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {!isLoading && announcements.length === 0 && (
          <p className="text-muted-foreground text-center py-8">No announcements yet.</p>
        )}
      </div>
    </div>
  );
}
