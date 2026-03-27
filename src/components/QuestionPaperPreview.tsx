import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Download, FileText } from "lucide-react";
import { toast } from "sonner";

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

interface Props {
  paperType: "unit" | "model";
  subject: string;
  subjectCode: string;
  collegeName: string;
  department: string;
  paperData: PaperData;
  answerKey?: any;
  semester?: string;
  academicYear?: string;
  examTitle?: string;
  credits?: string;
  branch?: string;
  examDate?: string;
}

export default function QuestionPaperPreview({
  paperType, subject, subjectCode, collegeName, department, paperData, answerKey,
  semester, academicYear, examTitle, credits, branch, examDate
}: Props) {
  const paperRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);

  const today = new Date();
  const formatDisplayDate = (dateVal?: string) => {
    if (!dateVal) return today.toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
    const d = new Date(dateVal);
    // Since type="date" input returns YYYY-MM-DD
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
  };
  const dateStr = formatDisplayDate(examDate);
  const totalMarks = paperType === "unit" ? 50 : 100;
  const sectionAMarks = 2;
  const sectionBMarks = paperType === "unit" ? 8 : 16;

  const downloadPDF = async (ref: React.RefObject<HTMLDivElement>, filename: string) => {
    if (!ref.current) return;
    
    try {
      // Dynamically load heavy libraries
      const [jsPDFModule, html2canvasModule]: any = await Promise.all([
        import("jspdf"),
        import("html2canvas")
      ]);

      const jsPDF = jsPDFModule.jsPDF || jsPDFModule.default;
      const html2canvas = html2canvasModule.default || html2canvasModule;

      const canvas = await html2canvas(ref.current, { 
        scale: 2, 
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff"
      });
      
      const imgWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      const pdf = new jsPDF("p", "mm", "a4");
      
      // Use JPEG with compression to reduce file size significantly (e.g., from 10MB to <1MB)
      const imgData = canvas.toDataURL("image/jpeg", 0.75);

      let heightLeft = imgHeight;
      let position = 0;

      // Add first page
      pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pageHeight;
      }

      // Sanitize filename: remove spaces/special chars, ensure .pdf extension
      // This prevents the browser from giving it a generic UUID-like name
      const safeFilename = filename.trim()
        .toLowerCase()
        .replace(/\.pdf$/i, '')           // Remove existing .pdf if any
        .replace(/[^a-z0-9]/gi, '_')      // Replace special chars with underscore
        .replace(/_{2,}/g, '_')           // Remove double underscores
        .substring(0, 100);                // Limit length
      
      const finalName = `${safeFilename}.pdf`;

      // Set PDF properties which helps some browsers/download managers
      pdf.setProperties({
        title: finalName,
        subject: `Question Paper for ${subject}`,
        author: collegeName || 'EduGenius AI',
        creator: 'EduGenius AI Generator'
      });

      // Standard download method - most reliable when handled properly
      pdf.save(finalName);

      toast.success(`Downloaded: ${finalName}`);
    } catch (error) {
      console.error("PDF Generation Error:", error);
      toast.error("Failed to generate PDF. You can try the 'Print' button as an alternative.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Question Paper */}
      <div className="no-print flex gap-2 flex-wrap">
        <Button onClick={() => downloadPDF(paperRef, `${subject}_${paperType}_paper.pdf`)} variant="outline">
          <Download className="h-4 w-4 mr-2" /> Download Paper PDF
        </Button>
        {answerKey && (
          <Button onClick={() => downloadPDF(answerRef, `${subject}_answer_key.pdf`)} variant="outline">
            <Download className="h-4 w-4 mr-2" /> Download Answer Key PDF
          </Button>
        )}
      </div>

      <div ref={paperRef} className="bg-card p-4 sm:p-8 rounded-lg shadow-card max-w-5xl mx-auto" style={{ fontFamily: "serif" }}>
        {/* Professional Header - Table Based for html2canvas compatibility */}
        <div className="flex justify-between text-xs mb-1">
          <p>Register No. : ...............................................</p>
          <p>Name: ...............................................</p>
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse", border: "1px solid black", marginBottom: "1.5rem" }}>
          <tbody>
            <tr>
              <td style={{ width: "15%", border: "1px solid black", padding: "0.5rem" }} className="text-center align-middle">
                <div className="h-16 flex items-center justify-center overflow-hidden">
                  <img src="/college-logo.png" alt="College Logo" className="max-h-full max-w-full object-contain" />
                </div>
              </td>
              <td style={{ width: "85%", border: "1px solid black", padding: "0.5rem" }} className="text-center align-middle">
                <h1 className="text-xl font-bold uppercase">{collegeName || "ADHIYAMAAN COLLEGE OF ENGINEERING (AUTONOMOUS)"}</h1>
              </td>
            </tr>
            <tr>
              <td colSpan={2} style={{ border: "1px solid black", padding: 0 }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <tbody>
                    <tr>
                      <td style={{ width: "45%", borderRight: "1px solid black", borderBottom: "1px solid black", padding: "0.5rem" }} className="text-center align-middle">
                        <h2 className="text-lg font-bold">Question Paper</h2>
                      </td>
                      <td style={{ width: "55%", borderBottom: "1px solid black", padding: "0.5rem" }} className="text-center align-middle">
                        <h2 className="text-sm font-bold uppercase">{branch || department || "CSE"}</h2>
                      </td>
                    </tr>
                    <tr>
                      <td style={{ width: "45%", borderRight: "1px solid black", borderBottom: "1px solid black", padding: "0.5rem" }} className="text-center align-middle text-sm font-bold">
                        {branch || "B. E. COMPUTER SCIENCE ENGINEERING"}
                      </td>
                      <td style={{ width: "55%", borderBottom: "1px solid black", padding: "0.5rem" }} className="text-center align-middle text-sm font-bold uppercase">
                        DEPARTMENT OF {department || branch || "COMPUTER SCIENCE ENGINEERING"}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ width: "45%", borderRight: "1px solid black", borderBottom: "1px solid black", padding: "0.5rem" }} className="text-center align-middle text-sm font-bold">
                        Semester {semester || "7A"}
                      </td>
                      <td style={{ width: "55%", borderBottom: "1px solid black", padding: "0.5rem" }} className="text-center align-middle text-sm font-bold">
                        Academic Year: {academicYear || "2025-26"}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
            <tr>
              <td colSpan={2} style={{ border: "1px solid black", padding: 0 }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <tbody>
                    <tr>
                      <td style={{ width: "25%", borderRight: "1px solid black", borderBottom: "1px solid black", padding: "0.5rem" }} className="align-middle">
                        <p className="text-[10px] font-bold">Course Code: {subjectCode || "722CIE01"}</p>
                      </td>
                      <td style={{ width: "20%", borderRight: "1px solid black", borderBottom: "1px solid black", padding: "0.5rem" }} className="text-center align-middle">
                        <p className="text-[10px] font-bold">L-T-P Credits: {credits || "3003"}</p>
                      </td>
                      <td style={{ width: "55%", borderBottom: "1px solid black", padding: "0.5rem" }} className="text-center align-middle text-sm font-bold uppercase">
                        Course Name: {subject.toUpperCase()}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ width: "25%", borderRight: "1px solid black", padding: "0.5rem" }} className="text-center align-middle text-[10px] font-bold uppercase">
                        Time: 3:00 Hrs.
                      </td>
                      <td colSpan={2} style={{ padding: 0 }}>
                        <table style={{ width: "100%", borderCollapse: "collapse" }}>
                          <tbody>
                            <tr>
                              <td style={{ width: "20%", borderRight: "1px solid black", padding: "0.5rem" }} className="text-center align-middle text-[10px] font-bold uppercase">
                                {examTitle || "CIA II"}
                              </td>
                              <td style={{ width: "33%", borderRight: "1px solid black", padding: "0.5rem" }} className="text-center align-middle text-[10px] font-bold">
                                Date: {dateStr}
                              </td>
                              <td style={{ width: "47%", padding: "0.5rem" }} className="text-center align-middle text-[10px] font-bold uppercase">
                                Maximum Marks: {totalMarks}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>

        {/* Section A */}
        <div className="mb-6">
          <h4 className="font-bold text-sm text-center mb-3 uppercase">
            Section A — ({paperData.sectionA.length} × {sectionAMarks} = {paperData.sectionA.length * sectionAMarks} Marks)
          </h4>
          <p className="text-xs text-center mb-3 italic">Answer ALL questions</p>
          <div className="space-y-2">
            {paperData.sectionA.map((q) => (
              <div key={q.number} className="flex text-sm">
                <span className="w-8 font-semibold shrink-0">{q.number}.</span>
                <span className="flex-1">{q.text}</span>
                <span className="shrink-0 ml-2 text-xs font-mono">
                  {q.co} {q.bloom}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Section B */}
        <div>
          <h4 className="font-bold text-sm text-center mb-3 uppercase">
            Section B — ({paperData.sectionB.length} × {sectionBMarks} = {paperData.sectionB.length * sectionBMarks} Marks)
          </h4>
          <p className="text-xs text-center mb-3 italic">
            {paperType === "model" ? "Answer ALL questions (Choose either A or B)" : "Answer ALL questions"}
          </p>
          <div className="space-y-3">
            {paperData.sectionB.map((q) => (
              <div key={q.number} className="text-sm">
                <div className="flex">
                  <span className="w-8 font-semibold shrink-0">{q.number}.</span>
                  {q.hasChoice && <span className="font-semibold mr-1">(A)</span>}
                  <span className="flex-1">{q.text}</span>
                  <span className="shrink-0 ml-2 text-xs font-mono">
                    {q.co} {q.bloom}
                  </span>
                </div>
                {q.hasChoice && q.choiceText && (
                  <div className="flex mt-1 ml-8">
                    <span className="text-xs text-center w-full font-bold my-1">OR</span>
                  </div>
                )}
                {q.hasChoice && q.choiceText && (
                  <div className="flex ml-8">
                    <span className="font-semibold mr-1">(B)</span>
                    <span className="flex-1">{q.choiceText}</span>
                    <span className="shrink-0 ml-2 text-xs font-mono">
                      {q.co} {q.bloom}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Answer Key */}
      {answerKey && (
        <div ref={answerRef} className="bg-card p-8 rounded-lg shadow-card max-w-5xl mx-auto" style={{ fontFamily: "serif" }}>
          <h2 className="text-lg font-bold text-center mb-6 uppercase border-b-2 border-foreground pb-3">Answer Key — {subject}</h2>
          <div className="space-y-4">
            {answerKey.answers?.map((a: any, i: number) => (
              <div key={i} className="text-sm">
                <p className="font-bold">Q{a.questionNumber} (Section {a.section}):</p>
                <p className="ml-4 whitespace-pre-wrap">{a.answer}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
