import React, { useEffect, useState, useRef } from 'react';
import ViolationLogger from '../utils/ViolationLogger';
import FullscreenManager from '../utils/FullscreenManager';
import FaceDetector from '../utils/FaceDetector';

const ExamPage = ({ studentId, examId, onExamEnd }) => {
  const [violations, setViolations] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const [webcamStream, setWebcamStream] = useState(null);

  const webcamStreamRef = useRef(null); // ref copy so cleanup always has latest value
  const isRecordingRef = useRef(false);
  
  const violationLoggerRef = useRef(null);
  const fullscreenManagerRef = useRef(null);
  const tabSwitchTimeRef = useRef(null);
  const idleTimerRef = useRef(null);
  const lastActivityRef = useRef(Date.now());
  const mediaRecorderRef = useRef(null);
  const videoRef = useRef(null);
  const initialIPRef = useRef(null);
  const devToolsCheckRef = useRef(null);
  const windowResizeTimeoutRef = useRef(null);
  const violationCooldownRef = useRef({});
  const audioStreamRef = useRef(null);
  const faceDetectorRef = useRef(null);
  const canvasRef = useRef(null);
  const locationIntervalRef = useRef(null);
  const networkIntervalRef = useRef(null);

  useEffect(() => {
    // Initialize violation logger
    violationLoggerRef.current = new ViolationLogger(
      studentId,
      process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000'
    );

    // Initialize fullscreen manager
    fullscreenManagerRef.current = new FullscreenManager(() => {
      violationLoggerRef.current.log('fullscreen_exit');
      addViolation('Fullscreen Exit');
    });
    fullscreenManagerRef.current.init();

    // Start exam in fullscreen
    fullscreenManagerRef.current.enter();

    // Initialize webcam (face detection starts inside after stream is ready)
    initWebcam();

    // Setup all monitors
    setupTabSwitchMonitor();
    setupWindowResizeMonitor();
    setupKeyboardMonitor();
    setupIdleMonitor();
    setupDevToolsMonitor();
    setupLocationMonitor();
    setupNetworkMonitor();
    setupAudioDetection();

    return () => {
      cleanup();
    };
  }, [studentId]);

  const initWebcam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: true, 
        audio: false 
      });
      setWebcamStream(stream);
      webcamStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        // Wait for video to be ready before starting face detection
        videoRef.current.onloadeddata = () => startFaceDetection();
      }
      startRecording(stream);
    } catch (error) {
      console.error('Webcam error:', error);
      violationLoggerRef.current.log('webcam_denied', 0, { error: error.message });
    }
  };

  const startFaceDetection = () => {
    if (!videoRef.current || !canvasRef.current) return;
    faceDetectorRef.current = new FaceDetector(
      videoRef.current,
      canvasRef.current,
      (type, message, metadata = {}) => {
        violationLoggerRef.current.log(type, 0, metadata);
        addViolation(message);
      }
    );
    faceDetectorRef.current.start();
  };

  const startRecording = (stream) => {
    try {
      const mediaRecorder = new MediaRecorder(stream);
      const chunks = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        // Send to backend or save locally
        console.log('Recording saved:', blob.size, 'bytes');
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
      isRecordingRef.current = true;
    } catch (error) {
      console.error('Recording error:', error);
    }
  };

  const setupTabSwitchMonitor = () => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        tabSwitchTimeRef.current = Date.now();
      } else {
        if (tabSwitchTimeRef.current) {
          const duration = Math.round((Date.now() - tabSwitchTimeRef.current) / 1000);
          violationLoggerRef.current.log('tab_switch', duration);
          addViolation(`Tab Switch – Away for ${duration} seconds`);
          tabSwitchTimeRef.current = null;
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
  };

  const setupWindowResizeMonitor = () => {
    const checkWindowSize = () => {
      // Clear existing timeout to prevent multiple triggers
      if (windowResizeTimeoutRef.current) {
        clearTimeout(windowResizeTimeoutRef.current);
      }

      // Debounce resize events
      windowResizeTimeoutRef.current = setTimeout(() => {
        const screenArea = window.screen.width * window.screen.height;
        const windowArea = window.innerWidth * window.innerHeight;
        const percentage = (windowArea / screenArea) * 100;

        if (percentage < 80) {
          // Check cooldown to prevent duplicates
          if (!canLogViolation('window_resize')) return;
          
          violationLoggerRef.current.log('window_resize', 0, {
            percentage: percentage.toFixed(2),
            width: window.innerWidth,
            height: window.innerHeight
          });
          addViolation('Window resized to suspicious size');
        }
      }, 500); // Wait 500ms after resize stops
    };

    window.addEventListener('resize', checkWindowSize);
  };

  const setupKeyboardMonitor = () => {
    const handleKeyDown = (e) => {
      // F12 detection
      if (e.key === 'F12' || e.keyCode === 123) {
        e.preventDefault();
        if (!canLogViolation('f12_attempt')) return;
        violationLoggerRef.current.log('f12_attempt');
        addViolation('Blocked: F12 key');
        return;
      }

      // PrintScreen detection (multiple key codes)
      if (e.key === 'PrintScreen' || e.keyCode === 44 || e.keyCode === 42) {
        e.preventDefault();
        if (!canLogViolation('print_screen_attempt')) return;
        violationLoggerRef.current.log('print_screen_attempt');
        addViolation('Blocked: Print Screen');
        return;
      }

      // Ctrl+Shift+I (DevTools)
      if (e.ctrlKey && e.shiftKey && e.key === 'I') {
        e.preventDefault();
        if (!canLogViolation('devtools_shortcut')) return;
        violationLoggerRef.current.log('devtools_shortcut');
        addViolation('Blocked: DevTools shortcut');
        return;
      }

      // Ctrl+Shift+J (Console)
      if (e.ctrlKey && e.shiftKey && e.key === 'J') {
        e.preventDefault();
        if (!canLogViolation('console_shortcut')) return;
        violationLoggerRef.current.log('console_shortcut');
        addViolation('Blocked: Console shortcut');
        return;
      }

      // Ctrl+Shift+C (Inspect)
      if (e.ctrlKey && e.shiftKey && e.key === 'C') {
        e.preventDefault();
        if (!canLogViolation('inspect_shortcut')) return;
        violationLoggerRef.current.log('inspect_shortcut');
        addViolation('Blocked: Inspect shortcut');
        return;
      }

      // Other forbidden keys
      const forbidden = [
        { key: 'c', ctrl: true, shift: false, type: 'copy_attempt', label: 'Copy' },
        { key: 'v', ctrl: true, shift: false, type: 'paste_attempt', label: 'Paste' },
        { key: 'x', ctrl: true, shift: false, type: 'cut_attempt', label: 'Cut' },
        { key: 'u', ctrl: true, shift: false, type: 'view_source_attempt', label: 'View Source' }
      ];

      for (const rule of forbidden) {
        if (e.key.toLowerCase() === rule.key && e.ctrlKey === rule.ctrl && !e.shiftKey) {
          e.preventDefault();
          if (!canLogViolation(rule.type)) return;
          violationLoggerRef.current.log(rule.type);
          addViolation(`Blocked: ${rule.label}`);
          return;
        }
      }

      // Update last activity
      lastActivityRef.current = Date.now();
    };

    const handleContextMenu = (e) => {
      e.preventDefault();
      if (!canLogViolation('right_click_attempt')) return;
      violationLoggerRef.current.log('right_click_attempt');
      addViolation('Right-click blocked');
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('contextmenu', handleContextMenu);
  };

  const setupIdleMonitor = () => {
    const checkIdle = () => {
      const idleTime = Math.round((Date.now() - lastActivityRef.current) / 1000);
      if (idleTime > 60) {
        violationLoggerRef.current.log('idle_detected', idleTime);
        addViolation(`User idle for ${idleTime} seconds`);
        lastActivityRef.current = Date.now(); // Reset to avoid spam
      }
    };

    const updateActivity = () => {
      lastActivityRef.current = Date.now();
    };

    document.addEventListener('mousemove', updateActivity);
    document.addEventListener('keypress', updateActivity);
    
    idleTimerRef.current = setInterval(checkIdle, 30000); // Check every 30s
  };

  const setupDevToolsMonitor = () => {
    let lastDevToolsState = false;
    
    const checkDevTools = () => {
      const widthThreshold = window.outerWidth - window.innerWidth > 160;
      const heightThreshold = window.outerHeight - window.innerHeight > 160;
      const isDevToolsOpen = widthThreshold || heightThreshold;

      // Only log when state changes from closed to open
      if (isDevToolsOpen && !lastDevToolsState) {
        if (!canLogViolation('devtools_opened')) return;
        violationLoggerRef.current.log('devtools_opened');
        addViolation('Developer tools detected');
        lastDevToolsState = true;
      } else if (!isDevToolsOpen) {
        lastDevToolsState = false;
      }
    };

    devToolsCheckRef.current = setInterval(checkDevTools, 1000);
  };

  const setupLocationMonitor = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          violationLoggerRef.current.socket.emit('location_update', {
            student_id: studentId,
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => console.error('Location error:', error)
      );

      // Check location every 5 minutes
      locationIntervalRef.current = setInterval(() => {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            violationLoggerRef.current.socket.emit('location_update', {
              student_id: studentId,
              latitude: position.coords.latitude,
              longitude: position.coords.longitude
            });
          }
        );
      }, 300000);
    }
  };

  const setupNetworkMonitor = async () => {
    try {
      // Get initial IP address
      const initialIP = await fetchIPAddress();
      initialIPRef.current = initialIP;
      
      // Send initial IP to backend
      violationLoggerRef.current.socket.emit('network_update', {
        student_id: studentId,
        ip_address: initialIP,
        timestamp: new Date().toISOString()
      });

      // Check IP every 2 minutes
      networkIntervalRef.current = setInterval(async () => {
        const currentIP = await fetchIPAddress();
        
        if (currentIP && initialIPRef.current && currentIP !== initialIPRef.current) {
          violationLoggerRef.current.log('network_changed', 0, {
            old_ip: initialIPRef.current,
            new_ip: currentIP
          });
          addViolation(`Network changed: IP address changed`);
          
          // Update stored IP
          initialIPRef.current = currentIP;
        }
      }, 120000); // Check every 2 minutes
    } catch (error) {
      console.error('Network monitoring error:', error);
    }
  };

  const fetchIPAddress = async () => {
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      return data.ip;
    } catch (error) {
      console.error('Failed to fetch IP:', error);
      return null;
    }
  };

  // Cooldown function to prevent duplicate violations
  const canLogViolation = (violationType, cooldownSeconds = 3) => {
    const now = Date.now();
    const lastTime = violationCooldownRef.current[violationType];
    
    if (lastTime && (now - lastTime) < cooldownSeconds * 1000) {
      return false; // Still in cooldown
    }
    
    violationCooldownRef.current[violationType] = now;
    return true;
  };

  // Audio detection setup
  const setupAudioDetection = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream; // Fixed: store stream so cleanup can stop it

      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      const microphone = audioContext.createMediaStreamSource(stream);

      analyser.fftSize = 256;
      microphone.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      // Fixed: renamed to soundStart — tracks when sustained sound began
      let soundStart = null;

      const detectAudio = () => {
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;

        if (average > 30) {
          // Sound detected — start timer if not already started
          if (soundStart === null) {
            soundStart = Date.now();
          }
          // Fixed: only measure duration from when sound actually started
          const duration = (Date.now() - soundStart) / 1000;
          if (duration > 2 && canLogViolation('external_audio_detected', 10)) {
            violationLoggerRef.current.log('external_audio_detected', Math.round(duration));
            addViolation('External audio detected');
            soundStart = null; // reset after logging so it can re-trigger
          }
        } else {
          // Fixed: reset soundStart when silence returns, not on every silent frame
          soundStart = null;
        }

        requestAnimationFrame(detectAudio);
      };

      detectAudio();
    } catch (error) {
      console.error('Audio detection error:', error);
    }
  };

  const addViolation = (message) => {
    setViolations(prev => [...prev, { message, time: new Date().toLocaleTimeString() }]);
  };

  const cleanup = () => {
    if (violationLoggerRef.current) {
      violationLoggerRef.current.disconnect();
    }
    if (fullscreenManagerRef.current) {
      fullscreenManagerRef.current.cleanup();
    }
    if (idleTimerRef.current) {
      clearInterval(idleTimerRef.current);
    }
    if (devToolsCheckRef.current) {
      clearInterval(devToolsCheckRef.current);
    }
    if (locationIntervalRef.current) {
      clearInterval(locationIntervalRef.current);
    }
    if (networkIntervalRef.current) {
      clearInterval(networkIntervalRef.current);
    }
    if (windowResizeTimeoutRef.current) {
      clearTimeout(windowResizeTimeoutRef.current);
    }
    if (faceDetectorRef.current) {
      faceDetectorRef.current.stop();
    }
    if (webcamStreamRef.current) {
      webcamStreamRef.current.getTracks().forEach(track => track.stop());
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach(track => track.stop());
      audioStreamRef.current = null;
    }
    if (mediaRecorderRef.current && isRecordingRef.current) {
      mediaRecorderRef.current.stop();
      isRecordingRef.current = false;
    }
  };

  const handleEndExam = () => {
    cleanup();
    onExamEnd();
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-gray-800 rounded-lg p-6 mb-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold mb-2">Exam in Progress</h1>
            <p className="text-gray-400">Student ID: {studentId} | Exam ID: {examId}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${isRecording ? 'bg-red-500 animate-pulse' : 'bg-gray-500'}`}></div>
              <span className="text-sm">Recording</span>
            </div>
            <button
              onClick={handleEndExam}
              className="bg-red-600 hover:bg-red-700 px-6 py-2 rounded-lg font-semibold"
            >
              End Exam
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-3 gap-6">
          {/* Exam Area */}
          <div className="col-span-2 bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-bold mb-4">Exam Questions</h2>
            <div className="space-y-4">
              <div className="bg-gray-700 p-4 rounded">
                <p className="font-semibold mb-2">Question 1:</p>
                <p className="text-gray-300">What is the capital of France?</p>
                <textarea 
                  className="w-full mt-3 p-3 bg-gray-600 rounded text-white"
                  rows="3"
                  placeholder="Type your answer here..."
                ></textarea>
              </div>
              <div className="bg-gray-700 p-4 rounded">
                <p className="font-semibold mb-2">Question 2:</p>
                <p className="text-gray-300">Explain the concept of recursion.</p>
                <textarea 
                  className="w-full mt-3 p-3 bg-gray-600 rounded text-white"
                  rows="3"
                  placeholder="Type your answer here..."
                ></textarea>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Webcam */}
            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="font-bold mb-3">Webcam Monitor</h3>
              <div className="relative">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  className="w-full rounded bg-black"
                />
                {/* Canvas overlay for face detection boxes */}
                <canvas
                  ref={canvasRef}
                  className="absolute top-0 left-0 w-full h-full rounded"
                  style={{ pointerEvents: 'none' }}
                />
              </div>
            </div>

            {/* Violations */}
            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="font-bold mb-3">Violations Log</h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {violations.length === 0 ? (
                  <p className="text-gray-400 text-sm">No violations detected</p>
                ) : (
                  violations.map((v, i) => (
                    <div key={i} className="bg-red-900/30 border border-red-500 rounded p-2 text-sm">
                      <p className="text-red-300">{v.message}</p>
                      <p className="text-gray-400 text-xs">{v.time}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Warning Banner */}
        <div className="mt-6 bg-yellow-900/30 border border-yellow-500 rounded-lg p-4">
          <p className="text-yellow-300 text-center">
            ⚠️ This exam is being monitored. Any suspicious activity will be logged and may affect your credibility score.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ExamPage;
