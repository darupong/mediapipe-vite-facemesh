import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-900 px-4 text-white">
      <div className="w-full max-w-xl space-y-6 text-center">
        <h1 className="text-3xl font-bold">MediaPipe Demo Hub</h1>
        <p className="text-gray-400">
          Pick a demo to try MediaPipe tracking.
        </p>
        <div className="flex flex-col gap-3">
          <Link
            to="/facemesh"
            className="rounded-lg bg-white px-4 py-3 text-base font-semibold text-gray-900 transition hover:bg-gray-100"
          >
            Face Mesh
          </Link>
          <Link
            to="/hands"
            className="rounded-lg bg-gray-800 px-4 py-3 text-base font-semibold text-white transition hover:bg-gray-700"
          >
            Hand Tracking
          </Link>
          <Link
            to="/segmentation"
            className="rounded-lg bg-gray-800 px-4 py-3 text-base font-semibold text-white transition hover:bg-gray-700"
          >
            Selfie Segmentation
          </Link>
          <Link
            to="/hair"
            className="rounded-lg bg-gray-800 px-4 py-3 text-base font-semibold text-white transition hover:bg-gray-700"
          >
            Hair Segmentation
          </Link>
        </div>
      </div>
    </div>
  );
}
