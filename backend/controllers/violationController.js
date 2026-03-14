const { ViolationDB, StudentDB } = require('../database/fileDB');

const SEVERITY_MAP = {
  tab_switch: 'medium',
  window_resize: 'low',
  copy_attempt: 'high',
  paste_attempt: 'high',
  cut_attempt: 'high',
  view_source_attempt: 'high',
  f12_attempt: 'high',
  devtools_shortcut: 'high',
  console_shortcut: 'high',
  inspect_shortcut: 'high',
  print_screen_attempt: 'medium',
  right_click_attempt: 'low',
  idle_detected: 'low',
  fullscreen_exit: 'high',
  devtools_opened: 'critical',
  multiple_faces: 'critical',
  face_not_detected: 'high',
  looking_away: 'medium',
  gaze_left: 'medium',
  gaze_right: 'medium',
  gaze_up: 'medium',
  gaze_down: 'medium',
  phone_detected: 'critical',
  external_audio_detected: 'high',
  location_changed: 'critical',
  network_changed: 'high'
};

exports.logViolation = (req, res) => {
  try {
    const { student_id, type, duration, metadata } = req.body;

    const student = StudentDB.findById(student_id);
    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }

    const violation = ViolationDB.create({
      student_id,
      type,
      duration: duration || 0,
      severity: SEVERITY_MAP[type] || 'medium',
      metadata: metadata || {}
    });

    res.json({ success: true, violation });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getViolations = (req, res) => {
  try {
    const { student_id } = req.params;
    const violations = ViolationDB.findByStudentId(student_id);
    res.json({ success: true, violations });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getAllViolations = (req, res) => {
  try {
    const violations = ViolationDB.getAll();
    const violationsWithStudents = violations.slice(0, 100).map(v => {
      const student = StudentDB.findById(v.student_id);
      return {
        ...v,
        student_id: student ? {
          _id: student._id,
          name: student.name,
          email: student.email
        } : null
      };
    });
    res.json({ success: true, violations: violationsWithStudents });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getViolationStats = (req, res) => {
  try {
    const stats = ViolationDB.getStats();
    res.json({ success: true, stats });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
