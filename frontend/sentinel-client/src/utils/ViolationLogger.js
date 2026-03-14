import io from 'socket.io-client';

class ViolationLogger {
  constructor(studentId, serverUrl) {
    this.studentId = studentId;
    this.violations = [];
    this.queue = []; // holds violations emitted before socket connects
    this.connected = false;

    this.socket = io(serverUrl, { reconnection: true, reconnectionAttempts: 5 });

    this.socket.on('connect', () => {
      this.connected = true;
      this.socket.emit('join_exam', { student_id: this.studentId });
      // Flush any queued violations
      this.queue.forEach(v => this.socket.emit('violation', v));
      this.queue = [];
    });

    this.socket.on('disconnect', () => {
      this.connected = false;
    });

    this.socket.on('violation_logged', (data) => {
      console.log('Violation logged:', data);
    });

    this.socket.on('error', (error) => {
      console.error('Socket error:', error);
    });
  }

  log(type, duration = 0, metadata = {}) {
    const violation = {
      student_id: this.studentId,
      type,
      duration,
      metadata,
      timestamp: new Date()
    };

    this.violations.push(violation);

    if (this.connected) {
      this.socket.emit('violation', violation);
    } else {
      // Queue it until connected
      this.queue.push(violation);
    }

    console.log(`🚨 Violation: ${type}`, duration ? `(${duration}s)` : '');
  }

  getViolations() {
    return this.violations;
  }

  disconnect() {
    this.socket.disconnect();
  }
}

export default ViolationLogger;
