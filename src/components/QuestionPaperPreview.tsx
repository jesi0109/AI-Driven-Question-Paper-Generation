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
  teacherName?: string;
}

const bc = "1px solid black";
const cs: React.CSSProperties = { border: bc, padding: "5px 8px", fontSize: "12px", fontWeight: "bold" };
const cc: React.CSSProperties = { ...cs, textAlign: "center" };

export default function QuestionPaperPreview({
  paperType, subject, subjectCode, collegeName, department, paperData, answerKey,
  semester, academicYear, examTitle, credits, branch, examDate, teacherName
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

  const downloadPDF = async (ref: React.RefObject<HTMLDivElement>, filename: string, fitOnePage = false) => {
    if (!ref.current) return;
    try {
      const [jsPDFModule, html2canvasModule]: any = await Promise.all([import("jspdf"), import("html2canvas")]);
      const jsPDF = jsPDFModule.jsPDF || jsPDFModule.default;
      const html2canvas = html2canvasModule.default || html2canvasModule;

      const el = ref.current;

      const origWidth = el.style.width;
      const origMaxWidth = el.style.maxWidth;
      const origPadding = el.style.padding;
      const origShadow = el.style.boxShadow;
      const origRadius = el.style.borderRadius;

      el.style.width = "850px";
      el.style.maxWidth = "850px";
      el.style.padding = "30px 35px";
      el.style.boxShadow = "none";
      el.style.borderRadius = "0";

      // Measure question positions AFTER applying PDF styles, BEFORE screenshot
      const elHeight = el.scrollHeight;
      const questionBreaks: { top: number; bottom: number }[] = [];
      const aqElements = el.querySelectorAll('[data-aq]');
      aqElements.forEach((child: any) => {
        questionBreaks.push({
          top: child.offsetTop / elHeight,    // as fraction 0-1
          bottom: (child.offsetTop + child.offsetHeight) / elHeight,
        });
      });

      const canvas = await html2canvas(el, { scale: 2, useCORS: true, logging: false, backgroundColor: "#ffffff" });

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

      if (fitOnePage && imgHeight > pageHeight) {
        const scale = (pageHeight - 5) / imgHeight;
        pdf.addImage(imgData, "JPEG", 0, 2, imgWidth, imgHeight * scale, undefined, 'FAST');
      } else if (imgHeight <= pageHeight) {
        pdf.addImage(imgData, "JPEG", 0, 0, imgWidth, imgHeight, undefined, 'FAST');
      } else {
        // Multi-page with smart page breaks
        const totalPx = canvas.height;
        const pagePx = Math.floor(totalPx * (pageHeight / imgHeight));

        // Convert fractional positions to pixel positions
        const qRanges = questionBreaks.map(q => ({
          top: Math.floor(q.top * totalPx),
          bottom: Math.ceil(q.bottom * totalPx),
        }));

        let currentY = 0;
        let pageNum = 0;

        while (currentY < totalPx) {
          if (pageNum > 0) pdf.addPage();

          let endY = Math.min(currentY + pagePx, totalPx);

          // Check if any question is split at endY — if so, break before it
          if (endY < totalPx) {
            for (const q of qRanges) {
              if (q.top < endY && q.bottom > endY && q.top > currentY) {
                endY = q.top;
                break;
              }
            }
          }

          const sliceH = endY - currentY;

          // Create full A4 page with white background
          const pageCanvas = document.createElement("canvas");
          pageCanvas.width = canvas.width;
          pageCanvas.height = pagePx;
          const ctx = pageCanvas.getContext("2d")!;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
          // Add top margin on pages after the first
          const topOffset = pageNum > 0 ? 100 : 0;
          ctx.drawImage(canvas, 0, currentY, canvas.width, sliceH, 0, topOffset, canvas.width, sliceH);

          const pageImg = pageCanvas.toDataURL("image/jpeg", 0.85);
          pdf.addImage(pageImg, "JPEG", 0, 0, imgWidth, pageHeight, undefined, 'FAST');

          currentY = endY;
          pageNum++;
          if (pageNum > 10) break;
        }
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
        <Button onClick={() => downloadPDF(paperRef, `${subject}_${paperType}_paper.pdf`, paperType === "unit")} variant="outline">
          <Download className="h-4 w-4 mr-2" /> Download Paper PDF
        </Button>
        {answerKey && (
          <Button onClick={() => downloadPDF(answerRef, `${subject}_answer_key.pdf`, true)} variant="outline">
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

          {paperData.sectionB.map((q, idx) => {
            const displayNum = paperData.sectionA.length + q.number;
            return (
              <div key={`b-${q.number}`} data-aq>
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

        <div style={{ height: "35px" }}></div>

        {/* CO: Course Outcomes - dynamic based on COs used */}
        {(() => {
          const coDesc: Record<string, string> = {
            "CO1": "Demonstrate the applications of basic concepts of an algorithm and counting principles in combinatorial mathematics.",
            "CO2": "Acquaint with the graph theory concepts which serves as the base for the real time applications in network analysis.",
            "CO3": "Expertise the knowledge of logics helps to verify the correctness of computer programs and to draw conclusions from scientific experiments.",
            "CO4": "Internalize the abstract algebraic structures which provide the ability to deal the theory of sequential machines, formal languages and syntactic analysis.",
            "CO5": "Apply the concept of Lattices and Boolean algebra.",
          };
          const usedCOs = Array.from(new Set([
            ...paperData.sectionA.map(q => q.co),
            ...paperData.sectionB.map(q => q.co),
          ])).sort();
          return (
            <div style={{ fontSize: "14px", textAlign: "left", lineHeight: 1.6, wordWrap: "break-word", overflowWrap: "break-word", marginLeft: "40px" }}>
              <p style={{ fontWeight: "bold", marginBottom: "4px", fontSize: "15px" }}>CO: Course Outcomes</p>
              {usedCOs.map(co => (
                <p key={co} style={{ paddingLeft: "15px", margin: "3px 0" }}>&#8226; {co}: {coDesc[co] || `Course Outcome ${co.replace("CO", "")}`}</p>
              ))}
            </div>
          );
        })()}

        {/* BL: Blooms Taxonomy Level */}
        <div style={{ fontSize: "14px", marginTop: "10px", textAlign: "left", lineHeight: 1.6, wordWrap: "break-word", overflowWrap: "break-word", marginLeft: "40px" }}>
          <p style={{ fontWeight: "bold", marginBottom: "4px", fontSize: "15px" }}>BL: Blooms Taxonomy Level</p>
          <p style={{ paddingLeft: "15px", margin: "3px 0" }}>K1 –Remembering, K2 –Understanding, K3 –Applying, K4 –Analysing, K5 –Evaluating, K6 –Creating.</p>
        </div>

        {/* Signature Footer */}
        <table style={{ width: "100%", borderCollapse: "collapse", border: "2px solid black", marginTop: "25px" }}>
          <tbody>
            <tr>
              <td style={{ ...cc, width: "33%", fontSize: "13px" }}>Prepared By Course-in-Charge</td>
              <td style={{ ...cc, width: "33%", fontSize: "13px" }}>Verified By DQAC</td>
              <td style={{ ...cc, width: "34%", fontSize: "13px" }}>Approved By HOD</td>
            </tr>
            <tr>
              <td style={{ border: bc, height: "65px", textAlign: "left", verticalAlign: "top", fontSize: "13px", paddingTop: "8px", paddingLeft: "10px" }}>{teacherName || ""}</td>
              <td style={{ border: bc, height: "65px" }}></td>
              <td style={{ border: bc, height: "65px", textAlign: "left", verticalAlign: "top", fontSize: "13px", paddingTop: "8px", paddingLeft: "10px" }}>G Fathima</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Answer Key */}
      {answerKey && (
        <div ref={answerRef} className="bg-white text-black p-6 sm:p-8 rounded-lg shadow-card max-w-4xl mx-auto" style={{ fontFamily: "Georgia, 'Cambria', serif", lineHeight: 1.6, color: "#1a1a1a" }}>

          {/* Header */}
          <h2 style={{ textAlign: "center", fontSize: "16px", fontWeight: "bold", letterSpacing: "2px", textTransform: "uppercase", margin: "0 0 20px", paddingBottom: "8px", borderBottom: "2px solid #333" }}>
            ANSWER KEY — {subject.toUpperCase()}
          </h2>

          {/* Part A */}
          {answerKey.answers?.filter((a: any) => a.questionNumber <= paperData.sectionA.length).map((a: any, i: number) => (
            <div key={i} data-aq style={{ borderBottom: "1px solid #ddd", paddingBottom: "8px", marginBottom: "8px" }}>
              <p style={{ fontWeight: "bold", fontSize: "12px", marginBottom: "3px" }}>Q{a.questionNumber} (Part A) — {sectionAMarks} Marks</p>
              {String(a.answer).split("\n").filter((l: string) => l.trim()).map((line: string, j: number) => (
                <p key={j} style={{ fontSize: "11.5px", margin: "2px 0", paddingLeft: "18px", lineHeight: 1.6 }}>
                  {line.trim().startsWith("•") ? line.trim() : `• ${line.trim().replace(/^[•\-\*]\s*/, "").replace(/\*\*(.+?)\*\*/g, "$1")}`}
                </p>
              ))}
            </div>
          ))}

          {/* Part B */}
          {answerKey.answers?.filter((a: any) => a.questionNumber > paperData.sectionA.length).map((a: any, i: number) => (
            <div key={i} data-aq style={{ borderBottom: "1px solid #ddd", paddingBottom: "10px", marginBottom: "10px" }}>
              <p style={{ fontWeight: "bold", fontSize: "12px", marginBottom: "3px" }}>Q{a.questionNumber} (Part B) — {sectionBMarks} Marks</p>
              {String(a.answer).split("\n").filter((l: string) => l.trim()).map((line: string, j: number) => (
                <p key={j} style={{ fontSize: "11.5px", margin: "2px 0", paddingLeft: "18px", lineHeight: 1.6 }}>
                  {line.trim().startsWith("•") ? line.trim() : `• ${line.trim().replace(/^[•\-\*]\s*/, "").replace(/\*\*(.+?)\*\*/g, "$1")}`}
                </p>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
