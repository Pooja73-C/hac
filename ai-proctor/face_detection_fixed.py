import cv2
import mediapipe as mp
import socketio
import time
import sys
import numpy as np

sio = socketio.Client()

BACKEND_URL = "http://localhost:5000"
STUDENT_ID = None

mp_face_detection = mp.solutions.face_detection
mp_face_mesh = mp.solutions.face_mesh

face_detection = mp_face_detection.FaceDetection(
    model_selection=0,
    min_detection_confidence=0.5
)

face_mesh = mp_face_mesh.FaceMesh(
    max_num_faces=3,
    refine_landmarks=True,
    min_detection_confidence=0.5,
    min_tracking_confidence=0.5
)

last_violation_time = {}
VIOLATION_COOLDOWN = 10
LOOKING_AWAY_THRESHOLD = 3
FRAME_SKIP = 15

# Local state for gaze tracking (not global mutable)
looking_away_start = None


def connect_socket():
    try:
        sio.connect(BACKEND_URL)
        print(f"✅ Connected to backend: {BACKEND_URL}")
    except Exception as e:
        print(f"❌ Socket connection failed: {e}")


def send_violation(violation_type, metadata=None):
    current_time = time.time()
    if violation_type in last_violation_time:
        if current_time - last_violation_time[violation_type] < VIOLATION_COOLDOWN:
            return
    last_violation_time[violation_type] = current_time
    sio.emit("webcam_violation", {
        "student_id": STUDENT_ID,
        "type": violation_type,
        "metadata": metadata or {}
    })
    print(f"🚨 Violation: {violation_type}")


def detect_faces(frame):
    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    results = face_detection.process(rgb)
    face_count = 0

    if results.detections:
        face_count = len(results.detections)
        for i, detection in enumerate(results.detections):
            bbox = detection.location_data.relative_bounding_box
            h, w, _ = frame.shape
            x = int(bbox.xmin * w)
            y = int(bbox.ymin * h)
            width = int(bbox.width * w)
            height = int(bbox.height * h)

            # Green for single face, red for multiple
            color = (0, 255, 0) if face_count == 1 else (0, 0, 255)
            cv2.rectangle(frame, (x, y), (x + width, y + height), color, 2)
            # Fixed: use per-face index instead of total count
            cv2.putText(frame, f"Face {i + 1}", (x, y - 10),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)

    if face_count == 0:
        send_violation("face_not_detected")
        cv2.putText(frame, "NO FACE DETECTED!", (50, 50),
                    cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 2)
    elif face_count > 1:
        send_violation("multiple_faces", {"faces": face_count})
        cv2.putText(frame, f"MULTIPLE FACES: {face_count}", (50, 50),
                    cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 2)

    return face_count, frame


def detect_gaze(frame):
    global looking_away_start

    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    results = face_mesh.process(rgb)

    if not results.multi_face_landmarks:
        return frame

    # Only process the first face (gaze is only called when face_count == 1)
    landmarks = results.multi_face_landmarks[0]
    h, w, _ = frame.shape

    left_eye = landmarks.landmark[33]
    right_eye = landmarks.landmark[263]
    nose_tip = landmarks.landmark[1]
    left_iris = landmarks.landmark[468]
    right_iris = landmarks.landmark[473]

    eye_center_x = (left_eye.x + right_eye.x) / 2
    eye_center_y = (left_eye.y + right_eye.y) / 2
    iris_center_x = (left_iris.x + right_iris.x) / 2
    iris_center_y = (left_iris.y + right_iris.y) / 2

    horizontal_deviation = abs(iris_center_x - eye_center_x)
    vertical_deviation = abs(iris_center_y - eye_center_y)
    nose_eye_deviation = abs(nose_tip.x - eye_center_x)

    is_looking_away = (
        horizontal_deviation > 0.04 or
        vertical_deviation > 0.03 or
        nose_eye_deviation > 0.08
    )

    iris_x = int(iris_center_x * w)
    iris_y = int(iris_center_y * h)
    cv2.circle(frame, (iris_x, iris_y), 5, (255, 0, 0), -1)

    if is_looking_away:
        if looking_away_start is None:
            looking_away_start = time.time()
        else:
            duration = time.time() - looking_away_start
            if duration >= LOOKING_AWAY_THRESHOLD:
                send_violation("looking_away", {
                    "deviation": float(horizontal_deviation),
                    "duration": duration
                })
                looking_away_start = None
        cv2.putText(frame, "LOOKING AWAY!", (50, 100),
                    cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 165, 255), 2)
    else:
        looking_away_start = None
        cv2.putText(frame, "Looking at screen", (50, 100),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)

    return frame


def main(student_id):
    global STUDENT_ID
    STUDENT_ID = student_id

    print("🎥 AI Proctor Started")
    print(f"👤 Student: {STUDENT_ID}")
    print("Press 'q' to quit")

    connect_socket()

    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print("❌ Cannot access webcam")
        return

    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
    cap.set(cv2.CAP_PROP_FPS, 30)

    frame_count = 0

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        frame_count += 1

        if frame_count % FRAME_SKIP == 0:
            face_count, frame = detect_faces(frame)
            if face_count == 1:
                frame = detect_gaze(frame)
        else:
            cv2.putText(frame, "Monitoring...", (50, 50),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)

        cv2.putText(frame, f"Frame: {frame_count}", (10, frame.shape[0] - 10),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)

        cv2.imshow("AI Proctor - Face Detection", frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    cap.release()
    cv2.destroyAllWindows()
    sio.disconnect()
    print("👋 AI Proctor Stopped")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python face_detection_fixed.py <student_id>")
        sys.exit(1)
    main(sys.argv[1])
