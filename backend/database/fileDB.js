const fs = require('fs');
const path = require('path');

const DB_DIR = path.join(__dirname, '../database/data');

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const STUDENTS_FILE = path.join(DB_DIR, 'students.json');
const VIOLATIONS_FILE = path.join(DB_DIR, 'violations.json');

if (!fs.existsSync(STUDENTS_FILE)) {
  fs.writeFileSync(STUDENTS_FILE, JSON.stringify([], null, 2));
}
if (!fs.existsSync(VIOLATIONS_FILE)) {
  fs.writeFileSync(VIOLATIONS_FILE, JSON.stringify([], null, 2));
}

const readJSON = (file) => {
  try {
    const data = fs.readFileSync(file, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
};

const writeJSON = (file, data) => {
  try {
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, file);
  } catch (error) {
    console.error('Failed to write database file:', error);
    throw error;
  }
};

const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

class StudentDB {
  static getAll() {
    return readJSON(STUDENTS_FILE);
  }

  static findById(id) {
    const students = this.getAll();
    return students.find(s => s._id === id);
  }

  static findOne(query) {
    const students = this.getAll();
    return students.find(s => {
      return Object.keys(query).every(key => s[key] === query[key]);
    });
  }

  static create(data) {
    const students = this.getAll();
    const newStudent = {
      _id: generateId(),
      ...data,
      trust_score: 100,
      created_at: new Date().toISOString(),
      status: 'active'
    };
    students.push(newStudent);
    writeJSON(STUDENTS_FILE, students);
    return newStudent;
  }

  static update(id, data) {
    const students = this.getAll();
    const index = students.findIndex(s => s._id === id);
    if (index !== -1) {
      students[index] = { ...students[index], ...data };
      writeJSON(STUDENTS_FILE, students);
      return students[index];
    }
    return null;
  }
}

class ViolationDB {
  static getAll() {
    return readJSON(VIOLATIONS_FILE);
  }

  static findByStudentId(studentId) {
    const violations = this.getAll();
    return violations.filter(v => v.student_id === studentId);
  }

  static create(data) {
    const violations = this.getAll();
    const newViolation = {
      _id: generateId(),
      ...data,
      timestamp: new Date().toISOString()
    };
    violations.push(newViolation);
    writeJSON(VIOLATIONS_FILE, violations);
    return newViolation;
  }

  static getStats() {
    const violations = this.getAll();
    const stats = {};
    
    violations.forEach(v => {
      if (!stats[v.type]) {
        stats[v.type] = { count: 0, totalDuration: 0 };
      }
      stats[v.type].count++;
      stats[v.type].totalDuration += v.duration || 0;
    });

    return Object.keys(stats).map(type => ({
      _id: type,
      count: stats[type].count,
      avgDuration: stats[type].totalDuration / stats[type].count
    })).sort((a, b) => b.count - a.count);
  }
}

module.exports = { StudentDB, ViolationDB };
