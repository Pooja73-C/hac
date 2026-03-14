const { StudentDB, ViolationDB } = require('../database/fileDB');

// Trust score penalty rules
const PENALTIES = {
  tab_switch: 10,
  window_resize: 5,
  copy_attempt: 15,
  paste_attempt: 15,
  cut_attempt: 15,
  view_source_attempt: 20,
  f12_attempt: 20,
  devtools_shortcut: 20,
  console_shortcut: 20,
  inspect_shortcut: 20,
  print_screen_attempt: 10,
  right_click_attempt: 5,
  idle_detected: 5,
  fullscreen_exit: 15,
  devtools_opened: 20,
  multiple_faces: 25,
  face_not_detected: 20,
  looking_away: 10,
  phone_detected: 30,
  external_audio_detected: 15,
  location_changed: 25,
  network_changed: 20
};

const calculateTrustScore = (studentId) => {
  const violations = ViolationDB.findByStudentId(studentId);
  let score = 100;

  violations.forEach(violation => {
    const penalty = PENALTIES[violation.type] || 5;
    if (violation.duration > 5) {
      score -= penalty * 1.5;
    } else {
      score -= penalty;
    }
  });

  return Math.max(0, Math.round(score));
};

const getTrustLevel = (score) => {
  if (score >= 90) return 'Safe';
  if (score >= 70) return 'Suspicious';
  return 'High Risk';
};

exports.registerStudent = (req, res) => {
  try {
    const { name, email, exam_id } = req.body;

    if (!name || !email || !exam_id) {
      return res.status(400).json({ success: false, error: 'name, email and exam_id are required' });
    }

    let student = StudentDB.findOne({ email, exam_id });
    if (student) {
      return res.json({ success: true, student });
    }

    student = StudentDB.create({
      name,
      email,
      exam_id,
      exam_started_at: new Date().toISOString(),
      ip_address: req.ip
    });

    res.json({ success: true, student });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getStudent = (req, res) => {
  try {
    const student = StudentDB.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }

    const trustScore = calculateTrustScore(student._id);
    StudentDB.update(student._id, { trust_score: trustScore });

    res.json({ 
      success: true, 
      student: { ...student, trust_score: trustScore },
      trust_level: getTrustLevel(trustScore)
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getAllStudents = (req, res) => {
  try {
    const students = StudentDB.getAll();
    
    const studentsWithScores = students.map((student) => {
      const trustScore = calculateTrustScore(student._id);
      return {
        ...student,
        trust_score: trustScore,
        trust_level: getTrustLevel(trustScore)
      };
    });

    res.json({ success: true, students: studentsWithScores });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.endExam = (req, res) => {
  try {
    const student = StudentDB.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }

    const trustScore = calculateTrustScore(student._id);
    const updatedStudent = StudentDB.update(student._id, {
      exam_ended_at: new Date().toISOString(),
      status: 'completed',
      trust_score: trustScore
    });

    res.json({ success: true, student: updatedStudent });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getCredibilityReport = (req, res) => {
  try {
    const student = StudentDB.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }

    const violations = ViolationDB.findByStudentId(student._id);
    const trustScore = calculateTrustScore(student._id);

    const violationStats = violations.reduce((acc, v) => {
      acc[v.type] = (acc[v.type] || 0) + 1;
      return acc;
    }, {});

    const tabSwitches = violations.filter(v => v.type === 'tab_switch').length;
    const idleEvents = violations.filter(v => v.type === 'idle_detected').length;

    const report = {
      student_name: student.name,
      student_email: student.email,
      exam_id: student.exam_id,
      exam_started_at: student.exam_started_at,
      exam_ended_at: student.exam_ended_at,
      total_violations: violations.length,
      violation_types: violationStats,
      total_tab_switches: tabSwitches,
      idle_events: idleEvents,
      final_trust_score: trustScore,
      risk_classification: getTrustLevel(trustScore),
      violations_timeline: violations.map(v => ({
        type: v.type,
        timestamp: v.timestamp,
        duration: v.duration,
        severity: v.severity
      }))
    };

    res.json({ success: true, report });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
