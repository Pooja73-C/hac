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

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // Student joins their room
    socket.on('join_exam', (data) => {
      const { student_id } = data;
      socket.join(`student_${student_id}`);
      socket.join('admin_room');
      console.log(`Student ${student_id} joined exam`);
    });

    // Real-time violation logging
    socket.on('violation', (data) => {
      try {
        const { student_id, type, duration, metadata } = data;

        const student = StudentDB.findById(student_id);
        if (!student) {
          socket.emit('error', { message: 'Student not found' });
          return;
        }

        const violation = ViolationDB.create({
          student_id,
          type,
          duration: duration || 0,
          severity: SEVERITY_MAP[type] || 'medium',
          metadata: metadata || {}
        });

        // Emit to admin dashboard
        io.to('admin_room').emit('new_violation', {
          violation,
          student: {
            _id: student._id,
            name: student.name,
            email: student.email
          }
        });

        // Confirm to student
        socket.emit('violation_logged', { success: true, violation });

      } catch (error) {
        console.error('Violation logging error:', error);
        socket.emit('error', { message: error.message });
      }
    });

    // Webcam frame analysis (from AI proctor / browser FaceDetector)
    socket.on('webcam_violation', (data) => {
      try {
        const { student_id, type, metadata } = data;

        if (!student_id || !type) return;

        const student = StudentDB.findById(student_id);
        if (!student) {
          socket.emit('error', { message: 'Student not found' });
          return;
        }

        const violation = ViolationDB.create({
          student_id,
          type,
          duration: 0,
          severity: SEVERITY_MAP[type] || 'high',
          metadata: metadata || {}
        });

        io.to('admin_room').emit('new_violation', {
          violation,
          student: { _id: student._id, name: student.name, email: student.email }
        });

        socket.emit('violation_logged', { success: true, violation });

      } catch (error) {
        console.error('Webcam violation error:', error);
      }
    });

    // Student location update
    socket.on('location_update', (data) => {
      try {
        const { student_id, latitude, longitude } = data;
        
        const student = StudentDB.findById(student_id);
        if (student && student.location) {
          const distance = calculateDistance(
            student.location.latitude,
            student.location.longitude,
            latitude,
            longitude
          );

          if (distance > 0.1) {
            const violation = ViolationDB.create({
              student_id,
              type: 'location_changed',
              severity: 'critical',
              metadata: { old_location: student.location, new_location: { latitude, longitude } }
            });

            io.to('admin_room').emit('new_violation', { violation, student_id });
          }
        }

        StudentDB.update(student_id, {
          location: { latitude, longitude }
        });

      } catch (error) {
        console.error('Location update error:', error);
      }
    });

    // Network/IP change detection
    socket.on('network_update', (data) => {
      try {
        const { student_id, ip_address } = data;
        
        const student = StudentDB.findById(student_id);
        if (student && student.ip_address && student.ip_address !== ip_address) {
          const violation = ViolationDB.create({
            student_id,
            type: 'network_changed',
            severity: 'high',
            metadata: { 
              old_ip: student.ip_address, 
              new_ip: ip_address 
            }
          });

          io.to('admin_room').emit('new_violation', { violation, student_id });
        }

        // Update student's IP address
        StudentDB.update(student_id, {
          ip_address: ip_address
        });

      } catch (error) {
        console.error('Network update error:', error);
      }
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });
};

// Haversine formula for distance calculation
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}
