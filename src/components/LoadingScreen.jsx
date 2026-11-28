import { useEffect, useState, useCallback } from "react";

export default function LoadingScreen({ onLoadingComplete }) {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  const finishLoading = useCallback(() => {
    setFading(true);
    setTimeout(() => {
      onLoadingComplete();
    }, 280);
  }, [onLoadingComplete]);

  useEffect(() => {
    const duration = 1100;
    const interval = 30;
    const step = 100 / (duration / interval);

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          return 100;
        }
        return Math.min(100, prev + step);
      });
    }, interval);

    const fadeTimer = setTimeout(() => {
      setFading(true);
    }, 950);

    const completeTimer = setTimeout(() => {
      onLoadingComplete();
    }, 1250);

    return () => {
      clearInterval(timer);
      clearTimeout(fadeTimer);
      clearTimeout(completeTimer);
    };
  }, [onLoadingComplete]);

  return (
    <div className={`loading-screen ${fading ? "fading" : ""}`}>
      <div className="loading-card">
        <div className="loading-illustration" aria-hidden="true">
          <svg viewBox="0 0 80 80" width="64" height="64">
            {/* Steam */}
            <path
              className="loading-steam"
              d="M30 22 Q27 16 31 11"
              fill="none"
              stroke="#9C8B80"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              className="loading-steam delay"
              d="M42 20 Q45 14 41 9"
              fill="none"
              stroke="#D97252"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            {/* Saucer */}
            <ellipse cx="38" cy="63" rx="24" ry="4.5" fill="#E4DBCD" />
            {/* Mug body */}
            <path
              d="M21 30 H53 V49 C53 57 46 61 37 61 C28 61 21 57 21 49 Z"
              fill="#FFFDF9"
              stroke="#2F241F"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Mug handle */}
            <path
              d="M53 35 C61 35 61 48 53 48"
              fill="none"
              stroke="#2F241F"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            {/* Warm coffee/tea surface */}
            <ellipse cx="37" cy="30" rx="16" ry="3.5" fill="#D97252" opacity="0.85" />
            {/* Cozy heart on mug */}
            <path
              d="M37 42 C37 39.5 33.5 38.5 33.5 41.2 C33.5 44 37 46.8 37 46.8 C37 46.8 40.5 44 40.5 41.2 C40.5 38.5 37 39.5 37 42 Z"
              fill="#D97252"
            />
          </svg>
        </div>

        <h1 className="loading-heading">Pomodoro Desk</h1>
        <p className="loading-subtitle">Setting up a calm space to focus…</p>

        <div className="loading-progress-track">
          <div
            className="loading-progress-fill"
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>

        <button
          className="loading-skip-btn"
          onClick={finishLoading}
          type="button"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
