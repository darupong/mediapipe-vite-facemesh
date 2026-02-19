import React, { useEffect, useRef, useState } from 'react';
import { FaceMesh, Results, FACEMESH_TESSELATION, FACEMESH_RIGHT_EYE, FACEMESH_RIGHT_EYEBROW, FACEMESH_LEFT_EYE, FACEMESH_LEFT_EYEBROW, FACEMESH_FACE_OVAL, FACEMESH_LIPS } from '@mediapipe/face_mesh';
import { Camera } from '@mediapipe/camera_utils';
import { drawConnectors } from '@mediapipe/drawing_utils';

type FaceLandmarks = NonNullable<Results['multiFaceLandmarks']>[number];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const buildLoopPaths = (connections: ReadonlyArray<readonly [number, number]>) => {
  const adjacency = new Map<number, number[]>();
  const edges = new Set<string>();
  const getKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

  connections.forEach(([a, b]) => {
    const listA = adjacency.get(a) ?? [];
    listA.push(b);
    adjacency.set(a, listA);
    const listB = adjacency.get(b) ?? [];
    listB.push(a);
    adjacency.set(b, listB);
    edges.add(getKey(a, b));
  });

  const loops: number[][] = [];
  const remainingEdges = new Set(edges);

  while (remainingEdges.size > 0) {
    const edgeValue = remainingEdges.values().next().value as string | undefined;
    if (!edgeValue) break;
    const [startValue, nextValue] = edgeValue.split('-').map(Number);
    remainingEdges.delete(edgeValue);
    const path = [startValue, nextValue];
    let prev = startValue;
    let current = nextValue;

    for (let i = 0; i < connections.length + 4; i += 1) {
      const neighbors = adjacency.get(current) ?? [];
      const candidate = neighbors.find((value) => value !== prev && remainingEdges.has(getKey(current, value)));
      if (candidate === undefined) break;
      const candidateKey = getKey(current, candidate);
      remainingEdges.delete(candidateKey);
      if (candidate === startValue) {
        path.push(startValue);
        break;
      }
      path.push(candidate);
      prev = current;
      current = candidate;
    }

    loops.push(path);
  }

  return loops;
};

const buildFaceOvalPath = () => {
  const adjacency = new Map<number, number[]>();
  FACEMESH_FACE_OVAL.forEach(([a, b]) => {
    const listA = adjacency.get(a) ?? [];
    listA.push(b);
    adjacency.set(a, listA);
    const listB = adjacency.get(b) ?? [];
    listB.push(a);
    adjacency.set(b, listB);
  });

  const start = FACEMESH_FACE_OVAL[0]?.[0] ?? 0;
  const path = [start];
  let prev = -1;
  let current = start;

  for (let i = 0; i < FACEMESH_FACE_OVAL.length + 2; i += 1) {
    const neighbors = adjacency.get(current) ?? [];
    const next = neighbors.find((value) => value !== prev);
    if (next === undefined) break;
    if (next === start) {
      path.push(start);
      break;
    }
    path.push(next);
    prev = current;
    current = next;
  }

  return path;
};

const FACE_OVAL_PATH = buildFaceOvalPath();
const LIP_LOOPS = buildLoopPaths(FACEMESH_LIPS);
const LEFT_EYE_LOOPS = buildLoopPaths(FACEMESH_LEFT_EYE);
const RIGHT_EYE_LOOPS = buildLoopPaths(FACEMESH_RIGHT_EYE);

const FaceMeshDemo: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderModeRef = useRef<'mesh' | 'mask'>('mesh');
  const faceMeshRef = useRef<FaceMesh | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [renderMode, setRenderMode] = useState<'mesh' | 'mask'>('mesh');
  const [refineLandmarks, setRefineLandmarks] = useState(true);
  const [maxNumFaces, setMaxNumFaces] = useState(1);
  const [confidenceMode, setConfidenceMode] = useState<'standard' | 'high'>('standard');

  useEffect(() => {
    renderModeRef.current = renderMode;
  }, [renderMode]);

  useEffect(() => {
    const mesh = faceMeshRef.current;
    if (!mesh) return;
    const confidence = confidenceMode === 'high' ? 0.3 : 0.5;
    mesh.setOptions({
      maxNumFaces,
      refineLandmarks,
      minDetectionConfidence: confidence,
      minTrackingConfidence: confidence
    });
  }, [confidenceMode, maxNumFaces, refineLandmarks]);

  useEffect(() => {
    const videoElement = videoRef.current;
    let camera: Camera | null = null;
    let faceMesh: FaceMesh | null = null;

    const drawFaceMask = (landmarks: FaceLandmarks, canvasCtx: CanvasRenderingContext2D, width: number, height: number) => {
      const ovalPoints = FACE_OVAL_PATH.map((index) => landmarks[index]).filter(Boolean);
      if (ovalPoints.length === 0) return;
      const ovalCoords = ovalPoints.map((point) => ({
        x: point.x * width,
        y: point.y * height
      }));
      const xs = ovalCoords.map((point) => point.x);
      const ys = ovalCoords.map((point) => point.y);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;
      const radius = Math.max(maxX - minX, maxY - minY) / 2;
      const gradient = canvasCtx.createRadialGradient(
        centerX,
        centerY,
        radius * 0.15,
        centerX,
        centerY,
        radius
      );
      gradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      gradient.addColorStop(1, 'rgba(220, 220, 220, 0.85)');

      const firstPoint = ovalPoints[0];
      canvasCtx.beginPath();
      canvasCtx.moveTo(firstPoint.x * width, firstPoint.y * height);
      for (let i = 1; i < ovalPoints.length; i += 1) {
        const point = ovalPoints[i];
        canvasCtx.lineTo(point.x * width, point.y * height);
      }
      canvasCtx.closePath();
      canvasCtx.fillStyle = gradient;
      canvasCtx.fill();

      const fillLoops = (
        loops: number[][],
        baseColor: { r: number; g: number; b: number },
        baseAlpha: number,
        zScale: number
      ) => {
        loops.forEach((loop) => {
          const first = landmarks[loop[0]];
          if (!first) return;
          const averageZ = loop.reduce((sum, index) => sum + (landmarks[index]?.z ?? 0), 0) / loop.length;
          const alpha = clamp(baseAlpha + averageZ * -zScale, 0.35, 0.9);
          canvasCtx.beginPath();
          canvasCtx.moveTo(first.x * width, first.y * height);
          for (let i = 1; i < loop.length; i += 1) {
            const point = landmarks[loop[i]];
            if (!point) continue;
            canvasCtx.lineTo(point.x * width, point.y * height);
          }
          canvasCtx.closePath();
          canvasCtx.fillStyle = `rgba(${baseColor.r}, ${baseColor.g}, ${baseColor.b}, ${alpha})`;
          canvasCtx.fill();
        });
      };

      fillLoops(LIP_LOOPS, { r: 200, g: 200, b: 200 }, 0.75, 0.6);
      fillLoops(LEFT_EYE_LOOPS, { r: 210, g: 210, b: 210 }, 0.7, 0.7);
      fillLoops(RIGHT_EYE_LOOPS, { r: 210, g: 210, b: 210 }, 0.7, 0.7);
    };

    const onResults = (results: Results) => {
      if (!canvasRef.current || !videoElement) return;

      const canvasCtx = canvasRef.current.getContext('2d');
      if (!canvasCtx) return;

      canvasCtx.save();
      canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      
      // Draw the video frame to the canvas
      canvasCtx.drawImage(
        results.image, 0, 0, canvasRef.current.width, canvasRef.current.height
      );

      if (results.multiFaceLandmarks) {
        for (const landmarks of results.multiFaceLandmarks) {
          if (renderModeRef.current === 'mask') {
            drawFaceMask(landmarks, canvasCtx, canvasRef.current.width, canvasRef.current.height);
            drawConnectors(canvasCtx, landmarks, FACEMESH_TESSELATION, {
              color: 'rgba(180, 180, 180, 0.25)',
              lineWidth: 1
            });
            drawConnectors(canvasCtx, landmarks, FACEMESH_LEFT_EYEBROW, {
              color: 'rgba(160, 160, 160, 0.7)',
              lineWidth: 1.5
            });
            drawConnectors(canvasCtx, landmarks, FACEMESH_RIGHT_EYEBROW, {
              color: 'rgba(160, 160, 160, 0.7)',
              lineWidth: 1.5
            });
            drawConnectors(canvasCtx, landmarks, FACEMESH_LIPS, {
              color: 'rgba(160, 160, 160, 0.7)',
              lineWidth: 1.5
            });
            continue;
          }
          drawConnectors(canvasCtx, landmarks, FACEMESH_TESSELATION, {
            color: '#C0C0C070', 
            lineWidth: 1 
          });
          drawConnectors(canvasCtx, landmarks, FACEMESH_RIGHT_EYE, {
            color: '#FF3030',
            lineWidth: 2
          });
          drawConnectors(canvasCtx, landmarks, FACEMESH_RIGHT_EYEBROW, {
            color: '#FF3030',
            lineWidth: 2
          });
          drawConnectors(canvasCtx, landmarks, FACEMESH_LEFT_EYE, {
            color: '#30FF30',
            lineWidth: 2
          });
          drawConnectors(canvasCtx, landmarks, FACEMESH_LEFT_EYEBROW, {
            color: '#30FF30',
            lineWidth: 2
          });
          drawConnectors(canvasCtx, landmarks, FACEMESH_FACE_OVAL, {
            color: '#E0E0E0',
            lineWidth: 2
          });
          drawConnectors(canvasCtx, landmarks, FACEMESH_LIPS, {
            color: '#E0E0E0',
            lineWidth: 2
          });
        }
      }
      canvasCtx.restore();
    };

    const initFaceMesh = async () => {
      try {
        faceMesh = new FaceMesh({
          locateFile: (file) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
          }
        });
        faceMeshRef.current = faceMesh;

        faceMesh.setOptions({
          maxNumFaces: 1,
          refineLandmarks: true,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5
        });

        faceMesh.onResults(onResults);

        if (videoElement) {
          camera = new Camera(videoElement, {
            onFrame: async () => {
              if (faceMesh && videoElement) {
                await faceMesh.send({ image: videoElement });
              }
            },
            width: 1280,
            height: 720
          });
          await camera.start();
          setIsCameraActive(true);
        }
      } catch (err) {
        console.error("Error initializing Face Mesh:", err);
        setError(err instanceof Error ? err.message : "Failed to initialize Face Mesh");
      }
    };

    initFaceMesh();

    return () => {
      if (faceMesh) {
        faceMesh.close();
      }
      // Note: Camera utility doesn't have a stop method in some versions, 
      // but if we unmount, the video element is removed.
      // Ideally we would stop the tracks.
      if (videoElement && videoElement.srcObject) {
         const stream = videoElement.srcObject as MediaStream;
         stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full min-h-screen bg-gray-900 text-white p-4">
      <h1 className="text-3xl font-bold mb-4">MediaPipe Face Mesh Demo</h1>
      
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
        
        {/* Hidden video element for MediaPipe input */}
        <video 
          ref={videoRef} 
          className="hidden" 
          playsInline
          muted
          autoPlay
        />
        
        {/* Visible canvas for drawing output */}
        <canvas 
          ref={canvasRef} 
          className="absolute inset-0 w-full h-full object-contain"
          width={1280}
          height={720}
        />
      </div>
      
      <div className="mt-4 flex w-full max-w-[1280px] gap-3">
        <button
          type="button"
          onClick={() => setRenderMode('mesh')}
          className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            renderMode === 'mesh'
              ? 'bg-white text-gray-900'
              : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
          }`}
        >
          Face Mesh
        </button>
        <button
          type="button"
          onClick={() => setRenderMode('mask')}
          className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            renderMode === 'mask'
              ? 'bg-white text-gray-900'
              : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
          }`}
        >
          Face Mask
        </button>
      </div>

      <div className="mt-4 w-full max-w-[1280px] space-y-3">
        <button
          type="button"
          onClick={() => setRefineLandmarks((value) => !value)}
          className={`w-full rounded-lg px-4 py-2 text-sm font-semibold transition ${
            refineLandmarks
              ? 'bg-white text-gray-900'
              : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
          }`}
        >
          Refine eyes/lips: {refineLandmarks ? 'On' : 'Off'}
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setMaxNumFaces(1)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              maxNumFaces === 1
                ? 'bg-white text-gray-900'
                : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
            }`}
          >
            1 Face
          </button>
          <button
            type="button"
            onClick={() => setMaxNumFaces(2)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              maxNumFaces === 2
                ? 'bg-white text-gray-900'
                : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
            }`}
          >
            2 Faces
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
        Allow camera access to see the face mesh overlay. 
        Powered by MediaPipe & React.
      </p>
    </div>
  );
};

export default FaceMeshDemo;
