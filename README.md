# 🛡️ Exam Guardrail System

**Integrity-First Middleware for Online Exams**

A complete hackathon-ready project that monitors browser behavior and generates credibility reports with trust scores for online exam integrity.

---

## 🎯 Project Overview

The Exam Guardrail System is a lightweight proctoring solution that detects suspicious digital behavior during online exams without requiring heavy infrastructure. It consists of:

1. **Sentinel Client** - Student exam interface with real-time monitoring
2. **Auditor Dashboard** - Admin panel for live monitoring and analytics
3. **AI Proctor** - Optional AI-powered webcam monitoring
4. **Backend API** - Node.js server with WebSocket support

---

## 🏗️ System Architecture

```
Student Browser
    ↓
Sentinel Client (React)
    ↓
WebSocket (Socket.IO)
    ↓
Node.js Backend + Express
    ↓
MongoDB Database
    ↓
Auditor Dashboard (React Admin Panel)
```

---

## ✨ Features

### 🔍 Browser Monitoring
- ✅ Tab switch detection with duration tracking
- ✅ Window resize detection
- ✅ Keyboard hijacking prevention (Ctrl+C, Ctrl+V, F12, etc.)
- ✅ Idle detection (60+ seconds)
- ✅ Fullscreen enforcement
- ✅ Developer tools detection
- ✅ Right-click blocking

### 📹 AI Proctoring (Optional)
- ✅ Multiple face detection
- ✅ Face absence detection
- ✅ Gaze direction tracking
- ✅ Phone detection using YOLOv8
- ✅ Screen recording

### 📊 Analytics & Reporting
- ✅ Real-time violation logging
- ✅ Trust score calculation (0-100)
- ✅ Risk classification (Safe/Suspicious/High Risk)
- ✅ Credibility report generation
- ✅ Violation statistics and charts
- ✅ Location verification
- ✅ Network change detection

---

## 🛠️ Tech Stack

### Frontend
- React.js 18
- Tailwind CSS
- Socket.IO Client
- Axios
- Browser APIs (Visibility, Fullscreen, Geolocation, MediaRecorder)

### Backend
- Node.js
- Express.js
- Socket.IO
- MongoDB + Mongoose
- JWT Authentication

### AI Monitoring
- Python 3.9+
- OpenCV
- MediaPipe
- YOLOv8 (Ultralytics)

### DevOps
- Docker & Docker Compose
- Environment Variables

---

## 📦 Installation

### Prerequisites
- Node.js 18+ and npm
- MongoDB 7.0+
- Python 3.9+ (for AI proctor)
- Git

### Option 1: Docker (Recommended)

```bash
# Clone the repository
git clone <repository-url>
cd exam_guard

# Start all services
docker-compose up -d

# Services will be available at:
# - Backend: http://localhost:5000
# - Sentinel Client: http://localhost:3000
# - Admin Dashboard: http://localhost:3001
# - MongoDB: mongodb://localhost:27017
```

### Option 2: Manual Setup

#### 1. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env with your configuration
# MONGODB_URI=mongodb://localhost:27017/exam_guardrail
# PORT=5000
# FRONTEND_URL=http://localhost:3000

# Start MongoDB (if not using Docker)
# mongod --dbpath /path/to/data

# Start backend server
npm start
# or for development with auto-reload:
npm run dev
```

#### 2. Sentinel Client Setup

```bash
cd frontend/sentinel-client

# Install dependencies
npm install

# Create .env file
echo "REACT_APP_BACKEND_URL=http://localhost:5000" > .env

# Start development server
npm start

# Access at http://localhost:3000
```

#### 3. Admin Dashboard Setup

```bash
cd frontend/admin-dashboard

# Install dependencies
npm install

# Create .env file
echo "REACT_APP_BACKEND_URL=http://localhost:5000" > .env
echo "PORT=3001" >> .env

# Start development server
npm start

# Access at http://localhost:3001
```

#### 4. AI Proctor Setup (Optional)

```bash
cd ai-proctor

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run face detection
python face_detection.py <student_id>

# Run phone detection (in separate terminal)
python phone_detection.py <student_id>
```

---

## 🚀 Usage

### For Students

1. Navigate to `http://localhost:3000`
2. Enter your name, email, and exam ID
3. Click "Start Exam"
4. Grant webcam permissions when prompted
5. The exam will enter fullscreen mode
6. Complete your exam - all violations are logged automatically
7. Click "End Exam" when finished
8. View your credibility report

### For Administrators

1. Navigate to `http://localhost:3001`
2. View live student list with trust scores
3. Monitor real-time violation feed
4. Click "View Report" on any student for detailed analysis
5. Download credibility reports as JSON

### For AI Monitoring

```bash
# Start face detection for a student
python ai-proctor/face_detection.py 507f1f77bcf86cd799439011

# Start phone detection for a student
python ai-proctor/phone_detection.py 507f1f77bcf86cd799439011

# Press 'q' to quit
```

---

## 📊 Trust Score Algorithm

Each student starts with a trust score of **100**.

### Penalty Rules

| Violation Type | Penalty | Severity |
|---------------|---------|----------|
| Tab Switch (>5s) | -10 | Medium |
| Window Resize | -5 | Low |
| Copy/Paste/Cut Attempt | -15 | High |
| View Source (Ctrl+U) | -20 | High |
| F12 / DevTools | -20 | Critical |
| Print Screen | -10 | Medium |
| Right Click | -5 | Low |
| Idle (>60s) | -5 | Low |
| Fullscreen Exit | -15 | High |
| Multiple Faces | -25 | Critical |
| Face Not Detected | -20 | High |
| Looking Away | -10 | Medium |
| Phone Detected | -30 | Critical |
| Location Changed | -25 | Critical |
| Network Changed | -20 | High |

### Trust Levels

- **90-100**: Safe ✅
- **70-89**: Suspicious ⚠️
- **<70**: High Risk 🚨

---

## 🗂️ Project Structure

```
exam_guard/
├── backend/
│   ├── models/
│   │   ├── Student.js
│   │   ├── Violation.js
│   │   └── Exam.js
│   ├── controllers/
│   │   ├── studentController.js
│   │   └── violationController.js
│   ├── routes/
│   │   ├── students.js
│   │   └── violations.js
│   ├── websocket/
│   │   └── socketHandler.js
│   ├── server.js
│   ├── package.json
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/
│   ├── sentinel-client/
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── ExamPage.jsx
│   │   │   │   └── Login.jsx
│   │   │   ├── utils/
│   │   │   │   ├── ViolationLogger.js
│   │   │   │   └── FullscreenManager.js
│   │   │   ├── App.js
│   │   │   └── index.js
│   │   ├── public/
│   │   ├── package.json
│   │   └── Dockerfile
│   │
│   └── admin-dashboard/
│       ├── src/
│       │   ├── components/
│       │   │   ├── Dashboard.jsx
│       │   │   ├── StudentList.jsx
│       │   │   ├── TrustScoreChart.jsx
│       │   │   └── ViolationTimeline.jsx
│       │   ├── App.js
│       │   └── index.js
│       ├── public/
│       ├── package.json
│       └── Dockerfile
│
├── ai-proctor/
│   ├── face_detection.py
│   ├── phone_detection.py
│   └── requirements.txt
│
├── docker-compose.yml
└── README.md
```

---

## 🔌 API Endpoints

### Students

- `POST /api/students/register` - Register student for exam
- `GET /api/students` - Get all students
- `GET /api/students/:id` - Get student by ID
- `POST /api/students/:id/end` - End exam for student
- `GET /api/students/:id/report` - Get credibility report

### Violations

- `POST /api/violations` - Log a violation
- `GET /api/violations` - Get all violations
- `GET /api/violations/student/:student_id` - Get violations for student
- `GET /api/violations/stats/all` - Get violation statistics

### WebSocket Events

**Client → Server:**
- `join_exam` - Join exam room
- `violation` - Log violation in real-time
- `webcam_violation` - Log AI-detected violation
- `location_update` - Update student location

**Server → Client:**
- `new_violation` - Broadcast new violation to admins
- `violation_logged` - Confirm violation logged
- `error` - Error message

---

## 🧪 Testing

### Test Student Registration

```bash
curl -X POST http://localhost:5000/api/students/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "exam_id": "EXAM-2024-001"
  }'
```

### Test Violation Logging

```bash
curl -X POST http://localhost:5000/api/violations \
  -H "Content-Type: application/json" \
  -d '{
    "student_id": "507f1f77bcf86cd799439011",
    "type": "tab_switch",
    "duration": 8
  }'
```

---

## 🎨 Screenshots

### Sentinel Client (Student View)
- Login screen with exam ID entry
- Fullscreen exam interface
- Live webcam feed
- Violation log sidebar

### Auditor Dashboard (Admin View)
- Real-time student monitoring
- Trust score distribution charts
- Live violation feed
- Detailed credibility reports

---

## 🔒 Security Considerations

- All violations are logged with timestamps
- WebSocket connections are authenticated
- Student locations are tracked and verified
- Screen recordings are stored securely
- Trust scores are calculated server-side
- No client-side score manipulation possible

---

## 🚧 Future Enhancements

- [ ] PDF report generation
- [ ] Email notifications for high-risk students
- [ ] Machine learning for anomaly detection
- [ ] Multi-language support
- [ ] Mobile app for proctors
- [ ] Integration with LMS platforms
- [ ] Advanced analytics dashboard
- [ ] Blockchain-based audit trail

---

## 📝 License

MIT License - Feel free to use this project for hackathons, education, or commercial purposes.

---

## 👥 Contributors

Built for hackathons and educational purposes.

---

## 🆘 Troubleshooting

### MongoDB Connection Error
```bash
# Make sure MongoDB is running
mongod --dbpath /path/to/data

# Or use Docker
docker run -d -p 27017:27017 mongo:7.0
```

### WebSocket Connection Failed
- Check if backend is running on port 5000
- Verify CORS settings in backend
- Check firewall settings

### Webcam Not Working
- Grant browser permissions for camera access
- Check if camera is being used by another application
- Try different browser (Chrome recommended)

### AI Proctor Errors
```bash
# Reinstall dependencies
pip install --upgrade -r requirements.txt

# Download YOLOv8 model manually
python -c "from ultralytics import YOLO; YOLO('yolov8n.pt')"
```

---

## 📞 Support

For issues, questions, or contributions, please open an issue on GitHub.

---

**Built with ❤️ for exam integrity and academic honesty**
