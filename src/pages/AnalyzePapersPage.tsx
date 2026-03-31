import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { generateWithGemini, apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { Search, Upload, X, Loader2, FileText, Printer, Download } from "lucide-react";
import QuestionPaperPreview from "@/components/QuestionPaperPreview";

interface Question {
  number: number;
  text: string;
  marks: number;
  co: string;
  bloom: string;
  unit: string;
  hasChoice?: boolean;
  choiceText?: string;
}

interface PaperData {
  sectionA: Question[];
  sectionB: Question[];
}

export default function AnalyzePapersPage() {
  const { user } = useAuth();
  const [files, setFiles] = useState<File[]>([]);
  const [pastedText, setPastedText] = useState("");
  const [generating, setGenerating] = useState(false);
  const [paperData, setPaperData] = useState<PaperData | null>(null);
  const [paperType, setPaperType] = useState<"unit" | "model">("unit");
  const [subject, setSubject] = useState("");
  const [subjectCode, setSubjectCode] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [department, setDepartment] = useState("");
  const [semester, setSemester] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [examTitle, setExamTitle] = useState("");
  const [credits, setCredits] = useState("");
  const [branch, setBranch] = useState("");
  const [examDate, setExamDate] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [answerKey, setAnswerKey] = useState<any>(null);
  const [generatingAnswers, setGeneratingAnswers] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (generating) {
      setElapsedTime(0);
      timerRef.current = setInterval(() => setElapsedTime(t => t + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [generating]);

  const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;

  // Convert file to base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(",")[1]); // Remove data:image/...;base64, prefix
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // Extract text from image using Groq Vision
  const extractTextFromImage = async (file: File): Promise<string> => {
    try {
      const base64 = await fileToBase64(file);
      const mediaType = file.type || "image/jpeg";

      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "meta-llama/llama-4-scout-17b-16e-instruct",
          messages: [{
            role: "user",
            content: [
              { type: "text", text: "Extract ALL question paper text from this image. List every question with its number, marks, and full text. Be complete and accurate." },
              { type: "image_url", image_url: { url: `data:${mediaType};base64,${base64}` } }
            ]
          }],
          temperature: 0.1,
          max_tokens: 2048,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        return data.choices?.[0]?.message?.content || "";
      }
      return "";
    } catch {
      return "";
    }
  };

  const handleGenerate = async () => {
    let allText = pastedText;

    // Process files
    for (const file of files) {
      if (file.type === "text/plain") {
        const text = await file.text();
        allText += "\n\n" + text;
      } else if (file.type.startsWith("image/")) {
        toast.info(`Reading image: ${file.name}...`);
        const extracted = await extractTextFromImage(file);
        if (extracted) {
          allText += "\n\n" + extracted;
        }
      }
    }

    if (!allText.trim()) {
      toast.error("Please upload files or paste question paper text first.");
      return;
    }
    if (!subject.trim()) {
      toast.error("Please enter the subject name.");
      return;
    }

    if (allText.length > 3000) {
      allText = allText.substring(0, 3000);
    }

    const sectionACount = paperType === "unit" ? 5 : 10;
    const sectionAMarks = 2;
    const sectionBCount = 5;
    const totalMarks = paperType === "unit" ? 50 : 100;
    const sectionBMarks = paperType === "unit" ? 8 : 16;

    setGenerating(true);
    try {
      const prompt = `Analyze these previous year question papers and generate a NEW ${paperType === "unit" ? "Unit Test" : "Model Exam"} question paper for "${subject}".

PREVIOUS YEAR QUESTIONS TO ANALYZE:
${allText}

INSTRUCTIONS:
- Identify the most frequently asked and important topics from the previous papers
- Generate NEW questions (not copy) focusing on those important topics
- Questions should be similar in style and difficulty to the previous papers
- Cover the most repeated topics first

Section A: ${sectionACount} questions × ${sectionAMarks} marks (K1,K2 - short answers)
Section B: ${sectionBCount} questions × ${sectionBMarks} marks (K3-K6 - detailed)${paperType === "model" ? "\nIMPORTANT: Each Section B question MUST have hasChoice=true and choiceText with an alternative question (Either/Or format). Generate exactly 5 questions, each with TWO options." : ""}

CO MAPPING (STRICTLY FOLLOW):
${paperType === "model" ? `Section A (10 questions): Q1,Q2=CO1, Q3,Q4=CO2, Q5,Q6=CO3, Q7,Q8=CO4, Q9,Q10=CO5
Section B (5 questions): Q1=CO1, Q2=CO2, Q3=CO3, Q4=CO4, Q5=CO5` : `Section A: First 3 questions = CO1, remaining questions = CO2
Section B: First 3 questions = CO1, remaining questions = CO2`}

Return ONLY valid JSON:
{"sectionA":[{"number":1,"text":"question","marks":${sectionAMarks},"co":"CO1","bloom":"K1","unit":"Unit 1"}],"sectionB":[{"number":1,"text":"question","marks":${sectionBMarks},"co":"CO1","bloom":"K3","unit":"Unit 1"${paperType === "model" ? ',"hasChoice":true,"choiceText":"alternative question"' : ""}}]}`;

      const result = await generateWithGemini(prompt, "generate");
      setPaperData(result);
      setShowPreview(true);
      toast.success("Question paper generated from analysis!");

      // Save to database in background
      apiFetch('/papers', {
        method: 'POST',
        body: JSON.stringify({
          paper_type: paperType,
          subject,
          subject_code: subjectCode || null,
          selected_units: [],
          college_name: collegeName || null,
          department: department || null,
          max_marks: totalMarks,
          paper_data: result,
          duration: paperType === "unit" ? "1:30 Hrs" : "3:00 Hrs"
        })
      }).catch(() => {});
    } catch (err: any) {
      toast.error("Generation failed: " + err.message);
    } finally {
      setGenerating(false);
    }
  };

  const generateAnswerKey = async () => {
    if (!paperData) return;
    setGeneratingAnswers(true);
    const sectionBMarks = paperType === "unit" ? 8 : 16;
    try {
      const partAQuestions = paperData.sectionA.map(q => `Q${q.number}(2m,Part A): ${q.text}`).join("\n");
      const partBQuestions = paperData.sectionB.map(q => {
        const num = paperData.sectionA.length + q.number;
        return `Q${num}(${sectionBMarks}m,Part B): ${q.text}${q.hasChoice ? ` OR ${q.choiceText}` : ""}`;
      }).join("\n");

      const prompt = `Generate a detailed answer key for an exam.

RULES:
- Part A (2 marks): Write a short paragraph answer (2-3 sentences, 40-60 words). Include definition and key explanation with **bold keywords**.
- Part B (${sectionBMarks} marks): Write a detailed paragraph answer (5-8 sentences, 100-150 words). Include heading, definition, explanation, examples, and **bold keywords**.
- Do NOT use bullet points. Write in paragraph format.
- Use **bold** for important terms.
- Write proper exam-style answers that score full marks.

PART A:
${partAQuestions}

PART B:
${partBQuestions}

JSON: {"answers":[{"questionNumber":1,"section":"A","answer":"• point1\\n• point2"},{"questionNumber":${paperData.sectionA.length + 1},"section":"B","answer":"• point1\\n• point2\\n• point3\\n• point4\\n• point5"}]}`;

      const result = await generateWithGemini(prompt, "answer");
      setAnswerKey(result);
      toast.success("Answer key generated!");
    } catch (err: any) {
      toast.error("Failed to generate answer key: " + err.message);
    } finally {
      setGeneratingAnswers(false);
    }
  };

  if (showPreview && paperData) {
    return (
      <div className="space-y-4">
        <div className="flex gap-2 no-print flex-wrap">
          <Button variant="outline" onClick={() => setShowPreview(false)}>← Back</Button>
          <Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4 mr-2" />Print</Button>
          <Button onClick={generateAnswerKey} disabled={generatingAnswers} className="gradient-accent text-accent-foreground">
            {generatingAnswers ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Generating Answer Key...</> : "Generate Answer Key"}
          </Button>
        </div>
        <QuestionPaperPreview
          paperType={paperType}
          subject={subject}
          subjectCode={subjectCode}
          collegeName={collegeName}
          department={department}
          paperData={paperData}
          answerKey={answerKey}
          semester={semester}
          academicYear={academicYear}
          examTitle={examTitle}
          credits={credits}
          branch={branch}
          examDate={examDate}
          teacherName={user?.full_name || ""}
        />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display">
            <Search className="h-5 w-5 text-primary" /> Analyze & Generate from Previous Papers
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm text-muted-foreground">
            Upload or paste previous year question papers. AI will analyze important topics and generate a new Unit Test or Model Exam paper.
          </p>

          {/* Paper Type */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Paper Type</Label>
            <RadioGroup value={paperType} onValueChange={(v: "unit" | "model") => setPaperType(v)} className="flex gap-4">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="unit" id="a-unit" />
                <Label htmlFor="a-unit" className="cursor-pointer">
                  <span className="font-medium">Unit Test</span>
                  <span className="block text-xs text-muted-foreground">5×2 + 5×8 = 50 marks</span>
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="model" id="a-model" />
                <Label htmlFor="a-model" className="cursor-pointer">
                  <span className="font-medium">Model Exam</span>
                  <span className="block text-xs text-muted-foreground">10×2 + 5×16 = 100 marks</span>
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Paper Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Subject Title *</Label>
              <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Data Structures" required />
            </div>
            <div className="space-y-2">
              <Label>Subject Code</Label>
              <Input value={subjectCode} onChange={e => setSubjectCode(e.target.value)} placeholder="e.g. CS301" />
            </div>
            <div className="space-y-2">
              <Label>Branch / Degree</Label>
              <Input value={branch} onChange={e => setBranch(e.target.value)} placeholder="e.g. B. E. CSE" />
            </div>
            <div className="space-y-2">
              <Label>College Name</Label>
              <Input value={collegeName} onChange={e => setCollegeName(e.target.value)} placeholder="College Name" />
            </div>
            <div className="space-y-2">
              <Label>Department</Label>
              <Input value={department} onChange={e => setDepartment(e.target.value)} placeholder="e.g. Computer Science" />
            </div>
            <div className="space-y-2">
              <Label>Semester</Label>
              <Input value={semester} onChange={e => setSemester(e.target.value)} placeholder="e.g. 7A" />
            </div>
            <div className="space-y-2">
              <Label>Academic Year</Label>
              <Input value={academicYear} onChange={e => setAcademicYear(e.target.value)} placeholder="e.g. 2025-26" />
            </div>
            <div className="space-y-2">
              <Label>Exam Title</Label>
              <Input value={examTitle} onChange={e => setExamTitle(e.target.value)} placeholder="e.g. CIA II" />
            </div>
            <div className="space-y-2">
              <Label>Credits (L-T-P)</Label>
              <Input value={credits} onChange={e => setCredits(e.target.value)} placeholder="e.g. 3003" />
            </div>
            <div className="space-y-2">
              <Label>Date of Exam</Label>
              <Input type="date" value={examDate} onChange={e => setExamDate(e.target.value)} />
            </div>
          </div>

          {/* File Upload */}
          <div className="space-y-2">
            <Label className="text-base font-semibold">Upload Previous Year Papers</Label>
            <div className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary/50 transition-colors">
              <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
              <Input
                type="file"
                accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png"
                multiple
                onChange={e => {
                  const newFiles = Array.from(e.target.files || []);
                  setFiles(prev => [...prev, ...newFiles]);
                }}
                className="max-w-xs mx-auto"
              />
            </div>
            {files.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {files.map((f, i) => (
                  <span key={i} className="inline-flex items-center gap-1 bg-secondary text-sm px-3 py-1.5 rounded-lg">
                    <FileText className="h-3 w-3" />
                    {f.name}
                    <X className="h-3 w-3 cursor-pointer hover:text-destructive ml-1" onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))} />
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Paste Text */}
          <div className="space-y-2">
            <Label className="text-base font-semibold">Or Paste Previous Year Questions</Label>
            <Textarea
              value={pastedText}
              onChange={e => setPastedText(e.target.value)}
              placeholder={"Paste previous year questions here...\n\nExample:\nPART A (2 marks)\n1. Define ADT.\n2. What is a Linked List?\n...\nPART B (8 marks)\n6. Explain stack operations with examples.\n..."}
              className="min-h-[180px]"
            />
          </div>

          <Button onClick={handleGenerate} disabled={generating} className="w-full gradient-primary text-primary-foreground">
            {generating ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Analyzing & Generating Paper... ({elapsedTime}s)</> : <><Search className="h-4 w-4 mr-2" /> Analyze & Generate Question Paper</>}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
