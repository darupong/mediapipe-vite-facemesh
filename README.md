# MediaPipe Face Mesh - React + Vite

A Web AR project for real-time 3D face tracking using MediaPipe Face Mesh with React + Vite + TypeScript.

## 🚀 Features

- ✅ **Face Tracking**: Real-time detection of 468 3D face landmarks
- ✅ **React + TypeScript**: Built with React and TypeScript for type safety
- ✅ **Vite**: Fast and modern build tool
- ✅ **Responsive UI**: Clean interface with Tailwind CSS
- ✅ **MediaPipe**: Powerful and efficient on-device ML solutions

## 📦 Tech Stack

- **React 18** - UI Library
- **TypeScript** - Type Safety
- **Vite** - Build Tool
- **MediaPipe Face Mesh** - ML Face Detection
- **MediaPipe Camera Utils** - Camera Management
- **MediaPipe Drawing Utils** - Canvas Rendering
- **Tailwind CSS** - Styling

## 🛠️ Installation

**Requirements:** Node.js (tested with **Node 20+**)

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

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
3. Wait for the model to load (loading spinner will disappear)
4. Position your face in front of the camera to see the mesh overlay

## 📁 Project Structure

```
demo-mediapipe-facemesh/
├── src/
│   ├── components/
│   │   └── FaceMeshDemo.tsx  # Main Face Mesh component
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

Edit `src/components/FaceMeshDemo.tsx` in the `initFaceMesh` function:

```tsx
camera = new Camera(videoElement, {
  onFrame: async () => { /* ... */ },
  width: 1280, // Set desired width
  height: 720  // Set desired height
});
```

### Configure Model Options

Edit `src/components/FaceMeshDemo.tsx`:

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
