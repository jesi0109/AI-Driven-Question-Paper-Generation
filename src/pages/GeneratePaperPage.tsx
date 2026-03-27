import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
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

    const syllabusContext = relevantNotes
      .map((n: any) => `[${n.unit}${n.chapter ? ` - ${n.chapter}` : ""}]\n${n.syllabus_content || ""}\n${n.extracted_text || ""}`)
      .join("\n\n");

    setGenerating(true);
    try {
      const sectionACount = paperType === "unit" ? 5 : 10;
      const sectionAMarks = 2;
      const sectionBCount = 5;
      const sectionBMarks = paperType === "unit" ? 8 : 16;
      const totalMarks = paperType === "unit" ? 50 : 100;

      const prompt = `You are an expert exam paper generator. Based on the following syllabus content, generate a ${paperType === "unit" ? "Unit Test" : "Model Exam"} question paper.

SYLLABUS CONTENT:
${syllabusContext}

REQUIREMENTS:
- Subject: ${subject}
- Selected Units: ${selectedUnits.join(", ")}

SECTION A: ${sectionACount} questions × ${sectionAMarks} marks each
- Short answer questions (Remember, Understand level)
- Mix of K1 and K2 levels

SECTION B: ${sectionBCount} questions × ${sectionBMarks} marks each
${paperType === "model" ? "- Each question must have TWO options (A and B) for choice" : "- Detailed answer questions"}
- Mix of K3, K4, K5, K6 levels

RULES:
- Questions MUST come from the provided syllabus only
- Each question must have a CO (Course Outcome) mapping based on unit:
${selectedUnits.map(u => `  ${u} → ${getCoMapping(u)}`).join("\n")}
- Each question must have a Bloom's taxonomy level (K1-K6)
- Ensure balanced difficulty
- No repeated questions
- Cover the syllabus comprehensively

Return ONLY valid JSON in this exact format:
{
  "sectionA": [
    {"number": 1, "text": "question text", "marks": ${sectionAMarks}, "co": "CO1", "bloom": "K1", "unit": "Unit 1"}
  ],
  "sectionB": [
    {"number": 1, "text": "question text", "marks": ${sectionBMarks}, "co": "CO1", "bloom": "K3", "unit": "Unit 1"${paperType === "model" ? ', "hasChoice": true, "choiceText": "alternative question text"' : ""}}
  ]
}`;

      const { result } = await apiFetch('/generate-questions', {
        method: 'POST',
        body: JSON.stringify({ prompt, type: "generate" })
      });
      
      setPaperData(result);
      setShowPreview(true);

      // Save to local database
      await apiFetch('/papers', {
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
      });

      toast.success("Question paper generated!");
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
    try {
      const relevantNotes = notes.filter((n: any) => n.subject === subject && selectedUnits.includes(n.unit));
      const syllabusContext = relevantNotes
        .map((n: any) => `[${n.unit}]\n${n.syllabus_content || ""}\n${n.extracted_text || ""}`)
        .join("\n\n");

      const allQuestions = [
        ...paperData.sectionA.map(q => `Q${q.number} (${q.marks}m): ${q.text}`),
        ...paperData.sectionB.map(q => `Q${q.number} (${q.marks}m): ${q.text}${q.hasChoice ? `\nOR\n${q.choiceText}` : ""}`),
      ].join("\n\n");

      const prompt = `Based on the following syllabus content, provide structured, accurate, exam-oriented answers for all questions.

SYLLABUS:
${syllabusContext}

QUESTIONS:
${allQuestions}

Provide answers in JSON format:
{
  "answers": [
    {"questionNumber": 1, "section": "A", "answer": "detailed answer text"}
  ]
}`;

      const { result } = await apiFetch('/generate-questions', {
        method: 'POST',
        body: JSON.stringify({ prompt, type: "answer" })
      });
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
            {generatingAnswers ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Generating...</> : "Generate Answer Key"}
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
            {generating ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Generating Paper...</> : "Generate Question Paper"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
