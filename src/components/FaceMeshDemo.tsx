import React, { useEffect, useRef, useState } from 'react';
import { FaceMesh, Results, FACEMESH_TESSELATION, FACEMESH_RIGHT_EYE, FACEMESH_RIGHT_EYEBROW, FACEMESH_LEFT_EYE, FACEMESH_LEFT_EYEBROW, FACEMESH_FACE_OVAL, FACEMESH_LIPS } from '@mediapipe/face_mesh';
import { Camera } from '@mediapipe/camera_utils';
import { drawConnectors } from '@mediapipe/drawing_utils';

const FaceMeshDemo: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const videoElement = videoRef.current;
    let camera: Camera | null = null;
    let faceMesh: FaceMesh | null = null;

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
          // Draw tessellation
          drawConnectors(canvasCtx, landmarks, FACEMESH_TESSELATION, {
            color: '#C0C0C070', 
            lineWidth: 1 
          });
          // Draw right eye
          drawConnectors(canvasCtx, landmarks, FACEMESH_RIGHT_EYE, {
            color: '#FF3030',
            lineWidth: 2
          });
          // Draw right eyebrow
          drawConnectors(canvasCtx, landmarks, FACEMESH_RIGHT_EYEBROW, {
            color: '#FF3030',
            lineWidth: 2
          });
          // Draw left eye
          drawConnectors(canvasCtx, landmarks, FACEMESH_LEFT_EYE, {
            color: '#30FF30',
            lineWidth: 2
          });
          // Draw left eyebrow
          drawConnectors(canvasCtx, landmarks, FACEMESH_LEFT_EYEBROW, {
            color: '#30FF30',
            lineWidth: 2
          });
          // Draw face oval
          drawConnectors(canvasCtx, landmarks, FACEMESH_FACE_OVAL, {
            color: '#E0E0E0',
            lineWidth: 2
          });
          // Draw lips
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
      
      <p className="mt-4 text-gray-400 text-sm">
        Allow camera access to see the face mesh overlay. 
        Powered by MediaPipe & React.
      </p>
    </div>
  );
};

export default FaceMeshDemo;
