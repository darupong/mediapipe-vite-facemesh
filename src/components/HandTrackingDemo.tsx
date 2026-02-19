import React, { useEffect, useRef, useState } from 'react';
import { Hands, Results, HAND_CONNECTIONS } from '@mediapipe/hands';
import { Camera } from '@mediapipe/camera_utils';
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils';

type ConfidenceMode = 'standard' | 'high';

const HandTrackingDemo: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handsRef = useRef<Hands | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [staticImageMode, setStaticImageMode] = useState(false);
  const [maxNumHands, setMaxNumHands] = useState(2);
  const [modelComplexity, setModelComplexity] = useState<0 | 1>(1);
  const [confidenceMode, setConfidenceMode] = useState<ConfidenceMode>('standard');
  const [ringEnabled, setRingEnabled] = useState(true);
  const ringEnabledRef = useRef(true);
  const optionsRef = useRef({
    staticImageMode,
    maxNumHands,
    modelComplexity
  });

  useEffect(() => {
    optionsRef.current = {
      staticImageMode,
      maxNumHands,
      modelComplexity
    };
  }, [maxNumHands, modelComplexity, staticImageMode]);

  useEffect(() => {
    ringEnabledRef.current = ringEnabled;
  }, [ringEnabled]);

  useEffect(() => {
    const hands = handsRef.current;
    if (!hands) return;
    const confidence = confidenceMode === 'high' ? 0.7 : 0.5;
    const options = {
      staticImageMode,
      maxNumHands,
      modelComplexity,
      minDetectionConfidence: confidence,
      minTrackingConfidence: confidence
    } as unknown as Parameters<Hands['setOptions']>[0];
    hands.setOptions(options);
  }, [confidenceMode, maxNumHands, modelComplexity, staticImageMode]);

  useEffect(() => {
    const videoElement = videoRef.current;
    let camera: Camera | null = null;
    let hands: Hands | null = null;

    const onResults = (results: Results) => {
      if (!canvasRef.current || !videoElement) return;
      const canvasCtx = canvasRef.current.getContext('2d');
      if (!canvasCtx) return;

      canvasCtx.save();
      canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      canvasCtx.drawImage(results.image, 0, 0, canvasRef.current.width, canvasRef.current.height);

      if (results.multiHandLandmarks) {
        results.multiHandLandmarks.forEach((landmarks, index) => {
          drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {
            color: '#A5B4FC',
            lineWidth: 2
          });
          drawLandmarks(canvasCtx, landmarks, {
            color: '#FFFFFF',
            lineWidth: 1,
            radius: 2
          });

          const label = results.multiHandedness?.[index]?.label ?? `Hand ${index + 1}`;
          const anchor = landmarks[0];
          if (anchor) {
            const x = anchor.x * canvasRef.current!.width;
            const y = anchor.y * canvasRef.current!.height;
            canvasCtx.fillStyle = 'rgba(15, 23, 42, 0.75)';
            canvasCtx.fillRect(x - 4, y - 28, 80, 20);
            canvasCtx.fillStyle = '#FFFFFF';
            canvasCtx.font = '14px sans-serif';
            canvasCtx.fillText(label, x, y - 13);
          }

          if (ringEnabledRef.current) {
            const pip = landmarks[10];
            const dip = landmarks[11];
            const width = canvasRef.current!.width;
            const height = canvasRef.current!.height;
            const centerX = ((pip?.x ?? 0) + (dip?.x ?? 0)) * 0.5 * width;
            const centerY = ((pip?.y ?? 0) + (dip?.y ?? 0)) * 0.5 * height;
            const segment = Math.hypot(
              ((pip?.x ?? 0) - (dip?.x ?? 0)) * width,
              ((pip?.y ?? 0) - (dip?.y ?? 0)) * height
            );
            const outerRadius = Math.max(10, segment * 0.6);
            const innerRadius = outerRadius * 0.6;

            canvasCtx.save();
            canvasCtx.beginPath();
            canvasCtx.arc(centerX, centerY, outerRadius, 0, Math.PI * 2);
            canvasCtx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2, true);
            canvasCtx.closePath();
            canvasCtx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            canvasCtx.fill();
            canvasCtx.restore();
          }
        });
      }

      canvasCtx.restore();
    };

    const initHands = async () => {
      try {
        hands = new Hands({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
        });
        handsRef.current = hands;
        const options = {
          staticImageMode: optionsRef.current.staticImageMode,
          maxNumHands: optionsRef.current.maxNumHands,
          modelComplexity: optionsRef.current.modelComplexity,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5
        } as unknown as Parameters<Hands['setOptions']>[0];
        hands.setOptions(options);
        hands.onResults(onResults);

        if (videoElement) {
          camera = new Camera(videoElement, {
            onFrame: async () => {
              if (hands && videoElement) {
                await hands.send({ image: videoElement });
              }
            },
            width: 1280,
            height: 720
          });
          await camera.start();
          setIsCameraActive(true);
        }
      } catch (err) {
        console.error("Error initializing Hands:", err);
        setError(err instanceof Error ? err.message : "Failed to initialize Hands");
      }
    };

    initHands();

    return () => {
      if (hands) {
        hands.close();
      }
      if (videoElement && videoElement.srcObject) {
        const stream = videoElement.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full min-h-screen bg-gray-900 text-white p-4">
      <h1 className="text-3xl font-bold mb-4">MediaPipe Hand Tracking Demo</h1>

      {error && (
        <div className="bg-red-500 text-white p-3 rounded mb-4">
          Error: {error}
        </div>
      )}

      <div className="relative w-full max-w-[1280px] aspect-video bg-black rounded-lg overflow-hidden shadow-2xl border border-gray-700">
        {!isCameraActive && !error && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
            <span className="ml-3 text-lg">Initializing Camera & Model...</span>
          </div>
        )}

        <video
          ref={videoRef}
          className="hidden"
          playsInline
          muted
          autoPlay
        />

        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full object-contain"
          width={1280}
          height={720}
        />
      </div>

      <div className="mt-4 w-full max-w-[1280px] space-y-3">
        <button
          type="button"
          onClick={() => setRingEnabled((value) => !value)}
          className={`w-full rounded-lg px-4 py-2 text-sm font-semibold transition ${
            ringEnabled
              ? 'bg-white text-gray-900'
              : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
          }`}
        >
          Middle-finger ring: {ringEnabled ? 'On' : 'Off'}
        </button>

        <button
          type="button"
          onClick={() => setStaticImageMode((value) => !value)}
          className={`w-full rounded-lg px-4 py-2 text-sm font-semibold transition ${
            staticImageMode
              ? 'bg-white text-gray-900'
              : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
          }`}
        >
          Static Image Mode: {staticImageMode ? 'On' : 'Off'}
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setMaxNumHands(1)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              maxNumHands === 1
                ? 'bg-white text-gray-900'
                : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
            }`}
          >
            1 Hand
          </button>
          <button
            type="button"
            onClick={() => setMaxNumHands(2)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              maxNumHands === 2
                ? 'bg-white text-gray-900'
                : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
            }`}
          >
            2 Hands
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setModelComplexity(0)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              modelComplexity === 0
                ? 'bg-white text-gray-900'
                : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
            }`}
          >
            Model 0
          </button>
          <button
            type="button"
            onClick={() => setModelComplexity(1)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              modelComplexity === 1
                ? 'bg-white text-gray-900'
                : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
            }`}
          >
            Model 1
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setConfidenceMode('standard')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              confidenceMode === 'standard'
                ? 'bg-white text-gray-900'
                : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
            }`}
          >
            Standard confidence
          </button>
          <button
            type="button"
            onClick={() => setConfidenceMode('high')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              confidenceMode === 'high'
                ? 'bg-white text-gray-900'
                : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
            }`}
          >
            High confidence
          </button>
        </div>
      </div>

      <p className="mt-4 text-gray-400 text-sm">
        Allow camera access to see the hand tracking overlay.
      </p>
    </div>
  );
};

export default HandTrackingDemo;
