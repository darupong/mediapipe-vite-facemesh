import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';
import { Camera } from '@mediapipe/camera_utils';

type EffectMode = 'original' | 'mask' | 'color';

const HairSegmentationDemo: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const segmenterRef = useRef<ImageSegmenter | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [effectMode, setEffectMode] = useState<EffectMode>('color');
  const [hairColor, setHairColor] = useState('#ffffff');
  const [maskThreshold, setMaskThreshold] = useState(0.6);
  const effectModeRef = useRef<EffectMode>('color');
  const hairColorRef = useRef('#ffffff');
  const maskThresholdRef = useRef(0.6);

  useEffect(() => {
    effectModeRef.current = effectMode;
  }, [effectMode]);

  useEffect(() => {
    hairColorRef.current = hairColor;
  }, [hairColor]);

  useEffect(() => {
    maskThresholdRef.current = maskThreshold;
  }, [maskThreshold]);

  useEffect(() => {
    const videoElement = videoRef.current;
    let camera: Camera | null = null;
    let segmenter: ImageSegmenter | null = null;
    let isRunning = true;

    const hexToRgb = (hex: string) => {
      const value = hex.replace('#', '');
      const r = parseInt(value.slice(0, 2), 16);
      const g = parseInt(value.slice(2, 4), 16);
      const b = parseInt(value.slice(4, 6), 16);
      return { r, g, b };
    };

    const onFrame = async () => {
      if (!isRunning || !segmenter || !videoElement || !canvasRef.current) return;
      const canvasCtx = canvasRef.current.getContext('2d');
      if (!canvasCtx) return;

      const width = canvasRef.current.width;
      const height = canvasRef.current.height;
      const results = segmenter.segmentForVideo(videoElement, performance.now());

      canvasCtx.save();
      canvasCtx.clearRect(0, 0, width, height);

      if (effectModeRef.current === 'original') {
        canvasCtx.drawImage(videoElement, 0, 0, width, height);
        canvasCtx.restore();
        return;
      }

      const categoryMask = results.categoryMask;
      const confidenceMask = results.confidenceMasks?.[1];
      if (!categoryMask && !confidenceMask) {
        canvasCtx.drawImage(videoElement, 0, 0, width, height);
        canvasCtx.restore();
        return;
      }

      const categoryData = categoryMask?.getAsUint8Array();
      const confidenceData = confidenceMask?.getAsFloat32Array();
      const maskWidth = confidenceMask?.width ?? categoryMask?.width ?? width;
      const maskHeight = confidenceMask?.height ?? categoryMask?.height ?? height;
      const threshold = maskThresholdRef.current;

      if (effectModeRef.current === 'mask') {
        const imageData = canvasCtx.createImageData(width, height);
        const data = imageData.data;

        for (let y = 0; y < height; y += 1) {
          const maskY = Math.floor((y / height) * maskHeight);
          for (let x = 0; x < width; x += 1) {
            const maskX = Math.floor((x / width) * maskWidth);
            const maskIndex = maskY * maskWidth + maskX;
            const isHair = confidenceData
              ? confidenceData[maskIndex] >= threshold
              : (categoryData?.[maskIndex] ?? 0) > 0;
            const i = (y * width + x) * 4;
            const value = isHair ? 255 : 0;
            data[i] = value;
            data[i + 1] = value;
            data[i + 2] = value;
            data[i + 3] = 255;
          }
        }

        canvasCtx.putImageData(imageData, 0, 0);
        canvasCtx.restore();
        return;
      }

      canvasCtx.drawImage(videoElement, 0, 0, width, height);
      const imageData = canvasCtx.getImageData(0, 0, width, height);
      const data = imageData.data;
      const { r, g, b } = hexToRgb(hairColorRef.current);
      const alpha = 0.55;

      for (let y = 0; y < height; y += 1) {
        const maskY = Math.floor((y / height) * maskHeight);
        for (let x = 0; x < width; x += 1) {
          const maskX = Math.floor((x / width) * maskWidth);
          const maskIndex = maskY * maskWidth + maskX;
          const isHair = confidenceData
            ? confidenceData[maskIndex] >= threshold
            : (categoryData?.[maskIndex] ?? 0) > 0;
          if (isHair) {
            const i = (y * width + x) * 4;
            data[i] = data[i] * (1 - alpha) + r * alpha;
            data[i + 1] = data[i + 1] * (1 - alpha) + g * alpha;
            data[i + 2] = data[i + 2] * (1 - alpha) + b * alpha;
          }
        }
      }

      canvasCtx.putImageData(imageData, 0, 0);
      canvasCtx.restore();
    };

    const initSegmentation = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/wasm"
        );
        segmenter = await ImageSegmenter.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-assets/hair_segmentation.tflite",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          outputCategoryMask: true,
          outputConfidenceMasks: true
        });
        segmenterRef.current = segmenter;

        if (videoElement) {
          camera = new Camera(videoElement, {
            onFrame: async () => {
              await onFrame();
            },
            width: 1280,
            height: 720
          });
          await camera.start();
          setIsCameraActive(true);
        }
      } catch (err) {
        console.error("Error initializing Hair Segmentation:", err);
        setError(err instanceof Error ? err.message : "Failed to initialize Hair Segmentation");
      }
    };

    initSegmentation();

    return () => {
      isRunning = false;
      if (segmenter) {
        segmenter.close();
      }
      if (videoElement && videoElement.srcObject) {
        const stream = videoElement.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full min-h-screen bg-gray-900 text-white p-4">
      <h1 className="text-3xl font-bold mb-4">MediaPipe Hair Segmentation Demo</h1>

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
        <div className="grid grid-cols-3 gap-3">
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
            onClick={() => setEffectMode('mask')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              effectMode === 'mask'
                ? 'bg-white text-gray-900'
                : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
            }`}
          >
            Hair mask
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
            Hair color
          </button>
        </div>

        {effectMode === 'color' && (
          <div className="flex items-center justify-between rounded-lg bg-gray-800 px-4 py-3">
            <div className="text-sm text-gray-200">Pick hair color</div>
            <input
              aria-label="Hair color"
              type="color"
              value={hairColor}
              onChange={(event) => setHairColor(event.target.value)}
              className="h-10 w-16 cursor-pointer rounded border border-gray-700 bg-transparent"
            />
          </div>
        )}

        <div className="rounded-lg bg-gray-800 px-4 py-3">
          <div className="flex items-center justify-between text-sm text-gray-200">
            <span>Hair edge threshold</span>
            <span>{maskThreshold.toFixed(2)}</span>
          </div>
          <input
            aria-label="Hair mask threshold"
            type="range"
            min={0.3}
            max={5}
            step={0.02}
            value={maskThreshold}
            onChange={(event) => setMaskThreshold(Number(event.target.value))}
            className="mt-2 w-full"
          />
        </div>
      </div>

      <p className="mt-4 text-gray-400 text-sm text-center max-w-[900px]">
        Hair segmentation runs with hair_segmentation.tflite on the web via MediaPipe Tasks.
      </p>
    </div>
  );
};

export default HairSegmentationDemo;
