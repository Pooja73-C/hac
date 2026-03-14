import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-backend-webgl';
import * as faceDetection from '@tensorflow-models/face-detection';

class FaceDetector {
  constructor(videoEl, canvasEl, onViolation) {
    this.video = videoEl;
    this.canvas = canvasEl;
    this.onViolation = onViolation;
    this.detector = null;
    this.running = false;
    this.cooldowns = {};
    this.COOLDOWN_MS = 5000; // 5 seconds between same violation type
  }

  async load() {
    await tf.setBackend('webgl');
    await tf.ready();
    this.detector = await faceDetection.createDetector(
      faceDetection.SupportedModels.MediaPipeFaceDetector,
      { runtime: 'tfjs', maxFaces: 5 }
    );
  }

  canLog(type) {
    const now = Date.now();
    if (this.cooldowns[type] && now - this.cooldowns[type] < this.COOLDOWN_MS) return false;
    this.cooldowns[type] = now;
    return true;
  }

  getGazeDirection(face) {
    const kp = face.keypoints;
    if (!kp || kp.length < 6) return null;

    // Find keypoints by name instead of index (order varies by runtime)
    const get = (name) => kp.find(k => k.name === name);
    const rightEye = get('rightEye');
    const leftEye  = get('leftEye');
    const noseTip  = get('noseTip');
    const mouth    = get('mouthCenter');
    const rightEar = get('rightEarTragion');
    const leftEar  = get('leftEarTragion');

    // Fallback to index if names are missing
    const re = rightEye || kp[0];
    const le = leftEye  || kp[1];
    const nt = noseTip  || kp[2];
    const mo = mouth    || kp[3];
    const rr = rightEar || kp[4];
    const ll = leftEar  || kp[5];

    if (!re || !le || !nt || !mo || !rr || !ll) return null;

    // Face width from ear to ear for normalization
    const faceWidth = Math.abs(ll.x - rr.x);
    if (faceWidth < 10) return null;

    // Eye midpoint
    const eyeMidX = (re.x + le.x) / 2;
    const eyeMidY = (re.y + le.y) / 2;

    // Horizontal: how far nose deviates from eye center, normalized
    const hOffset = (nt.x - eyeMidX) / faceWidth;

    // Vertical: nose position relative to eye-to-mouth span
    const faceHeight = mo.y - eyeMidY;
    const vRatio = faceHeight > 0 ? (nt.y - eyeMidY) / faceHeight : 0.5;

    if (hOffset < -0.08) return 'gaze_right';
    if (hOffset >  0.08) return 'gaze_left';
    if (vRatio  <  0.25) return 'gaze_up';
    if (vRatio  >  0.85) return 'gaze_down';
    return null;
  }

  drawBoxes(faces) {
    const ctx = this.canvas.getContext('2d');
    this.canvas.width = this.video.videoWidth;
    this.canvas.height = this.video.videoHeight;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    faces.forEach((face, i) => {
      const { xMin, yMin, width, height } = face.box;
      const color = faces.length === 1 ? '#00ff00' : '#ff0000';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(xMin, yMin, width, height);
      ctx.fillStyle = color;
      ctx.font = '14px Arial';
      ctx.fillText(`Face ${i + 1}`, xMin, yMin > 14 ? yMin - 4 : yMin + 14);
    });

    // Show warning text on canvas when multiple faces
    if (faces.length > 1) {
      ctx.fillStyle = 'rgba(255,0,0,0.7)';
      ctx.fillRect(0, 0, this.canvas.width, 36);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px Arial';
      ctx.fillText(`⚠ MULTIPLE FACES DETECTED: ${faces.length}`, 8, 24);
    } else if (faces.length === 0) {
      ctx.fillStyle = 'rgba(255,0,0,0.7)';
      ctx.fillRect(0, 0, this.canvas.width, 36);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px Arial';
      ctx.fillText('⚠ NO FACE DETECTED', 8, 24);
    } else {
      const dir = this.getGazeDirection(faces[0]);
      if (dir) {
        const labels = { gaze_left: '← LOOKING LEFT', gaze_right: '→ LOOKING RIGHT', gaze_up: '↑ LOOKING UP', gaze_down: '↓ LOOKING DOWN' };
        ctx.fillStyle = 'rgba(255,140,0,0.8)';
        ctx.fillRect(0, 0, this.canvas.width, 36);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 15px Arial';
        ctx.fillText(`⚠ ${labels[dir]}`, 8, 24);
      }
    }
  }

  async detect() {
    if (!this.running || !this.detector) return;
    if (this.video.readyState < 2) {
      requestAnimationFrame(() => this.detect());
      return;
    }

    try {
      const faces = await this.detector.estimateFaces(this.video);
      this.drawBoxes(faces);

      if (faces.length === 0) {
        if (this.canLog('face_not_detected')) {
          this.onViolation('face_not_detected', 'No face detected');
        }
      } else if (faces.length > 1) {
        if (this.canLog('multiple_faces')) {
          this.onViolation('multiple_faces', `Multiple faces detected: ${faces.length}`, { faces: faces.length });
        }
      } else {
        const kp = faces[0].keypoints;
        console.log('[FaceDetector] keypoints:', kp ? kp.map(k => `${k.name}(${Math.round(k.x)},${Math.round(k.y)})`).join(' ') : 'none');
        const dir = this.getGazeDirection(faces[0]);
        console.log('[FaceDetector] gaze dir:', dir);
        if (dir) {
          const messages = {
            gaze_left:  '👀 Looking Left — not facing screen',
            gaze_right: '👀 Looking Right — not facing screen',
            gaze_up:    '👀 Looking Up — not facing screen',
            gaze_down:  '👀 Looking Down — not facing screen',
          };
          if (this.canLog(dir)) {
            this.onViolation(dir, messages[dir], { direction: dir });
          }
        }
      }
    } catch (e) {
      console.error('[FaceDetector] error:', e);
    }

    requestAnimationFrame(() => this.detect());
  }

  async start() {
    this.running = true;
    if (!this.detector) await this.load();
    this.detect();
  }

  stop() {
    this.running = false;
    if (this.canvas) {
      const ctx = this.canvas.getContext('2d');
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }
}

export default FaceDetector;
