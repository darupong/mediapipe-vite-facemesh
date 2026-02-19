# MediaPipe Web Demos - React + Vite

A multi-page MediaPipe demo hub for Face Mesh, Hand Tracking, Selfie Segmentation, and Hair Segmentation built with React + Vite + TypeScript.

## 🚀 Features

- ✅ **Face Mesh**: 468 3D face landmarks with mesh and mask modes
- ✅ **Hand Tracking**: Multi-hand tracking with ring overlay toggles
- ✅ **Selfie Segmentation**: Background masking and color tinting
- ✅ **Hair Segmentation**: Real-time hair masking and recoloring
- ✅ **React + TypeScript**: Type-safe UI with Vite + Tailwind CSS
- ✅ **Router-based Hub**: Separate demo pages via React Router

## 📦 Tech Stack

- **React 18** - UI Library
- **TypeScript** - Type Safety
- **Vite** - Build Tool
- **React Router** - Multi-page demos
- **MediaPipe Face Mesh** - Face landmark detection
- **MediaPipe Hands** - Hand tracking
- **MediaPipe Selfie Segmentation** - Person segmentation
- **MediaPipe Tasks Vision** - Hair segmentation (ImageSegmenter)
- **MediaPipe Camera Utils** - Camera Management
- **MediaPipe Drawing Utils** - Canvas Rendering
- **Tailwind CSS** - Styling

## 🛠️ Installation

**Requirements:** Node.js (tested with **Node 20+**)

```bash
# Install dependencies (pnpm recommended)
pnpm install

# Start development server
pnpm run dev

# Build for production
pnpm run build

# Preview production build
pnpm run preview
```

```bash
# npm alternative
npm install
npm run dev
```

## 🧭 Routes

- `/` - Demo hub
- `/facemesh` - Face Mesh
- `/hands` - Hand Tracking
- `/segmentation` - Selfie Segmentation
- `/hair` - Hair Segmentation

### 📱 Testing on Mobile

Development server needs to be accessible from your mobile device.

1. **Connect to same WiFi** - Mobile and computer must be on same network
2. **Find IP Address** - Check your computer's local IP
3. **Open in Browser**: `http://YOUR_IP:5173/`
4. **Allow camera access** when prompted

> **Note**: For some mobile browsers, you might need HTTPS for camera access. You can use tools like `ngrok` or Vite's basic SSL plugin if needed.

## 📱 Usage

1. Open the application in your browser
2. Allow camera access when prompted
3. Pick a demo from the home page
4. Wait for the model to load (loading spinner will disappear)
5. Move in front of the camera to see the overlay

## 📁 Project Structure

```
demo-mediapipe-facemesh/
├── src/
│   ├── components/
│   │   ├── FaceMeshDemo.tsx
│   │   ├── HandTrackingDemo.tsx
│   │   ├── SelfieSegmentationDemo.tsx
│   │   └── HairSegmentationDemo.tsx
│   ├── pages/
│   │   ├── Home.tsx
│   │   ├── FaceMesh.tsx
│   │   ├── Hands.tsx
│   │   ├── SelfieSegmentation.tsx
│   │   └── HairSegmentation.tsx
│   ├── App.tsx               # Main App component
│   ├── main.tsx              # Entry point
│   └── index.css             # Tailwind & Global styles
├── index.html                # HTML template
├── package.json              # Dependencies
├── tsconfig.json             # TypeScript config
└── vite.config.ts            # Vite config
```

## 🎨 Customization

### Change Drawing Styles

Edit `src/components/FaceMeshDemo.tsx` to change colors or line width:

```tsx
// Example: Changing eye contour color
drawConnectors(canvasCtx, landmarks, FACEMESH_RIGHT_EYE, {
  color: '#FF3030', // Change color here
  lineWidth: 2      // Change thickness here
});
```

### Adjust Camera Resolution

Edit the `Camera` options in any demo component:

```tsx
camera = new Camera(videoElement, {
  onFrame: async () => { /* ... */ },
  width: 1280, // Set desired width
  height: 720  // Set desired height
});
```

### Configure Model Options

Edit the `setOptions` calls in each demo component:

```tsx
faceMesh.setOptions({
  maxNumFaces: 1,             // Number of faces to detect
  refineLandmarks: true,      // Improve accuracy around eyes/lips
  minDetectionConfidence: 0.5,
  minTrackingConfidence: 0.5
});
```

## 🌐 Browser Support

- ✅ Chrome (Desktop & Android)
- ✅ Safari (macOS & iOS)
- ✅ Edge (Desktop)
- ✅ Firefox (Desktop & Android)

**Note**: Camera access requires a secure context (HTTPS) or localhost.

## 📚 Resources

- `https://developers.google.com/mediapipe/solutions/vision/face_mesh`
- `https://developers.google.com/mediapipe/solutions/vision/hand_landmarker`
- `https://developers.google.com/mediapipe/solutions/vision/selfie_segmentation`
- `https://developers.google.com/mediapipe/solutions/vision/image_segmenter`
- `https://github.com/google/mediapipe`
- `https://react.dev/`
- `https://vitejs.dev/`

## 🐛 Troubleshooting

### Camera not working
- Ensure browser has camera permissions
- Check if another app is using the camera
- Try using `localhost` or HTTPS

### Performance issues
- Reduce camera resolution in code
- Ensure WebGL is enabled in your browser

## 📝 License

MIT License - see the [LICENSE](LICENSE) file for details

## 🙏 Credits

- `https://mediapipe.dev/` by Google
- `https://reactjs.org/`
- `https://vitejs.dev/`
