import React, { useState } from 'react';
import Login from './components/Login';
import ExamPage from './components/ExamPage';
import './index.css';

function App() {
  const [student, setStudent] = useState(null);
  const [examEnded, setExamEnded] = useState(false);

  const handleLogin = (studentData) => {
    setStudent(studentData);
  };

  const handleExamEnd = async () => {
    if (student) {
      try {
        await fetch(`${process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000'}/api/students/${student._id}/end`, {
          method: 'POST'
        });
        setExamEnded(true);
      } catch (error) {
        console.error('Error ending exam:', error);
      }
    }
  };

  if (examEnded) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-4">Exam Submitted</h1>
          <p className="text-gray-400">Your exam has been successfully submitted.</p>
        </div>
      </div>
    );
  }

  if (!student) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <ExamPage
      studentId={student._id}
      examId={student.exam_id}
      onExamEnd={handleExamEnd}
    />
  );
}

export default App;
