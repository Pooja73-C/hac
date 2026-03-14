import React, { useState } from 'react';
import axios from 'axios';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const StudentList = ({ students }) => {
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [report, setReport] = useState(null);

  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

  const getTrustLevelColor = (level) => {
    switch (level) {
      case 'Safe': return 'bg-green-900 text-green-300 border-green-500';
      case 'Suspicious': return 'bg-yellow-900 text-yellow-300 border-yellow-500';
      case 'High Risk': return 'bg-red-900 text-red-300 border-red-500';
      default: return 'bg-gray-900 text-gray-300 border-gray-500';
    }
  };

  const getScoreColor = (score) => {
    if (score >= 90) return 'text-green-400';
    if (score >= 70) return 'text-yellow-400';
    return 'text-red-400';
  };

  const viewReport = async (studentId) => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/students/${studentId}/report`);
      if (response.data.success) {
        setReport(response.data.report);
        setSelectedStudent(studentId);
      }
    } catch (error) {
      console.error('Error fetching report:', error);
    }
  };

  const downloadPDFReport = (studentReport) => {
    const doc = new jsPDF();
    
    // Title
    doc.setFontSize(20);
    doc.setTextColor(40);
    doc.text('EXAM CREDIBILITY REPORT', 105, 20, { align: 'center' });
    
    // Student Info
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text(`Student Name: ${studentReport.student_name}`, 20, 40);
    doc.text(`Email: ${studentReport.student_email}`, 20, 48);
    doc.text(`Exam ID: ${studentReport.exam_id}`, 20, 56);
    
    // Trust Score
    doc.setFontSize(16);
    const scoreColor = studentReport.final_trust_score >= 90 ? [34, 197, 94] : 
                       studentReport.final_trust_score >= 70 ? [234, 179, 8] : [239, 68, 68];
    doc.setTextColor(...scoreColor);
    doc.text(`Trust Score: ${studentReport.final_trust_score}/100`, 20, 70);
    doc.setTextColor(0);
    doc.setFontSize(12);
    doc.text(`Risk Classification: ${studentReport.risk_classification}`, 20, 78);
    
    // Violation Summary
    doc.text('Violation Summary:', 20, 92);
    doc.text(`Total Violations: ${studentReport.total_violations}`, 30, 100);
    doc.text(`Tab Switches: ${studentReport.total_tab_switches}`, 30, 108);
    doc.text(`Idle Events: ${studentReport.idle_events}`, 30, 116);
    
    // Violation Types Table
    const violationData = Object.entries(studentReport.violation_types).map(([type, count]) => [
      type.replace(/_/g, ' ').toUpperCase(),
      count
    ]);
    
    doc.autoTable({
      startY: 125,
      head: [['Violation Type', 'Count']],
      body: violationData,
      theme: 'grid',
      headStyles: { fillColor: [55, 65, 81] }
    });
    
    // Timeline
    const timelineData = studentReport.violations_timeline.slice(0, 15).map(v => [
      new Date(v.timestamp).toLocaleString(),
      v.type.replace(/_/g, ' '),
      v.duration > 0 ? `${v.duration}s` : '-',
      v.severity
    ]);
    
    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 10,
      head: [['Timestamp', 'Violation', 'Duration', 'Severity']],
      body: timelineData,
      theme: 'striped',
      headStyles: { fillColor: [55, 65, 81] }
    });
    
    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(10);
      doc.setTextColor(128);
      doc.text(
        `Generated: ${new Date().toLocaleString()} | Page ${i} of ${pageCount}`,
        105,
        doc.internal.pageSize.height - 10,
        { align: 'center' }
      );
    }
    
    doc.save(`Credibility_Report_${studentReport.student_name.replace(/\s+/g, '_')}.pdf`);
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6">
      <h2 className="text-xl font-bold mb-4">Students</h2>
      <div className="space-y-3">
        {students.map((student) => (
          <div key={student._id} className="bg-gray-700 rounded-lg p-4">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-bold text-lg">{student.name}</h3>
                <p className="text-gray-400 text-sm">{student.email}</p>
                <p className="text-gray-500 text-xs">Exam: {student.exam_id}</p>
              </div>
              <div className="text-right">
                <div className={`text-3xl font-bold ${getScoreColor(student.trust_score)}`}>
                  {student.trust_score}
                </div>
                <div className={`text-xs px-2 py-1 rounded border inline-block mt-1 ${getTrustLevelColor(student.trust_level)}`}>
                  {student.trust_level}
                </div>
              </div>
            </div>
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => viewReport(student._id)}
                className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded text-sm"
              >
                View Report
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Report Modal */}
      {report && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-2xl font-bold">Credibility Report</h2>
              <button
                onClick={() => { setSelectedStudent(null); setReport(null); }}
                className="text-gray-400 hover:text-white text-2xl"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-gray-700 rounded p-4">
                <h3 className="font-bold mb-2">Student Information</h3>
                <p><span className="text-gray-400">Name:</span> {report.student_name}</p>
                <p><span className="text-gray-400">Email:</span> {report.student_email}</p>
                <p><span className="text-gray-400">Exam ID:</span> {report.exam_id}</p>
              </div>

              <div className="bg-gray-700 rounded p-4">
                <h3 className="font-bold mb-2">Trust Score</h3>
                <div className={`text-4xl font-bold ${getScoreColor(report.final_trust_score)}`}>
                  {report.final_trust_score} / 100
                </div>
                <div className={`inline-block px-3 py-1 rounded border mt-2 ${getTrustLevelColor(report.risk_classification)}`}>
                  {report.risk_classification}
                </div>
              </div>

              <div className="bg-gray-700 rounded p-4">
                <h3 className="font-bold mb-2">Violation Summary</h3>
                <p><span className="text-gray-400">Total Violations:</span> {report.total_violations}</p>
                <p><span className="text-gray-400">Tab Switches:</span> {report.total_tab_switches}</p>
                <p><span className="text-gray-400">Idle Events:</span> {report.idle_events}</p>
              </div>

              <div className="bg-gray-700 rounded p-4">
                <h3 className="font-bold mb-2">Violation Types</h3>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(report.violation_types).map(([type, count]) => (
                    <div key={type} className="bg-gray-600 rounded p-2">
                      <span className="text-sm">{type.replace(/_/g, ' ')}</span>
                      <span className="float-right font-bold">{count}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-gray-700 rounded p-4">
                <h3 className="font-bold mb-2">Timeline</h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {report.violations_timeline.map((v, i) => (
                    <div key={i} className="bg-gray-600 rounded p-2 text-sm">
                      <div className="flex justify-between">
                        <span>{v.type.replace(/_/g, ' ')}</span>
                        <span className="text-gray-400">
                          {new Date(v.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      {v.duration > 0 && (
                        <div className="text-xs text-gray-400">Duration: {v.duration}s</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => downloadPDFReport(report)}
                className="w-full bg-red-600 hover:bg-red-700 py-3 rounded font-bold"
              >
                📄 Download Report (PDF)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentList;
