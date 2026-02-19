import React, { useEffect, useRef, useState } from 'react';
import { SelfieSegmentation, Results } from '@mediapipe/selfie_segmentation';
import { Camera } from '@mediapipe/camera_utils';

type ConfidenceMode = 'standard' | 'high';
type EffectMode = 'original' | 'white' | 'mask' | 'color';

const SelfieSegmentationDemo: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const segmentationRef = useRef<SelfieSegmentation | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modelSelection, setModelSelection] = useState<0 | 1>(1);
  const [confidenceMode, setConfidenceMode] = useState<ConfidenceMode>('standard');
  const [effectMode, setEffectMode] = useState<EffectMode>('white');
  const [tintColor, setTintColor] = useState('#ffffff');
  const effectModeRef = useRef<EffectMode>('white');
  const modelSelectionRef = useRef<0 | 1>(1);
  const tintColorRef = useRef('#ffffff');

  useEffect(() => {
    effectModeRef.current = effectMode;
  }, [effectMode]);

  useEffect(() => {
    modelSelectionRef.current = modelSelection;
  }, [modelSelection]);

  useEffect(() => {
    tintColorRef.current = tintColor;
  }, [tintColor]);

  useEffect(() => {
    const segmentation = segmentationRef.current;
    if (!segmentation) return;
    const confidence = confidenceMode === 'high' ? 0.7 : 0.5;
    const options = {
      modelSelection,
      minDetectionConfidence: confidence,
      minTrackingConfidence: confidence
    } as unknown as Parameters<SelfieSegmentation['setOptions']>[0];
    segmentation.setOptions(options);
  }, [confidenceMode, modelSelection]);

  useEffect(() => {
    const videoElement = videoRef.current;
    let camera: Camera | null = null;
    let segmentation: SelfieSegmentation | null = null;

    const onResults = (results: Results) => {
      if (!canvasRef.current || !videoElement) return;
      const canvasCtx = canvasRef.current.getContext('2d');
      if (!canvasCtx) return;

      const width = canvasRef.current.width;
      const height = canvasRef.current.height;

      canvasCtx.save();
      canvasCtx.clearRect(0, 0, width, height);
      canvasCtx.drawImage(results.image, 0, 0, width, height);

      if (effectModeRef.current === 'original' || !results.segmentationMask) {
        canvasCtx.restore();
        return;
      }

      if (effectModeRef.current === 'mask') {
        canvasCtx.globalCompositeOperation = 'destination-in';
        canvasCtx.drawImage(results.segmentationMask, 0, 0, width, height);
        canvasCtx.globalCompositeOperation = 'source-over';
        canvasCtx.restore();
        return;
      }

      if (effectModeRef.current === 'color') {
        canvasCtx.globalCompositeOperation = 'destination-in';
        canvasCtx.drawImage(results.segmentationMask, 0, 0, width, height);
        canvasCtx.globalCompositeOperation = 'source-atop';
        canvasCtx.globalAlpha = 0.55;
        canvasCtx.fillStyle = tintColorRef.current;
        canvasCtx.fillRect(0, 0, width, height);
        canvasCtx.globalAlpha = 1;
        canvasCtx.globalCompositeOperation = 'destination-over';
        canvasCtx.drawImage(results.image, 0, 0, width, height);
        canvasCtx.globalCompositeOperation = 'source-over';
        canvasCtx.restore();
        return;
      }

      canvasCtx.globalCompositeOperation = 'destination-in';
      canvasCtx.drawImage(results.segmentationMask, 0, 0, width, height);
      canvasCtx.globalCompositeOperation = 'destination-over';
      canvasCtx.fillStyle = '#FFFFFF';
      canvasCtx.fillRect(0, 0, width, height);
      canvasCtx.globalCompositeOperation = 'source-over';
      canvasCtx.restore();
    };

    const initSegmentation = async () => {
      try {
        segmentation = new SelfieSegmentation({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`
        });
        segmentationRef.current = segmentation;
        const options = {
          modelSelection: modelSelectionRef.current,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5
        } as unknown as Parameters<SelfieSegmentation['setOptions']>[0];
        segmentation.setOptions(options);
        segmentation.onResults(onResults);

        if (videoElement) {
          camera = new Camera(videoElement, {
            onFrame: async () => {
              if (segmentation && videoElement) {
                await segmentation.send({ image: videoElement });
              }
            },
            width: 1280,
            height: 720
          });
          await camera.start();
          setIsCameraActive(true);
        }
      } catch (err) {
        console.error("Error initializing Selfie Segmentation:", err);
        setError(err instanceof Error ? err.message : "Failed to initialize Selfie Segmentation");
      }
    };

    initSegmentation();

    return () => {
      if (segmentation) {
        segmentation.close();
      }
      if (videoElement && videoElement.srcObject) {
        const stream = videoElement.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full min-h-screen bg-gray-900 text-white p-4">
      <h1 className="text-3xl font-bold mb-4">MediaPipe Selfie Segmentation Demo</h1>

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
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setEffectMode('original')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              effectMode === 'original'
                ? 'bg-white text-gray-900'
                : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
            }`}
          >
            Original
          </button>
          <button
            type="button"
            onClick={() => setEffectMode('white')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              effectMode === 'white'
                ? 'bg-white text-gray-900'
                : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
            }`}
          >
            White background
          </button>
          <button
            type="button"
            onClick={() => setEffectMode('mask')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              effectMode === 'mask'
                ? 'bg-white text-gray-900'
                : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
            }`}
          >
            Mask only
          </button>
          <button
            type="button"
            onClick={() => setEffectMode('color')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              effectMode === 'color'
                ? 'bg-white text-gray-900'
                : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
            }`}
          >
            Tint
          </button>
        </div>

        {effectMode === 'color' && (
          <div className="flex items-center justify-between rounded-lg bg-gray-800 px-4 py-3">
            <div className="text-sm text-gray-200">Pick color</div>
            <input
              aria-label="Hair color"
              type="color"
              value={tintColor}
              onChange={(event) => setTintColor(event.target.value)}
              className="h-10 w-16 cursor-pointer rounded border border-gray-700 bg-transparent"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setModelSelection(0)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              modelSelection === 0
                ? 'bg-white text-gray-900'
                : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
            }`}
          >
            Model 0 (fast)
          </button>
          <button
            type="button"
            onClick={() => setModelSelection(1)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              modelSelection === 1
                ? 'bg-white text-gray-900'
                : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
            }`}
          >
            Model 1 (quality)
          </button>
        </div>
        <div className="text-xs text-gray-400">
          Model 0 prioritizes speed, while Model 1 prioritizes edge quality.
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
        Allow camera access to see the selfie segmentation overlay.
      </p>
    </div>
  );
};

export default SelfieSegmentationDemo;
