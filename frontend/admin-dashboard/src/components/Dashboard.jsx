import React, { useEffect, useState } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import ViolationTimeline from './ViolationTimeline';
import TrustScoreChart from './TrustScoreChart';
import StudentList from './StudentList';

const Dashboard = () => {
  const [students, setStudents] = useState([]);
  const [violations, setViolations] = useState([]);

  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

  useEffect(() => {
    // Initialize socket connection
    const newSocket = io(BACKEND_URL);

    newSocket.on('connect', () => {
      console.log('Connected to server');
      newSocket.emit('join_exam', { student_id: 'admin' });
    });

    newSocket.on('new_violation', (data) => {
      // data.violation contains the actual violation object
      const v = data.violation || data;
      const enriched = {
        ...v,
        student_id: data.student || v.student_id
      };
      setViolations(prev => [enriched, ...prev].slice(0, 50));
      fetchStudents();
    });

    // Initial data fetch
    fetchStudents();
    fetchViolations();

    // Refresh data every 10 seconds
    const interval = setInterval(() => {
      fetchStudents();
    }, 10000);

    return () => {
      newSocket.disconnect();
      clearInterval(interval);
    };
  }, []);

  const fetchStudents = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/students`);
      if (response.data.success) {
        setStudents(response.data.students);
      }
    } catch (error) {
      console.error('Error fetching students:', error);
    }
  };

  const fetchViolations = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/violations`);
      if (response.data.success) {
        setViolations(response.data.violations);
      }
    } catch (error) {
      console.error('Error fetching violations:', error);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return 'bg-red-900 text-red-300 border-red-500';
      case 'high': return 'bg-orange-900 text-orange-300 border-orange-500';
      case 'medium': return 'bg-yellow-900 text-yellow-300 border-yellow-500';
      case 'low': return 'bg-blue-900 text-blue-300 border-blue-500';
      default: return 'bg-gray-900 text-gray-300 border-gray-500';
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 p-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-2">Auditor Dashboard</h1>
          <p className="text-gray-400">Real-time Exam Monitoring & Integrity Analysis</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-4 gap-6 mb-6">
          <div className="bg-gray-800 rounded-lg p-6">
            <div className="text-gray-400 text-sm mb-2">Total Students</div>
            <div className="text-3xl font-bold">{students.length}</div>
          </div>
          <div className="bg-gray-800 rounded-lg p-6">
            <div className="text-gray-400 text-sm mb-2">Active Exams</div>
            <div className="text-3xl font-bold">
              {students.filter(s => s.status === 'active').length}
            </div>
          </div>
          <div className="bg-gray-800 rounded-lg p-6">
            <div className="text-gray-400 text-sm mb-2">Total Violations</div>
            <div className="text-3xl font-bold text-red-400">{violations.length}</div>
          </div>
          <div className="bg-gray-800 rounded-lg p-6">
            <div className="text-gray-400 text-sm mb-2">High Risk Students</div>
            <div className="text-3xl font-bold text-red-400">
              {students.filter(s => s.trust_level === 'High Risk').length}
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-3 gap-6">
          {/* Student List */}
          <div className="col-span-2">
            <StudentList students={students} />
          </div>

          {/* Live Violations Feed */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <span className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
              Live Violations
            </h2>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {violations.length === 0 ? (
                <p className="text-gray-400 text-sm">No violations detected</p>
              ) : (
                violations.slice(0, 20).map((v, i) => (
                  <div key={i} className={`border rounded-lg p-3 ${getSeverityColor(v.severity)}`}>
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-semibold text-sm">
                        {v.student_id?.name || 'Unknown'}
                      </span>
                      <span className="text-xs opacity-75">
                        {new Date(v.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="text-sm">
                      {v.type.replace(/_/g, ' ').toUpperCase()}
                    </div>
                    {v.duration > 0 && (
                      <div className="text-xs opacity-75 mt-1">
                        Duration: {v.duration}s
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-2 gap-6 mt-6">
          <TrustScoreChart students={students} />
          <ViolationTimeline violations={violations} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
