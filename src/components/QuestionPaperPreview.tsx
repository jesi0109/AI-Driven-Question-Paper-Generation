import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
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

const bc = "1px solid black";
const cs: React.CSSProperties = { border: bc, padding: "5px 8px", fontSize: "12px", fontWeight: "bold" };
const cc: React.CSSProperties = { ...cs, textAlign: "center" };

export default function QuestionPaperPreview({
  paperType, subject, subjectCode, collegeName, department, paperData, answerKey,
  semester, academicYear, examTitle, credits, branch, examDate
}: Props) {
  const paperRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);

  const formatDate = (dateVal?: string) => {
    if (!dateVal) return new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
    return new Date(dateVal).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
  };

  const dateStr = formatDate(examDate);
  const totalMarks = paperType === "unit" ? 50 : 100;
  const sectionAMarks = 2;
  const sectionBMarks = paperType === "unit" ? 8 : 16;
  const sectionATotal = paperData.sectionA.length * sectionAMarks;
  const sectionBTotal = paperData.sectionB.length * sectionBMarks;
  const duration = paperType === "unit" ? "1:30 Hrs." : "3:00 Hrs.";

  const downloadPDF = async (ref: React.RefObject<HTMLDivElement>, filename: string) => {
    if (!ref.current) return;
    try {
      const [jsPDFModule, html2canvasModule]: any = await Promise.all([import("jspdf"), import("html2canvas")]);
      const jsPDF = jsPDFModule.jsPDF || jsPDFModule.default;
      const html2canvas = html2canvasModule.default || html2canvasModule;

      const el = ref.current;

      // Save original styles
      const origWidth = el.style.width;
      const origMaxWidth = el.style.maxWidth;
      const origPadding = el.style.padding;
      const origShadow = el.style.boxShadow;
      const origRadius = el.style.borderRadius;

      // Apply A4-like styles for consistent PDF output - fill full A4
      el.style.width = "820px";
      el.style.maxWidth = "820px";
      el.style.padding = "15px 45px";
      el.style.boxShadow = "none";
      el.style.borderRadius = "0";

      const canvas = await html2canvas(el, { scale: 2, useCORS: true, logging: false, backgroundColor: "#ffffff" });

      // Restore original styles
      el.style.width = origWidth;
      el.style.maxWidth = origMaxWidth;
      el.style.padding = origPadding;
      el.style.boxShadow = origShadow;
      el.style.borderRadius = origRadius;

      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      const pdf = new jsPDF("p", "mm", "a4");
      const imgData = canvas.toDataURL("image/jpeg", 0.85);

      // If content fits on one page, use as-is. Otherwise scale to fit one page.
      const usableHeight = pageHeight - 5; // 5mm bottom margin
      if (imgHeight <= usableHeight) {
        pdf.addImage(imgData, "JPEG", 0, 0, imgWidth, imgHeight, undefined, 'FAST');
      } else {
        // Scale down to fit on one A4 page
        const scale = usableHeight / imgHeight;
        const scaledHeight = imgHeight * scale;
        pdf.addImage(imgData, "JPEG", 0, 2, imgWidth, scaledHeight, undefined, 'FAST');
      }
      const safeFilename = filename.trim().toLowerCase().replace(/\.pdf$/i, '').replace(/[^a-z0-9]/gi, '_').replace(/_{2,}/g, '_').substring(0, 100);
      pdf.save(`${safeFilename}.pdf`);
      toast.success(`Downloaded: ${safeFilename}.pdf`);
    } catch (error) {
      console.error("PDF Generation Error:", error);
      toast.error("Failed to generate PDF. Try the Print button instead.");
    }
  };

  // Render a question row (no borders, just aligned text)
  const renderQuestion = (q: Question, displayNum: number) => (
    <div key={`q-${displayNum}`} style={{ display: "flex", alignItems: "flex-start", padding: "6px 0", fontSize: "14px", lineHeight: 1.6 }}>
      <span style={{ width: "40px", flexShrink: 0, textAlign: "center" }}>{displayNum}</span>
      <span style={{ flex: 1, paddingRight: "10px" }}>{q.text}</span>
      <span style={{ width: "55px", flexShrink: 0, textAlign: "center" }}>{q.marks}.0</span>
      <span style={{ width: "50px", flexShrink: 0, textAlign: "center" }}>{q.co}</span>
      <span style={{ width: "35px", flexShrink: 0, textAlign: "center" }}>{q.bloom.replace("K", "")}</span>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Download buttons */}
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

      {/* Question Paper */}
      <div ref={paperRef} data-paper className="bg-white text-black p-6 sm:p-10 rounded-lg shadow-card max-w-4xl mx-auto" style={{ fontFamily: "Times New Roman, serif", lineHeight: 1.5 }}>

        {/* Register No / Name */}
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px", fontSize: "12px" }}>
          <span>Register No. .................................</span>
          <span>Name .................................................</span>
        </div>

        {/* Header Table */}
        <table style={{ width: "100%", borderCollapse: "collapse", border: "2px solid black" }}>
          <tbody>
            {/* Row 1: Logo + College Name */}
            <tr>
              <td rowSpan={2} style={{ ...cc, width: "12%" }}>
                <img src="/college-logo.png" alt="Logo" style={{ maxHeight: "55px", maxWidth: "55px", objectFit: "contain" }} />
              </td>
              <td colSpan={5} style={{ ...cc, fontSize: "15px" }}>
                {collegeName || "Adhiyamaan College of Engineering (Autonomous)"}
              </td>
            </tr>
            {/* Row 2: Question Paper | CSE + Department */}
            <tr>
              <td colSpan={2} style={{ ...cc, fontSize: "13px" }}>Question Paper</td>
              <td colSpan={3} style={{ ...cc, fontSize: "11px" }}>
                {branch || "CSE"}<br/>
                DEPARTMENT OF {(department || "COMPUTER SCIENCE ENGINEERING").toUpperCase()}
              </td>
            </tr>
            {/* Row 3: Branch + Semester | Academic Year */}
            <tr>
              <td style={{ ...cc, fontSize: "11px" }} colSpan={2}>
                {branch || "B. E. COMPUTER SCIENCE ENGINEERING"}
              </td>
              <td style={{ ...cc, fontSize: "11px" }}>
                Semester {semester || "8A"}
              </td>
              <td colSpan={3} style={{ ...cc, fontSize: "11px" }}>
                Academic Year: {academicYear || "2025-26"}
              </td>
            </tr>
            {/* Row 4: Course Code | Credits | Course Name */}
            <tr>
              <td colSpan={2} style={{ ...cs, fontSize: "11px" }}>
                Course Code: {subjectCode || "822CSE15"}
              </td>
              <td style={{ ...cc, fontSize: "11px" }}>
                L-T-P Credits: {credits || "3-0-0-3"}
              </td>
              <td colSpan={3} style={{ ...cc, fontSize: "11px" }}>
                Course Name: {subject.toUpperCase()}
              </td>
            </tr>
            {/* Row 5: Time | Exam Title | Date | Max Marks */}
            <tr>
              <td colSpan={2} style={{ ...cs, fontSize: "11px" }}>
                Time: {duration}
              </td>
              <td style={{ ...cc, fontSize: "11px" }}>
                {examTitle || "CIA - II"}
              </td>
              <td style={{ ...cc, fontSize: "11px" }}>
                Date: {dateStr}
              </td>
              <td colSpan={2} style={{ ...cc, fontSize: "11px" }}>
                Maximum Marks: {totalMarks}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Question / No. / Mark / CO / BL header line */}
        <div style={{ display: "flex", alignItems: "baseline", fontWeight: "bold", fontSize: "14px", padding: "8px 0 4px", marginTop: "15px" }}>
          <span style={{ width: "40px", textAlign: "center", fontSize: "14px" }}>No.</span>
          <span style={{ flex: 1, textAlign: "center" }}>Question</span>
          <span style={{ width: "55px", textAlign: "center", fontSize: "14px" }}>Mark</span>
          <span style={{ width: "50px", textAlign: "center", fontSize: "14px" }}>CO</span>
          <span style={{ width: "35px", textAlign: "center", fontSize: "14px" }}>BL</span>
        </div>

        {/* Questions body - no cell borders, clean list */}
        <div data-questions style={{ padding: "0 4px" }}>

          {/* PART A */}
          <div style={{ textAlign: "center", fontWeight: "bold", fontSize: "15px", padding: "10px 0 6px" }}>
            PART - A ({paperData.sectionA.length}*{sectionAMarks}={sectionATotal})
          </div>

          {paperData.sectionA.map((q) => renderQuestion(q, q.number))}

          {/* PART B */}
          <div style={{ textAlign: "center", fontWeight: "bold", fontSize: "15px", padding: "10px 0 6px" }}>
            PART - B ({paperData.sectionB.length}*{sectionBMarks}={sectionBTotal})
          </div>

          {paperData.sectionB.map((q) => {
            const displayNum = paperData.sectionA.length + q.number;
            return (
              <div key={`b-${q.number}`}>
                {/* Show (a) label if question has choice */}
                <div style={{ display: "flex", alignItems: "flex-start", padding: "6px 0", fontSize: "14px", lineHeight: 1.6 }}>
                  <span style={{ width: "40px", flexShrink: 0, textAlign: "center" }}>{displayNum}</span>
                  <span style={{ flex: 1, paddingRight: "10px" }}>
                    {q.hasChoice && <strong>(A) </strong>}{q.text}
                  </span>
                  <span style={{ width: "55px", flexShrink: 0, textAlign: "center" }}>{q.marks}.0</span>
                  <span style={{ width: "50px", flexShrink: 0, textAlign: "center" }}>{q.co}</span>
                  <span style={{ width: "35px", flexShrink: 0, textAlign: "center" }}>{q.bloom.replace("K", "")}</span>
                </div>
                {q.hasChoice && q.choiceText && (
                  <>
                    <div style={{ textAlign: "center", fontWeight: "bold", fontSize: "12px", padding: "2px 0" }}>OR</div>
                    <div style={{ display: "flex", alignItems: "flex-start", padding: "6px 0", fontSize: "14px", lineHeight: 1.6 }}>
                      <span style={{ width: "40px", flexShrink: 0 }}></span>
                      <span style={{ flex: 1, paddingRight: "10px" }}>
                        <strong>(B) </strong>{q.choiceText}
                      </span>
                      <span style={{ width: "55px", flexShrink: 0, textAlign: "center" }}>{q.marks}.0</span>
                      <span style={{ width: "50px", flexShrink: 0, textAlign: "center" }}>{q.co}</span>
                      <span style={{ width: "35px", flexShrink: 0, textAlign: "center" }}>{q.bloom.replace("K", "")}</span>
                    </div>
                  </>
                )}
              </div>
            );
          })}

        </div>

        <div style={{ height: "20px" }}></div>

        {/* CO: Course Outcomes */}
        <div style={{ fontSize: "13px", textAlign: "left", lineHeight: 1.6, wordWrap: "break-word", overflowWrap: "break-word", marginLeft: "40px" }}>
          <p style={{ fontWeight: "bold", marginBottom: "3px" }}>CO: Course Outcomes</p>
          <p style={{ paddingLeft: "15px", margin: "3px 0" }}>&#8226; CO1: Demonstrate the applications of basic concepts of an algorithm and counting principles in combinatorial mathematics.</p>
          <p style={{ paddingLeft: "15px", margin: "3px 0" }}>&#8226; CO2: Acquaint with the graph theory concepts which serves as the base for the real time applications in network analysis.</p>
        </div>

        {/* BL: Blooms Taxonomy Level */}
        <div style={{ fontSize: "13px", marginTop: "8px", textAlign: "left", lineHeight: 1.6, wordWrap: "break-word", overflowWrap: "break-word", marginLeft: "40px" }}>
          <p style={{ fontWeight: "bold", marginBottom: "3px" }}>BL: Blooms Taxonomy Level</p>
          <p style={{ paddingLeft: "15px", margin: "3px 0" }}>K1 –Remembering, K2 –Understanding, K3 –Applying, K4 –Analysing, K5 –Evaluating, K6 –Creating.</p>
        </div>

        {/* Signature Footer */}
        <table style={{ width: "100%", borderCollapse: "collapse", border: "2px solid black", marginTop: "15px" }}>
          <tbody>
            <tr>
              <td style={{ ...cc, width: "33%", fontSize: "13px" }}>Prepared By Course-in-Charge</td>
              <td style={{ ...cc, width: "33%", fontSize: "13px" }}>Verified By DQAC</td>
              <td style={{ ...cc, width: "34%", fontSize: "13px" }}>Approved By HOD</td>
            </tr>
            <tr>
              <td style={{ border: bc, height: "45px" }}></td>
              <td style={{ border: bc, height: "45px" }}></td>
              <td style={{ border: bc, height: "45px" }}></td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Answer Key */}
      {answerKey && (
        <div ref={answerRef} className="bg-white text-black rounded-lg shadow-card max-w-4xl mx-auto" style={{ fontFamily: "'Segoe UI', 'Inter', sans-serif", padding: 0 }}>

          {/* Header Banner */}
          <div style={{ background: "linear-gradient(135deg, #1a237e, #283593, #3949ab)", padding: "20px 30px", borderRadius: "8px 8px 0 0", color: "white", textAlign: "center" }}>
            <h2 style={{ fontSize: "22px", fontWeight: "800", margin: 0, letterSpacing: "1px" }}>ANSWER KEY</h2>
            <p style={{ fontSize: "15px", margin: "6px 0 0", opacity: 0.9, fontWeight: "500" }}>{subject.toUpperCase()}</p>
            <p style={{ fontSize: "11px", margin: "4px 0 0", opacity: 0.7 }}>{paperType === "unit" ? "Unit Test" : "Model Exam"} | {paperType === "unit" ? "50" : "100"} Marks</p>
          </div>

          <div style={{ padding: "20px 25px" }}>
            {/* Part A Section */}
            <div style={{ marginBottom: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
                <div style={{ background: "#e8eaf6", color: "#1a237e", fontWeight: "700", fontSize: "13px", padding: "6px 14px", borderRadius: "20px" }}>PART - A</div>
                <span style={{ fontSize: "12px", color: "#666" }}>{sectionAMarks} Marks Each | 2-3 Key Points</span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                {answerKey.answers?.filter((a: any) => a.questionNumber <= paperData.sectionA.length).map((a: any, i: number) => (
                  <div key={i} style={{ background: "#f8f9ff", border: "1px solid #e0e3f0", borderRadius: "8px", padding: "10px 14px" }}>
                    <p style={{ fontWeight: "700", fontSize: "12px", color: "#1a237e", marginBottom: "5px" }}>Q{a.questionNumber}</p>
                    <ul style={{ margin: 0, paddingLeft: "14px", listStyle: "none", fontSize: "11px", lineHeight: 1.6, color: "#333" }}>
                      {String(a.answer).split("\n").filter((l: string) => l.trim()).map((line: string, j: number) => (
                        <li key={j} style={{ marginBottom: "2px" }}>
                          <span style={{ color: "#3949ab", marginRight: "5px" }}>&#9679;</span>
                          {line.trim().replace(/^[•\-]\s*/, "")}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Part B Section */}
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
                <div style={{ background: "#e8f5e9", color: "#1b5e20", fontWeight: "700", fontSize: "13px", padding: "6px 14px", borderRadius: "20px" }}>PART - B</div>
                <span style={{ fontSize: "12px", color: "#666" }}>{sectionBMarks} Marks Each | 5-6 Key Points</span>
              </div>

              {answerKey.answers?.filter((a: any) => a.questionNumber > paperData.sectionA.length).map((a: any, i: number) => (
                <div key={i} style={{ background: "#f6fdf6", border: "1px solid #c8e6c9", borderRadius: "8px", padding: "12px 16px", marginBottom: "10px" }}>
                  <p style={{ fontWeight: "700", fontSize: "13px", color: "#1b5e20", marginBottom: "6px" }}>Q{a.questionNumber}</p>
                  <ul style={{ margin: 0, paddingLeft: "14px", listStyle: "none", fontSize: "11.5px", lineHeight: 1.7, color: "#333" }}>
                    {String(a.answer).split("\n").filter((l: string) => l.trim()).map((line: string, j: number) => (
                      <li key={j} style={{ marginBottom: "3px" }}>
                        <span style={{ color: "#2e7d32", marginRight: "5px" }}>&#9679;</span>
                        {line.trim().replace(/^[•\-]\s*/, "")}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div style={{ textAlign: "center", marginTop: "15px", paddingTop: "10px", borderTop: "1px solid #e0e0e0" }}>
              <p style={{ fontSize: "10px", color: "#999" }}>Generated by SmartPaper AI | {subject} | {new Date().toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
