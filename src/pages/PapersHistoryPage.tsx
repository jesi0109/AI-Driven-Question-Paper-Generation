import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eye, Download, Printer, Trash2 } from "lucide-react";
import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import QuestionPaperPreview from "@/components/QuestionPaperPreview";

export default function PapersHistoryPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedPaper, setSelectedPaper] = useState<any>(null);

  const { data: papers = [], isLoading } = useQuery({
    queryKey: ["papers-history", user?.id],
    queryFn: () => apiFetch('/papers'),
    enabled: !!user,
  });

  const deletePaper = useMutation({
    mutationFn: (id: string) => apiFetch(`/papers/${id}`, { method: 'DELETE' }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["papers-history", user?.id] });
      const previousPapers = queryClient.getQueryData(["papers-history", user?.id]);
      queryClient.setQueryData(["papers-history", user?.id], (old: any[] = []) => 
        old.filter(paper => paper.id !== id)
      );
      return { previousPapers };
    },
    onError: (err: any, id, context: any) => {
      queryClient.setQueryData(["papers-history", user?.id], context.previousPapers);
      toast.error(err.message || "Failed to delete paper");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["papers-history", user?.id] });
    },
    onSuccess: () => {
      toast.success("Question paper deleted successfully");
    }
  });

  const handleDelete = (id: string) => {
    deletePaper.mutate(id);
  };

  if (selectedPaper) {
    const pd = typeof selectedPaper.paper_data === "string" ? JSON.parse(selectedPaper.paper_data) : selectedPaper.paper_data;
    const ak = selectedPaper.answer_key ? (typeof selectedPaper.answer_key === "string" ? JSON.parse(selectedPaper.answer_key) : selectedPaper.answer_key) : undefined;
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={() => setSelectedPaper(null)} className="no-print">← Back to History</Button>
        <div className="no-print flex gap-2">
          <Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4 mr-2" />Print</Button>
        </div>
        <QuestionPaperPreview
          paperType={selectedPaper.paper_type}
          subject={selectedPaper.subject}
          subjectCode={selectedPaper.subject_code || ""}
          collegeName={selectedPaper.college_name || ""}
          department={selectedPaper.department || ""}
          paperData={pd}
          answerKey={ak}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-display font-bold">Generated Papers</h2>
      {papers.map((paper) => (
        <Card key={paper.id} className="shadow-card hover:shadow-elevated transition-shadow">
          <CardContent className="pt-4 flex items-center justify-between">
            <div>
              <h3 className="font-semibold">{paper.subject || "Untitled Subject"}</h3>
              <p className="text-sm text-muted-foreground">
                {(paper.paper_type || paper.exam_type) === "unit" ? "Unit Test" : "Model Exam"} • {(paper.selected_units || []).join(", ")} • {paper.created_at ? new Date(paper.created_at).toLocaleDateString() : "Unknown Date"}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setSelectedPaper(paper)}>
                <Eye className="h-4 w-4 mr-1" /> View
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => handleDelete(paper.id)} 
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                disabled={deletePaper.isPending && deletePaper.variables === paper.id}
              >
                <Trash2 className="h-4 w-4 mr-1" /> {deletePaper.isPending && deletePaper.variables === paper.id ? "..." : "Delete"}
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
      {!isLoading && papers.length === 0 && (
        <p className="text-muted-foreground text-center py-8">No papers generated yet.</p>
      )}
    </div>
  );
}
