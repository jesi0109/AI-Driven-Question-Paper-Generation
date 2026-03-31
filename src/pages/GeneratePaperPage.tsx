import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch, generateWithGemini } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { FileText, Loader2, Download, Printer, Eye } from "lucide-react";
import QuestionPaperPreview from "@/components/QuestionPaperPreview";

const UNITS = ["Unit 1", "Unit 2", "Unit 3", "Unit 4", "Unit 5"];
const BLOOM_LEVELS = ["K1", "K2", "K3", "K4", "K5", "K6"];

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

export default function GeneratePaperPage() {
  const { user } = useAuth();
  const [paperType, setPaperType] = useState<"unit" | "model">("unit");
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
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
  const [generating, setGenerating] = useState(false);
  const [paperData, setPaperData] = useState<PaperData | null>(null);
  const [answerKey, setAnswerKey] = useState<any>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [generatingAnswers, setGeneratingAnswers] = useState(false);
  const [isManualSubject, setIsManualSubject] = useState(false);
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

  const { data: notes = [] } = useQuery({
    queryKey: ["teacher-notes", user?.id],
    queryFn: () => apiFetch('/notes'),
    enabled: !!user,
  });

  const uniqueSubjects = Array.from(new Set(notes.map((n: any) => n.subject))).sort();

  const toggleUnit = (unit: string) => {
    setSelectedUnits(prev =>
      prev.includes(unit) ? prev.filter(u => u !== unit) : [...prev, unit]
    );
  };

  const getCoMapping = (unit: string) => {
    const num = unit.replace("Unit ", "");
    return `CO${num}`;
  };

  const generatePaper = async () => {
    if (selectedUnits.length === 0) {
      toast.error("Please select at least one unit");
      return;
    }
    if (!subject) {
      toast.error("Please enter the subject name");
      return;
    }

    // Get syllabus content from uploaded notes for selected subject and units
    const relevantNotes = notes.filter((n: any) => n.subject === subject && selectedUnits.includes(n.unit));
    if (relevantNotes.length === 0) {
      toast.error(`No notes found for "${subject}" in the selected units. Please upload notes first.`);
      return;
    }

    let syllabusContext = relevantNotes
      .map((n: any) => `[${n.unit}${n.chapter ? ` - ${n.chapter}` : ""}]\n${n.syllabus_content || ""}\n${n.extracted_text || ""}`)
      .join("\n\n");

    // Trim syllabus to max 1500 chars for fastest AI processing
    if (syllabusContext.length > 1500) {
      syllabusContext = syllabusContext.substring(0, 1500);
    }

    setGenerating(true);
    try {
      const sectionACount = paperType === "unit" ? 5 : 10;
      const sectionAMarks = 2;
      const sectionBCount = 5;
      const sectionBMarks = paperType === "unit" ? 8 : 16;
      const totalMarks = paperType === "unit" ? 50 : 100;

      const coMap = selectedUnits.map(u => `${u}→${getCoMapping(u)}`).join(", ");
      const prompt = `Generate ${paperType === "unit" ? "Unit Test" : "Model Exam"} for "${subject}" from this syllabus:
${syllabusContext}

Units: ${selectedUnits.join(", ")} | CO mapping: ${coMap}
Section A: ${sectionACount}×${sectionAMarks}m (K1,K2 short answers)
Section B: ${sectionBCount}×${sectionBMarks}m (K3-K6 detailed)${paperType === "model" ? "\nIMPORTANT: Each Section B question MUST have hasChoice=true and choiceText with an alternative question (Either/Or format). Generate exactly 5 questions, each with TWO options." : ""}

CO MAPPING (STRICTLY FOLLOW):
${paperType === "model" && selectedUnits.length >= 5 ? `Section A (10 questions): Q1,Q2=CO1, Q3,Q4=CO2, Q5,Q6=CO3, Q7,Q8=CO4, Q9,Q10=CO5
Section B (5 questions): Q1=CO1, Q2=CO2, Q3=CO3, Q4=CO4, Q5=CO5` : paperType === "model" ? `Section A (10 questions): Distribute evenly across ${selectedUnits.map(u => getCoMapping(u)).join(", ")}
Section B (5 questions): One question per CO - ${selectedUnits.map(u => getCoMapping(u)).join(", ")}` : `Section A: First 3 questions = CO1, remaining questions = CO2
Section B: First 3 questions = CO1, remaining questions = CO2`}

JSON format: {"sectionA":[{"number":1,"text":"...","marks":${sectionAMarks},"co":"CO1","bloom":"K1","unit":"Unit 1"}],"sectionB":[{"number":1,"text":"...","marks":${sectionBMarks},"co":"CO1","bloom":"K3","unit":"Unit 1"${paperType === "model" ? ',"hasChoice":true,"choiceText":"..."' : ""}}]}`;

      const result = await generateWithGemini(prompt, "generate");

      setPaperData(result);
      setShowPreview(true);
      toast.success("Question paper generated!");

      // Save to database in background (don't block the UI)
      apiFetch('/papers', {
        method: 'POST',
        body: JSON.stringify({
          paper_type: paperType,
          subject,
          subject_code: subjectCode || null,
          selected_units: selectedUnits,
          college_name: collegeName || null,
          department: department || null,
          max_marks: totalMarks,
          paper_data: result,
          duration: "3 Hours"
        })
      }).catch(() => {});
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to generate paper: " + err.message);
    } finally {
      setGenerating(false);
    }
  };

  const generateAnswerKey = async () => {
    if (!paperData) return;
    setGeneratingAnswers(true);
    const sectionBMarks = paperType === "unit" ? 8 : 16;
    try {
      const relevantNotes = notes.filter((n: any) => n.subject === subject && selectedUnits.includes(n.unit));
      let answerSyllabusCtx = relevantNotes
        .map((n: any) => `[${n.unit}]\n${n.syllabus_content || ""}\n${n.extracted_text || ""}`)
        .join("\n\n");
      if (answerSyllabusCtx.length > 1500) {
        answerSyllabusCtx = answerSyllabusCtx.substring(0, 1500);
      }

      const partAQuestions = paperData.sectionA.map(q => `Q${q.number}(2m,Section A): ${q.text}`).join("\n");
      const partBQuestions = paperData.sectionB.map(q => {
        const num = paperData.sectionA.length + q.number;
        return `Q${num}(${sectionBMarks}m,Section B): ${q.text}${q.hasChoice ? ` OR ${q.choiceText}` : ""}`;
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

Syllabus: ${answerSyllabusCtx}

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
            <FileText className="h-5 w-5 text-primary" /> Question Paper Generator
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Paper Type */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Paper Type</Label>
            <RadioGroup value={paperType} onValueChange={(v: "unit" | "model") => setPaperType(v)} className="flex gap-4">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="unit" id="unit" />
                <Label htmlFor="unit" className="cursor-pointer">
                  <span className="font-medium">Unit Test</span>
                  <span className="block text-xs text-muted-foreground">5×2 + 5×8 = 50 marks</span>
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="model" id="model" />
                <Label htmlFor="model" className="cursor-pointer">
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
              {!isManualSubject && uniqueSubjects.length > 0 ? (
                <div className="flex gap-2">
                  <Select value={subject} onValueChange={setSubject}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select a subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {(uniqueSubjects as string[]).map(s => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="shrink-0"
                    onClick={() => {
                      setIsManualSubject(true);
                      setSubject("");
                    }}
                    title="Enter manually"
                  >
                    <FileText className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input 
                    value={subject} 
                    onChange={e => setSubject(e.target.value)} 
                    placeholder="e.g. Data Structures" 
                    required 
                  />
                  {uniqueSubjects.length > 0 && (
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="shrink-0"
                      onClick={() => setIsManualSubject(false)}
                      title="Select from uploads"
                    >
                      <Loader2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              )}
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
              <Input value={collegeName} onChange={e => setCollegeName(e.target.value)} placeholder="Your College Full Name" />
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

          {/* Unit Selection */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Select Units *</Label>
            <div className="flex flex-wrap gap-3">
              {UNITS.map(unit => (
                <label key={unit} className="flex items-center gap-2 bg-secondary rounded-lg px-4 py-2.5 cursor-pointer hover:bg-secondary/80 transition-colors">
                  <Checkbox checked={selectedUnits.includes(unit)} onCheckedChange={() => toggleUnit(unit)} />
                  <span className="text-sm font-medium">{unit}</span>
                  <span className="text-xs text-muted-foreground">→ {getCoMapping(unit)}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Bloom's Taxonomy Reference */}
          <div className="rounded-lg bg-muted p-4">
            <p className="text-sm font-semibold mb-2">Bloom's Taxonomy Levels</p>
            <div className="flex flex-wrap gap-2">
              {BLOOM_LEVELS.map((level, i) => (
                <span key={level} className="text-xs bg-card px-2 py-1 rounded font-mono">
                  {level}
                </span>
              ))}
            </div>
          </div>

          <Button onClick={generatePaper} disabled={generating} className="w-full gradient-primary text-primary-foreground">
            {generating ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Generating Paper... ({elapsedTime}s)</> : "Generate Question Paper"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
