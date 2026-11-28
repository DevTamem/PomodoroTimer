import { useState, useEffect, useRef, useCallback, useId } from "react";
import {
  BellOff,
  BellRing,
  BookOpen,
  Check,
  ChevronLeft,
  Coffee,
  Flame,
  Maximize2,
  Minimize2,
  MonitorUp,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Settings,
  Target,
  Trash2,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import DesktopTitleBar from "./DesktopTitleBar";
import { getDesktopApi, isDesktopApp } from "../lib/desktop";
import "../App.css";

const DEFAULT_FOCUS_MINUTES = 50;
const DEFAULT_BREAK_MINUTES = 10;
const DEFAULT_LONG_BREAK_MINUTES = 30;
const SESSIONS_UNTIL_LONG_BREAK = 4;
const CIRC = 2 * Math.PI * 88;
const SETTINGS_KEY = "pomodoroSettings";
const STATS_KEY = "pomodoroStats";
const INTENTION_KEY = "pomodoroIntention";
const DEFAULT_WINDOW_STATE = {
  isAlwaysOnTop: false,
  isFocused: true,
  isMaximized: false,
  isCompactMode: false,
};

function pad(n) { return String(n).padStart(2, "0"); }
function fmt(s) { return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; }
function minutesToSeconds(minutes) {
  return Math.max(1, Math.round(minutes * 60));
}
function normalizeDuration(value, fallback) {
  const next = Number(value);
  if (!Number.isFinite(next)) {
    return fallback;
  }

  return Math.min(999, Math.max(0.05, Math.round(next * 100) / 100));
}
function fmtMinutes(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0$/, "");
}
function readStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? { ...fallback, ...JSON.parse(stored) } : fallback;
  } catch {
    return fallback;
  }
}

function getTodayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

async function notifyInBrowser(title, body) {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return false;
  }

  if (Notification.permission === "granted") {
    new Notification(title, { body });
    return true;
  }

  if (Notification.permission === "default") {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      new Notification(title, { body });
      return true;
    }
  }

  return false;
}

function playChime(type) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const notes = type === "study"
    ? [523.25, 659.25, 783.99, 1046.5]
    : [1046.5, 783.99, 659.25, 523.25];

  // Play notes multiple times for a louder, more noticeable alarm
  const playSequence = (startTime) => {
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.value = freq;
      const t = startTime + i * 0.22;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.5, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  };

  // Play the chime twice for better audibility
  playSequence(ctx.currentTime);
  playSequence(ctx.currentTime + 1.2);
}

function MascotBoyClassic({ state }) {
  const uid = useId();
  const capGradId = `boy-cap-${uid}`;
  const hoodieGradId = `boy-hoodie-${uid}`;
  const hairGradId = `boy-hair-${uid}`;

  return (
    <svg viewBox="0 0 116 170" width="108" height="158" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id={capGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#8BB0FF" />
          <stop offset="100%" stopColor="#5D84E8" />
        </linearGradient>
        <linearGradient id={hoodieGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#7C9EEB" />
          <stop offset="100%" stopColor="#5C7FD4" />
        </linearGradient>
        <linearGradient id={hairGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#5E3C26" />
          <stop offset="100%" stopColor="#3E2515" />
        </linearGradient>
      </defs>

      {/* Cozy hoodie shoulders */}
      <path
        d="M22 156 C22 138, 36 130, 58 130 C80 130, 94 138, 94 156 C94 160, 90 162, 85 162 L31 162 C26 162, 22 160, 22 156 Z"
        fill={`url(#${hoodieGradId})`}
      />
      {/* Hoodie collar / hood rim */}
      <path
        d="M36 134 Q58 144 80 134 Q76 127 58 127 Q40 127 36 134 Z"
        fill="#4E70C4"
      />
      {/* Hoodie drawstrings */}
      <path d="M51 140 L49 154" stroke="#FFF4E8" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M65 140 L67 154" stroke="#FFF4E8" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="49" cy="155" r="1.8" fill="#FFF4E8" />
      <circle cx="67" cy="155" r="1.8" fill="#FFF4E8" />

      {/* Neck & subtle chin shadow */}
      <rect x="49" y="121" width="18" height="14" rx="6" fill="#F4C49A" />
      <path d="M49 125 Q58 131 67 125 L67 121 L49 121 Z" fill="#E6AE82" opacity="0.7" />

      {/* Back hair silhouette */}
      <path
        d="M24 88 C21 70, 32 54, 58 54 C84 54, 95 70, 92 88 C93 96, 91 104, 87 108 L29 108 C25 104, 23 96, 24 88 Z"
        fill={`url(#${hairGradId})`}
      />

      {/* Ears */}
      <ellipse cx="27" cy="98" rx="5.5" ry="7.5" fill="#FDDCBE" stroke="#E2B492" strokeWidth="0.9" />
      <ellipse cx="27.5" cy="98.5" rx="2.8" ry="4.2" fill="#F4B090" />
      <ellipse cx="89" cy="98" rx="5.5" ry="7.5" fill="#FDDCBE" stroke="#E2B492" strokeWidth="0.9" />
      <ellipse cx="88.5" cy="98.5" rx="2.8" ry="4.2" fill="#F4B090" />

      {/* Soft rounded chibi face */}
      <path
        d="M29 94 C29 71, 41 62, 58 62 C75 62, 87 71, 87 94 C87 116, 74 129, 58 129 C42 129, 29 116, 29 94 Z"
        fill="#FDDCBE"
        stroke="#E2B492"
        strokeWidth="1"
      />

      {/* Fluffy layered bangs & side tufts */}
      <path
        d="M27 89 C27 72, 39 58, 58 58 C77 58, 89 72, 89 89 C88 83, 84 78, 81 84 C78 76, 72 72, 68 83 C65 73, 59 69, 55 82 C51 71, 45 73, 42 83 C38 74, 32 78, 30 86 Z"
        fill={`url(#${hairGradId})`}
      />
      {/* Subtle hair highlight */}
      <path
        d="M39 70 Q58 63 77 70"
        fill="none"
        stroke="#785137"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* Cap dome (sits cleanly above forehead) */}
      <path
        d="M25 69 C26 44, 41 36, 58 36 C75 36, 90 44, 91 69 Z"
        fill={`url(#${capGradId})`}
        stroke="#4B72D1"
        strokeWidth="1.6"
      />
      {/* Cap front panel seam & highlight */}
      <path
        d="M42 66 C44 45, 50 37, 58 37 C66 37, 72 45, 74 66"
        fill="#A5C3FF"
        opacity="0.35"
      />
      {/* Cap top button */}
      <circle cx="58" cy="35" r="3.8" fill="#FFD35C" stroke="#E5A93B" strokeWidth="1" />
      {/* Cap curved brim */}
      <path
        d="M22 69 Q58 59 94 69 Q95 73 90 74 Q58 65 26 74 Q21 73 22 69 Z"
        fill="#4E75D6"
        stroke="#3F63BF"
        strokeWidth="1.2"
      />
      <path
        d="M28 70 Q58 62 88 70"
        fill="none"
        stroke="#A7C4FF"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Cute little sparkle near cap */}
      {state === "studying" && (
        <path
          d="M98 42 L100 47 L105 49 L100 51 L98 56 L96 51 L91 49 L96 47 Z"
          fill="#FFD35C"
          opacity="0.9"
        />
      )}

      {/* Rosy cheeks */}
      <ellipse cx="37" cy="107" rx="7" ry="4" fill="#FF9E9E" opacity={state === "studying" ? 0.65 : 0.45} />
      <ellipse cx="79" cy="107" rx="7" ry="4" fill="#FF9E9E" opacity={state === "studying" ? 0.65 : 0.45} />

      {/* Cute small nose */}
      <path d="M56.5 104.5 Q58 106.2 59.5 104.5" fill="none" stroke="#DF9F79" strokeWidth="1.7" strokeLinecap="round" />

      {/* State-specific eyes, brows & mouth */}
      {state === "idle" && (
        <>
          {/* Relaxed eyebrows */}
          <path d="M38 85 Q43 83 48 85" fill="none" stroke="#4A2E1B" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M68 85 Q73 83 78 85" fill="none" stroke="#4A2E1B" strokeWidth="1.7" strokeLinecap="round" />

          {/* Expressive blinking eyes */}
          <g className="mascot-blink" style={{ transformOrigin: "43px 96px" }}>
            <ellipse cx="43" cy="96" rx="4.6" ry="5.2" fill="#231710" />
            <ellipse cx="43" cy="98.5" rx="3.2" ry="1.8" fill="#5D84E8" opacity="0.55" />
            <circle cx="41.4" cy="94" r="1.7" fill="#FFFFFF" />
            <circle cx="44.8" cy="97.8" r="0.8" fill="#FFFFFF" />
          </g>
          <g className="mascot-blink" style={{ transformOrigin: "73px 96px" }}>
            <ellipse cx="73" cy="96" rx="4.6" ry="5.2" fill="#231710" />
            <ellipse cx="73" cy="98.5" rx="3.2" ry="1.8" fill="#5D84E8" opacity="0.55" />
            <circle cx="71.4" cy="94" r="1.7" fill="#FFFFFF" />
            <circle cx="74.8" cy="97.8" r="0.8" fill="#FFFFFF" />
          </g>

          {/* Warm gentle smile */}
          <path d="M52 113 Q58 118.5 64 113" fill="none" stroke="#C87D60" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {state === "studying" && (
        <>
          {/* Determined eyebrows */}
          <path d="M38 84 L48 86.5" fill="none" stroke="#4A2E1B" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M78 84 L68 86.5" fill="none" stroke="#4A2E1B" strokeWidth="1.9" strokeLinecap="round" />

          {/* Focused eyes */}
          <ellipse cx="43" cy="96.5" rx="4.6" ry="4.4" fill="#231710" />
          <ellipse cx="43" cy="98.5" rx="3" ry="1.5" fill="#5D84E8" opacity="0.6" />
          <circle cx="41.4" cy="94.8" r="1.6" fill="#FFFFFF" />
          <circle cx="44.8" cy="98" r="0.75" fill="#FFFFFF" />

          <ellipse cx="73" cy="96.5" rx="4.6" ry="4.4" fill="#231710" />
          <ellipse cx="73" cy="98.5" rx="3" ry="1.5" fill="#5D84E8" opacity="0.6" />
          <circle cx="71.4" cy="94.8" r="1.6" fill="#FFFFFF" />
          <circle cx="74.8" cy="98" r="0.75" fill="#FFFFFF" />

          {/* Cute confident smile */}
          <path d="M52 113.5 Q58 117.5 64 113" fill="none" stroke="#C87D60" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {state === "sleeping" && (
        <>
          {/* Soft resting brows */}
          <path d="M38 86 Q43 84.5 48 86" fill="none" stroke="#4A2E1B" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
          <path d="M68 86 Q73 84.5 78 86" fill="none" stroke="#4A2E1B" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />

          {/* Peaceful closed eyes */}
          <path d="M37 96 Q43 91 49 96" fill="none" stroke="#3B2516" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M67 96 Q73 91 79 96" fill="none" stroke="#3B2516" strokeWidth="2.4" strokeLinecap="round" />

          {/* Peaceful sleepy mouth */}
          <ellipse cx="58" cy="114.5" rx="2.6" ry="2" fill="#D5876C" opacity="0.85" />

          {/* Floating Zzz */}
          <text className="z1" x="84" y="70" fontSize="11" fontWeight="800" fill="#8B7FF0" fontFamily="sans-serif">z</text>
          <text className="z2" x="92" y="57" fontSize="15" fontWeight="800" fill="#8B7FF0" fontFamily="sans-serif">z</text>
          <text className="z3" x="100" y="43" fontSize="19" fontWeight="800" fill="#8B7FF0" fontFamily="sans-serif">z</text>
        </>
      )}

      {/* Sleek round wire-frame glasses */}
      {state !== "sleeping" && (
        <g>
          <circle cx="43" cy="96" r="10.2" fill="rgba(255, 255, 255, 0.22)" stroke="#485B82" strokeWidth="1.7" />
          <circle cx="73" cy="96" r="10.2" fill="rgba(255, 255, 255, 0.22)" stroke="#485B82" strokeWidth="1.7" />
          {/* Subtle lens shine */}
          <path d="M37 91 L40 88" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" opacity="0.65" />
          <path d="M67 91 L70 88" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" opacity="0.65" />
          {/* Bridge & temples */}
          <path d="M53.2 95.5 Q58 93.5 62.8 95.5" fill="none" stroke="#485B82" strokeWidth="1.7" strokeLinecap="round" />
          <line x1="29.5" y1="95" x2="32.8" y2="95.5" stroke="#485B82" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="83.2" y1="95.5" x2="86.5" y2="95" stroke="#485B82" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

function MascotGirlClassic({ state }) {
  const uid = useId();
  const hairGradId = `girl-hair-${uid}`;
  const outfitGradId = `girl-outfit-${uid}`;
  const bowGradId = `girl-bow-${uid}`;

  return (
    <svg viewBox="0 0 116 170" width="108" height="158" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id={hairGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#663E28" />
          <stop offset="100%" stopColor="#422515" />
        </linearGradient>
        <linearGradient id={outfitGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FA9FB5" />
          <stop offset="100%" stopColor="#E47390" />
        </linearGradient>
        <linearGradient id={bowGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFB0C2" />
          <stop offset="100%" stopColor="#FF6B93" />
        </linearGradient>
      </defs>

      {/* Long flowing back hair */}
      <path
        d="M21 82 C15 104, 15 134, 24 150 C29 156, 36 155, 39 148 L77 148 C80 155, 87 156, 92 150 C101 134, 101 104, 95 82 C92 54, 77 44, 58 44 C39 44, 24 54, 21 82 Z"
        fill={`url(#${hairGradId})`}
      />

      {/* Cozy cardigan shoulders */}
      <path
        d="M22 156 C22 138, 36 130, 58 130 C80 130, 94 138, 94 156 C94 160, 90 162, 85 162 L31 162 C26 162, 22 160, 22 156 Z"
        fill={`url(#${outfitGradId})`}
      />
      {/* Peter-Pan collar */}
      <path
        d="M41 131 Q49 142 58 137 Q52 128 45 128 Z"
        fill="#FFF5EE"
        stroke="#F0D8CA"
        strokeWidth="0.9"
      />
      <path
        d="M75 131 Q67 142 58 137 Q64 128 71 128 Z"
        fill="#FFF5EE"
        stroke="#F0D8CA"
        strokeWidth="0.9"
      />
      {/* Cardigan front seam & button */}
      <line x1="58" y1="138" x2="58" y2="162" stroke="#D15E7B" strokeWidth="1.2" opacity="0.55" />
      <circle cx="58" cy="147" r="2.1" fill="#FFF5EE" />

      {/* Neck & subtle chin shadow */}
      <rect x="49" y="121" width="18" height="14" rx="6" fill="#F4C49A" />
      <path d="M49 125 Q58 131 67 125 L67 121 L49 121 Z" fill="#E6AE82" opacity="0.7" />

      {/* Ears & tiny gold stud earrings */}
      <ellipse cx="27" cy="98" rx="5.5" ry="7.5" fill="#FDDCBE" stroke="#E2B492" strokeWidth="0.9" />
      <ellipse cx="27.5" cy="98.5" rx="2.8" ry="4.2" fill="#F4B090" />
      <circle cx="26.5" cy="105.5" r="2.3" fill="#FFD35C" stroke="#E5A93B" strokeWidth="0.7" />
      <ellipse cx="89" cy="98" rx="5.5" ry="7.5" fill="#FDDCBE" stroke="#E2B492" strokeWidth="0.9" />
      <ellipse cx="88.5" cy="98.5" rx="2.8" ry="4.2" fill="#F4B090" />
      <circle cx="89.5" cy="105.5" r="2.3" fill="#FFD35C" stroke="#E5A93B" strokeWidth="0.7" />

      {/* Soft rounded chibi face */}
      <path
        d="M29 94 C29 71, 41 62, 58 62 C75 62, 87 71, 87 94 C87 116, 74 129, 58 129 C42 129, 29 116, 29 94 Z"
        fill="#FDDCBE"
        stroke="#E2B492"
        strokeWidth="1"
      />

      {/* Side-framing hair locks */}
      <path
        d="M29 76 C23 86, 22 106, 27 125 C31 120, 32 106, 31 92 Z"
        fill={`url(#${hairGradId})`}
      />
      <path
        d="M87 76 C93 86, 94 106, 89 125 C85 120, 84 106, 85 92 Z"
        fill={`url(#${hairGradId})`}
      />

      {/* Top hair & soft parted bangs */}
      <path
        d="M26 84 C26 60, 39 46, 58 46 C77 46, 90 60, 90 84 C87 76, 82 72, 77 81 C74 71, 67 68, 62 79 C59 71, 56 69, 53 79 C48 68, 41 72, 38 82 C34 73, 29 77, 26 84 Z"
        fill={`url(#${hairGradId})`}
      />
      {/* Subtle hair highlight */}
      <path
        d="M36 62 Q58 52 80 62"
        fill="none"
        stroke="#85563A"
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* Cute bow headband */}
      <path
        d="M26 64 Q58 49 90 64"
        fill="none"
        stroke="#FF8FA8"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      {/* Sculpted bow */}
      <path
        d="M78 52 C70 43, 64 51, 71 57 C74 59, 77 56, 78 52 Z"
        fill={`url(#${bowGradId})`}
        stroke="#E45C84"
        strokeWidth="1"
      />
      <path
        d="M81 51 C88 41, 96 47, 90 55 C87 58, 83 55, 81 51 Z"
        fill={`url(#${bowGradId})`}
        stroke="#E45C84"
        strokeWidth="1"
      />
      <circle cx="79.5" cy="52" r="3.8" fill="#FF5C8A" stroke="#E45C84" strokeWidth="0.9" />
      <circle cx="78.5" cy="50.8" r="1.2" fill="#FFD2DF" />

      {/* Cute sparkle when studying */}
      {state === "studying" && (
        <path
          d="M98 38 L100 43 L105 45 L100 47 L98 52 L96 47 L91 45 L96 43 Z"
          fill="#FFD35C"
          opacity="0.9"
        />
      )}

      {/* Rosy cheeks */}
      <ellipse cx="37" cy="107" rx="7" ry="4" fill="#FF9E9E" opacity={state === "studying" ? 0.65 : 0.45} />
      <ellipse cx="79" cy="107" rx="7" ry="4" fill="#FF9E9E" opacity={state === "studying" ? 0.65 : 0.45} />

      {/* Cute small nose */}
      <path d="M56.5 104.5 Q58 106.2 59.5 104.5" fill="none" stroke="#DF9F79" strokeWidth="1.7" strokeLinecap="round" />

      {/* State-specific eyes, brows & mouth */}
      {state === "idle" && (
        <>
          {/* Soft eyebrows */}
          <path d="M38 85 Q43 83 48 85" fill="none" stroke="#4A2E1B" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M68 85 Q73 83 78 85" fill="none" stroke="#4A2E1B" strokeWidth="1.6" strokeLinecap="round" />

          {/* Expressive blinking eyes with delicate eyelashes */}
          <g className="mascot-blink" style={{ transformOrigin: "43px 96px" }}>
            <ellipse cx="43" cy="96" rx="4.7" ry="5.3" fill="#231710" />
            <ellipse cx="43" cy="98.6" rx="3.2" ry="1.8" fill="#D46F8C" opacity="0.55" />
            <circle cx="41.4" cy="94" r="1.75" fill="#FFFFFF" />
            <circle cx="44.8" cy="97.8" r="0.85" fill="#FFFFFF" />
            <path d="M38.5 92.5 L36.5 90" stroke="#231710" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M40.5 91 L39.5 88.5" stroke="#231710" strokeWidth="1.3" strokeLinecap="round" />
          </g>
          <g className="mascot-blink" style={{ transformOrigin: "73px 96px" }}>
            <ellipse cx="73" cy="96" rx="4.7" ry="5.3" fill="#231710" />
            <ellipse cx="73" cy="98.6" rx="3.2" ry="1.8" fill="#D46F8C" opacity="0.55" />
            <circle cx="71.4" cy="94" r="1.75" fill="#FFFFFF" />
            <circle cx="74.8" cy="97.8" r="0.85" fill="#FFFFFF" />
            <path d="M77.5 92.5 L79.5 90" stroke="#231710" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M75.5 91 L76.5 88.5" stroke="#231710" strokeWidth="1.3" strokeLinecap="round" />
          </g>

          {/* Warm gentle smile */}
          <path d="M52 113 Q58 118.5 64 113" fill="none" stroke="#C87D60" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {state === "studying" && (
        <>
          {/* Determined eyebrows */}
          <path d="M38 84 L48 86.5" fill="none" stroke="#4A2E1B" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M78 84 L68 86.5" fill="none" stroke="#4A2E1B" strokeWidth="1.8" strokeLinecap="round" />

          {/* Focused eyes */}
          <ellipse cx="43" cy="96.5" rx="4.7" ry="4.4" fill="#231710" />
          <ellipse cx="43" cy="98.5" rx="3" ry="1.5" fill="#D46F8C" opacity="0.6" />
          <circle cx="41.4" cy="94.8" r="1.65" fill="#FFFFFF" />
          <circle cx="44.8" cy="98" r="0.75" fill="#FFFFFF" />
          <path d="M38.5 93.2 L36.5 91.2" stroke="#231710" strokeWidth="1.4" strokeLinecap="round" />

          <ellipse cx="73" cy="96.5" rx="4.7" ry="4.4" fill="#231710" />
          <ellipse cx="73" cy="98.5" rx="3" ry="1.5" fill="#D46F8C" opacity="0.6" />
          <circle cx="71.4" cy="94.8" r="1.65" fill="#FFFFFF" />
          <circle cx="74.8" cy="98" r="0.75" fill="#FFFFFF" />
          <path d="M77.5 93.2 L79.5 91.2" stroke="#231710" strokeWidth="1.4" strokeLinecap="round" />

          {/* Cute confident smile */}
          <path d="M52 113.5 Q58 117.5 64 113" fill="none" stroke="#C87D60" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {state === "sleeping" && (
        <>
          {/* Soft resting brows */}
          <path d="M38 86 Q43 84.5 48 86" fill="none" stroke="#4A2E1B" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
          <path d="M68 86 Q73 84.5 78 86" fill="none" stroke="#4A2E1B" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />

          {/* Peaceful closed eyes with lashes */}
          <path d="M37 96 Q43 91 49 96" fill="none" stroke="#3B2516" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M38 94.5 L36.5 92.5" stroke="#3B2516" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M67 96 Q73 91 79 96" fill="none" stroke="#3B2516" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M78 94.5 L79.5 92.5" stroke="#3B2516" strokeWidth="1.2" strokeLinecap="round" />

          {/* Peaceful sleepy mouth */}
          <ellipse cx="58" cy="114.5" rx="2.6" ry="2" fill="#D5876C" opacity="0.85" />

          {/* Floating Zzz */}
          <text className="z1" x="84" y="70" fontSize="11" fontWeight="800" fill="#FF8FA8" fontFamily="sans-serif">z</text>
          <text className="z2" x="92" y="57" fontSize="15" fontWeight="800" fill="#FF8FA8" fontFamily="sans-serif">z</text>
          <text className="z3" x="100" y="43" fontSize="19" fontWeight="800" fill="#FF8FA8" fontFamily="sans-serif">z</text>
        </>
      )}
    </svg>
  );
}

function MascotBoy({ state }) {
  return <MascotBoyClassic state={state} />;
}

function MascotGirl({ state }) {
  return <MascotGirlClassic state={state} />;
}

function Mascot({ state, gender, onToggleGender }) {
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggleGender?.();
    }
  };

  return (
    <div
      className={`mascot-wrap ${state}`}
      role={onToggleGender ? 'button' : undefined}
      tabIndex={onToggleGender ? 0 : -1}
      onClick={onToggleGender}
      onKeyDown={onToggleGender ? handleKeyDown : undefined}
      aria-label="Toggle mascot gender"
      title="Click mascot to switch gender"
    >
      {gender === "girl" ? <MascotGirl state={state} /> : <MascotBoy state={state} />}
    </div>
  );
}

export default function Timer() {
  const desktopApi = getDesktopApi();
  const isDesktop = isDesktopApp();
  const initialSettings = readStorage(SETTINGS_KEY, {
    mascotGender: "boy",
    notificationsEnabled: true,
    soundEnabled: true,
    focusMinutes: DEFAULT_FOCUS_MINUTES,
    breakMinutes: DEFAULT_BREAK_MINUTES,
    longBreakMinutes: DEFAULT_LONG_BREAK_MINUTES,
    longBreakEnabled: true,
    autoStartBreak: false,
    autoStartFocus: false,
    dailyGoal: 4,
  });
  const [phase, setPhase] = useState("study");
  const [remaining, setRemaining] = useState(() => minutesToSeconds(initialSettings.focusMinutes));
  const [total, setTotal] = useState(() => minutesToSeconds(initialSettings.focusMinutes));
  const [running, setRunning] = useState(false);
  const [toast, setToast] = useState("");
  const [settings, setSettings] = useState(() => initialSettings);
  const [draftDurations, setDraftDurations] = useState(() => ({
    focusMinutes: fmtMinutes(initialSettings.focusMinutes),
    breakMinutes: fmtMinutes(initialSettings.breakMinutes),
    longBreakMinutes: fmtMinutes(initialSettings.longBreakMinutes),
    dailyGoal: String(initialSettings.dailyGoal),
  }));
  const [stats, setStats] = useState(() => {
    const stored = readStorage(STATS_KEY, {
      focusMinutes: 0,
      sessions: 0,
      streak: 0,
      dailySessions: 0,
      lastSessionDate: "",
    });
    // Reset daily sessions if it's a new day
    const today = getTodayKey();
    if (stored.lastSessionDate !== today) {
      return { ...stored, dailySessions: 0, lastSessionDate: today };
    }
    return stored;
  });
  const [windowState, setWindowState] = useState(DEFAULT_WINDOW_STATE);
  const [appVersion, setAppVersion] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [intention, setIntention] = useState(() =>
    readStorage(INTENTION_KEY, { text: "", done: false })
  );
  const intervalRef = useRef(null);
  const endTimeRef = useRef(null);
  const toastTimeoutRef = useRef(null);
  const autoStartTimeoutRef = useRef(null);
  const focusDurationSeconds = minutesToSeconds(settings.focusMinutes);
  const breakDurationSeconds = minutesToSeconds(settings.breakMinutes);
  const longBreakDurationSeconds = minutesToSeconds(settings.longBreakMinutes);

  // Determine if next break should be a long break
  const isLongBreak = settings.longBreakEnabled && (stats.sessions > 0) && (stats.sessions % SESSIONS_UNTIL_LONG_BREAK === 0);
  const currentBreakDuration = isLongBreak ? longBreakDurationSeconds : breakDurationSeconds;

  const toggleGender = () => {
    setSettings((current) => ({
      ...current,
      mascotGender: current.mascotGender === "boy" ? "girl" : "boy",
    }));
  };

  const showToast = useCallback((message) => {
    clearTimeout(toastTimeoutRef.current);
    setToast(message);
    toastTimeoutRef.current = setTimeout(() => setToast(""), 3200);
  }, []);

  const sendNotification = useCallback(async (title, body) => {
    if (!settings.notificationsEnabled) {
      return;
    }

    if (desktopApi) {
      await desktopApi.notify({ title, body, silent: false });
      return;
    }

    await notifyInBrowser(title, body);
  }, [desktopApi, settings.notificationsEnabled]);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    localStorage.setItem(INTENTION_KEY, JSON.stringify(intention));
  }, [intention]);

  useEffect(() => {
    if (!desktopApi) {
      return undefined;
    }

    desktopApi.getVersion().then((version) => {
      setAppVersion(version);
    });

    desktopApi.getWindowState().then((state) => {
      if (state) {
        setWindowState(state);
      }
    });

    const unsubscribe = desktopApi.onWindowState((state) => {
      setWindowState(state);
    });

    return () => {
      unsubscribe?.();
    };
  }, [desktopApi]);

  useEffect(() => {
    if (
      !isDesktop &&
      settings.notificationsEnabled &&
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "default"
    ) {
      Notification.requestPermission().catch(() => {});
    }
  }, [isDesktop, settings.notificationsEnabled]);

  useEffect(() => {
    return () => {
      clearInterval(intervalRef.current);
      clearTimeout(toastTimeoutRef.current);
      clearTimeout(autoStartTimeoutRef.current);
    };
  }, []);

  const handleTimerEnd = useCallback(() => {
    clearInterval(intervalRef.current);
    setRunning(false);
    endTimeRef.current = null;

    const today = getTodayKey();

    if (phase === "study") {
      // Check if next break is a long break (after completing this session)
      const newSessionCount = stats.sessions + 1;
      const willBeLongBreak = settings.longBreakEnabled && (newSessionCount % SESSIONS_UNTIL_LONG_BREAK === 0);
      const nextBreakDuration = willBeLongBreak ? longBreakDurationSeconds : breakDurationSeconds;
      const breakMinutesForNotification = willBeLongBreak ? settings.longBreakMinutes : settings.breakMinutes;

      setStats((current) => ({
        focusMinutes: current.focusMinutes + settings.focusMinutes,
        sessions: current.sessions + 1,
        streak: current.streak + 1,
        dailySessions: (current.lastSessionDate === today ? current.dailySessions : 0) + 1,
        lastSessionDate: today,
      }));
      if (settings.soundEnabled) {
        playChime("break");
      }

      const breakTypeText = willBeLongBreak ? "Long break" : "Break";
      sendNotification(breakTypeText + " time", `Nice work! ${willBeLongBreak ? "You've earned a long break." : ""} Recharge for ${fmtMinutes(breakMinutesForNotification)} minutes.`);
      showToast(willBeLongBreak ? "Long break earned! You've completed 4 sessions." : "Focus block complete. Take a moment to reset.");
      setPhase("break");
      setTotal(nextBreakDuration);
      setRemaining(nextBreakDuration);

      // Auto-start break if enabled
      if (settings.autoStartBreak) {
        setTimeout(() => {
          endTimeRef.current = Date.now() + nextBreakDuration * 1000;
          setRunning(true);
        }, 2000);
      }
    } else {
      if (settings.soundEnabled) {
        playChime("study");
      }
      sendNotification("Focus time", `Break over. Jump back into your next ${fmtMinutes(settings.focusMinutes)} minute block.`);
      showToast("Break complete. Your next focus session is ready.");
      setPhase("study");
      setTotal(focusDurationSeconds);
      setRemaining(focusDurationSeconds);

      // Auto-start focus if enabled
      if (settings.autoStartFocus) {
        setTimeout(() => {
          endTimeRef.current = Date.now() + focusDurationSeconds * 1000;
          setRunning(true);
        }, 2000);
      }
    }
  }, [
    breakDurationSeconds,
    longBreakDurationSeconds,
    focusDurationSeconds,
    phase,
    sendNotification,
    settings.autoStartBreak,
    settings.autoStartFocus,
    settings.breakMinutes,
    settings.focusMinutes,
    settings.longBreakEnabled,
    settings.longBreakMinutes,
    settings.soundEnabled,
    showToast,
    stats.sessions,
  ]);

  const tick = useCallback(() => {
    if (!endTimeRef.current) return;

    const now = Date.now();
    const remainingMs = endTimeRef.current - now;
    const remainingSec = Math.ceil(remainingMs / 1000);

    if (remainingSec <= 0) {
      handleTimerEnd();
    } else {
      setRemaining(remainingSec);
    }
  }, [handleTimerEnd]);

  // Handle visibility change - sync timer when tab becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && running && endTimeRef.current) {
        tick(); // Immediately sync the timer
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [running, tick]);

  useEffect(() => {
    if (running) {
      // Use a faster interval (200ms) for more responsive updates
      intervalRef.current = setInterval(tick, 200);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, tick]);

  const toggle = useCallback(() => {
    if (!running) {
      // Starting the timer - set the end time
      endTimeRef.current = Date.now() + remaining * 1000;
    } else {
      // Pausing the timer - clear the end time
      endTimeRef.current = null;
    }
    setRunning((r) => !r);
  }, [running, remaining]);

  const reset = useCallback(() => {
    clearInterval(intervalRef.current);
    clearTimeout(autoStartTimeoutRef.current);
    setRunning(false);
    endTimeRef.current = null;
    setPhase("study");
    setRemaining(focusDurationSeconds);
    setTotal(focusDurationSeconds);
    showToast("Timer reset. Ready when you are.");
  }, [focusDurationSeconds, showToast]);

  const switchPhase = (nextPhase) => {
    if (nextPhase === phase) {
      return;
    }
    clearInterval(intervalRef.current);
    clearTimeout(autoStartTimeoutRef.current);
    setRunning(false);
    endTimeRef.current = null;
    const nextDuration = nextPhase === "study" ? focusDurationSeconds : currentBreakDuration;
    setPhase(nextPhase);
    setRemaining(nextDuration);
    setTotal(nextDuration);
  };

  const applyDurations = () => {
    const nextFocusMinutes = normalizeDuration(
      draftDurations.focusMinutes,
      settings.focusMinutes
    );
    const nextBreakMinutes = normalizeDuration(
      draftDurations.breakMinutes,
      settings.breakMinutes
    );
    const nextLongBreakMinutes = normalizeDuration(
      draftDurations.longBreakMinutes,
      settings.longBreakMinutes
    );
    const nextDailyGoal = Math.max(1, Math.min(99, Math.round(Number(draftDurations.dailyGoal)) || settings.dailyGoal));

    clearInterval(intervalRef.current);
    clearTimeout(autoStartTimeoutRef.current);
    endTimeRef.current = null;
    setRunning(false);
    setSettings((current) => ({
      ...current,
      focusMinutes: nextFocusMinutes,
      breakMinutes: nextBreakMinutes,
      longBreakMinutes: nextLongBreakMinutes,
      dailyGoal: nextDailyGoal,
    }));
    setDraftDurations({
      focusMinutes: fmtMinutes(nextFocusMinutes),
      breakMinutes: fmtMinutes(nextBreakMinutes),
      longBreakMinutes: fmtMinutes(nextLongBreakMinutes),
      dailyGoal: String(nextDailyGoal),
    });
    setPhase("study");
    setRemaining(minutesToSeconds(nextFocusMinutes));
    setTotal(minutesToSeconds(nextFocusMinutes));
    showToast(`Settings updated`);
  };

  const resetStats = () => {
    setStats({
      focusMinutes: 0,
      sessions: 0,
      streak: 0,
      dailySessions: 0,
      lastSessionDate: getTodayKey(),
    });
    showToast("Statistics reset to zero.");
  };

  const toggleSetting = (key) => {
    setSettings((current) => ({
      ...current,
      [key]: !current[key],
    }));
  };

  // Keyboard shortcuts: Space to toggle, R to reset, Escape to close settings
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Escape closes settings
      if (e.code === "Escape" && showSettings) {
        e.preventDefault();
        setShowSettings(false);
        return;
      }

      // Don't trigger shortcuts when typing in input fields
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        toggle();
      } else if (e.code === "KeyR" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        reset();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showSettings, toggle, reset]);

  const handleAlwaysOnTop = async () => {
    if (!desktopApi) {
      return;
    }

    const nextState = await desktopApi.toggleAlwaysOnTop();
    if (nextState) {
      setWindowState(nextState);
    }
  };

  const handleCompactMode = async () => {
    if (!desktopApi?.toggleCompactMode) {
      return;
    }

    const nextState = await desktopApi.toggleCompactMode();
    if (nextState) {
      setWindowState(nextState);
    }
  };

  // Update tray tooltip with timer info (desktop only)
  useEffect(() => {
    if (!desktopApi?.updateTrayTimer) return;

    const timerInfo = {
      remaining,
      phase,
      running,
      formattedTime: fmt(remaining),
    };
    desktopApi.updateTrayTimer(timerInfo);
  }, [remaining, phase, running, desktopApi]);

  const progress = remaining / total;
  const offset = CIRC * (1 - progress);
  const isStudy = phase === "study";
  const cycleIndex = stats.sessions % 4;
  const sessionsUntilCycleEnd = stats.sessions === 0 ? 4 : 4 - cycleIndex || 4;
  const dailyGoalProgress = Math.min(100, (stats.dailySessions / settings.dailyGoal) * 100);
  const dailyGoalReached = stats.dailySessions >= settings.dailyGoal;
  const isCompact = windowState.isCompactMode;

  // Compact mode: minimal timer-only UI
  if (isDesktop && isCompact) {
    return (
      <div className={`app-shell ${phase}${running ? " pulsing" : ""} desktop compact-mode`}>
        <div className="compact-titlebar">
          <div className="compact-drag-region" />
          <button
            className="compact-expand-btn"
            onClick={handleCompactMode}
            title="Expand to full view"
            type="button"
          >
            <Maximize2 size={14} />
          </button>
          <button
            className="compact-close-btn"
            onClick={() => desktopApi?.closeWindow()}
            title="Close"
            type="button"
          >
            ×
          </button>
        </div>
        <div className="compact-content">
          <div className="compact-timer-ring">
            <svg className="timer-svg" viewBox="0 0 200 200">
              <circle className="ring-track" cx="100" cy="100" r="88" />
              <circle
                className="ring-progress"
                cx="100"
                cy="100"
                r="88"
                stroke={isStudy ? "#D97252" : "#5E9C82"}
                strokeDasharray={CIRC}
                strokeDashoffset={offset}
              />
            </svg>
            <div className="compact-timer-center">
              <div className="compact-timer-digits">{fmt(remaining)}</div>
              <div className="compact-phase-indicator">
                {isStudy ? <Pencil size={10} /> : <Coffee size={10} />}
              </div>
            </div>
          </div>
          <button className={`compact-play-btn ${phase}`} onClick={toggle} type="button">
            {running ? <Pause size={20} /> : <Play size={20} />}
          </button>
        </div>
      </div>
    );
  }

  const mascotState = running ? (isStudy ? "studying" : "sleeping") : "idle";
  const companionCaption = running
    ? isStudy
      ? "Locked in with you"
      : isLongBreak
        ? "Long break — rest well"
        : "Sip something warm & stretch"
    : isStudy
      ? "Ready when you are"
      : "Break is queued up";

  return (
    <div className={`app-shell ${phase}${running ? " pulsing" : ""}${isDesktop ? " desktop" : " web"}`}>
      <DesktopTitleBar
        appVersion={appVersion}
        isAlwaysOnTop={windowState.isAlwaysOnTop}
        isDesktop={isDesktop}
        onClose={() => desktopApi?.closeWindow()}
        onMinimize={() => desktopApi?.minimizeWindow()}
        onToggleAlwaysOnTop={handleAlwaysOnTop}
        phase={phase}
      />

      <div className="desk-scroll-area">
        {toast && <div className="toast">{toast}</div>}

        <div className="desk-container">
          {/* Top Utility Bar */}
          <header className="desk-topbar">
            <div className="desk-brand">
              <div className="desk-brand-mark" aria-hidden="true">
                {isStudy ? <Pencil size={17} /> : <Coffee size={17} />}
              </div>
              <div className="desk-brand-text">
                <h1>Pomodoro Desk</h1>
                <span>
                  {fmtMinutes(settings.focusMinutes)}m focus · {fmtMinutes(settings.breakMinutes)}m break
                </span>
              </div>
            </div>

            <div className="desk-topbar-actions">
              <button
                className="icon-pill-btn icon-only"
                onClick={() => toggleSetting("soundEnabled")}
                title={settings.soundEnabled ? "Sound on" : "Sound muted"}
                aria-label={settings.soundEnabled ? "Mute sound" : "Enable sound"}
                type="button"
              >
                {settings.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              <button
                className="icon-pill-btn"
                onClick={() => setShowSettings(true)}
                title="Settings"
                type="button"
              >
                <Settings size={15} />
                <span>Settings</span>
              </button>
            </div>
          </header>

          {/* Two-Column Cozy Desk */}
          <main className="desk-grid">
            {/* Left Column: Focus Stage */}
            <section className="desk-card focus-stage-card" aria-label="Timer">
              <div className="phase-tabs" role="tablist" aria-label="Session phase">
                <button
                  className={`phase-tab${isStudy ? " active study" : ""}`}
                  onClick={() => switchPhase("study")}
                  role="tab"
                  aria-selected={isStudy}
                  type="button"
                >
                  <Pencil size={13} />
                  <span>Focus</span>
                </button>
                <button
                  className={`phase-tab${!isStudy ? " active break" : ""}`}
                  onClick={() => switchPhase("break")}
                  role="tab"
                  aria-selected={!isStudy}
                  type="button"
                >
                  <Coffee size={13} />
                  <span>{isLongBreak ? "Long Break" : "Break"}</span>
                </button>
              </div>

              <div className="timer-ring-wrap">
                <svg className="timer-svg" viewBox="0 0 200 200">
                  <circle className="ring-track" cx="100" cy="100" r="88" />
                  <circle className="ring-inner-guide" cx="100" cy="100" r="76" />
                  <circle
                    className="ring-progress"
                    cx="100"
                    cy="100"
                    r="88"
                    stroke={isStudy ? "#D97252" : "#5E9C82"}
                    strokeDasharray={CIRC}
                    strokeDashoffset={offset}
                  />
                </svg>
                <div className="timer-center">
                  <div className="timer-digits">{fmt(remaining)}</div>
                  <div className="timer-label">{isStudy ? "focus time" : "break time"}</div>
                </div>
              </div>

              <p className="timer-status-note">
                {isStudy
                  ? running
                    ? "One uninterrupted block. Stay with the page in front of you."
                    : "Set a clear intention on the desk and begin when ready."
                  : running
                    ? "Step away from the screen, stretch, and let your mind settle."
                    : "Take a quiet pause before your next focus block."}
              </p>

              <div className="btn-row">
                <button className="btn-reset" onClick={reset} title="Reset (R)" type="button">
                  <RotateCcw size={15} />
                  <span>Reset</span>
                </button>
                <button className={`btn-main ${phase}`} onClick={toggle} type="button">
                  {running ? <Pause size={17} /> : <Play size={17} />}
                  <span>
                    {running ? "Pause" : remaining === total ? "Start session" : "Resume"}
                  </span>
                </button>
              </div>

              <div className="cycle-footer">
                <div className="cycle-dots" aria-label="4-session cycle progress">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`dot${i < cycleIndex ? " done" : ""}${i === cycleIndex ? " active" : ""}`}
                    />
                  ))}
                </div>
                <span className="cycle-note">
                  {stats.sessions === 0
                    ? "4-session rhythm"
                    : `${sessionsUntilCycleEnd} left in cycle`}
                </span>
              </div>
            </section>

            {/* Right Column: Companion & Desk Panel */}
            <aside className="companion-column" aria-label="Companion and session details">
              {/* Living Companion Stage */}
              <div className="desk-card companion-card">
                <div className="companion-header">
                  <span className="companion-label">Study Buddy</span>
                  <button
                    className="gender-toggle-pill"
                    onClick={toggleGender}
                    aria-label="Switch mascot"
                    type="button"
                  >
                    <span>{settings.mascotGender === "boy" ? "Boy" : "Girl"}</span>
                    <span>↻</span>
                  </button>
                </div>

                <div className={`companion-stage ${mascotState}`}>
                  <div className="companion-lamp-glow" aria-hidden="true" />
                  <div className="companion-desk-line" aria-hidden="true" />
                  <div className="companion-prop left" aria-hidden="true">
                    <BookOpen size={18} />
                  </div>
                  <div className="companion-prop right" aria-hidden="true">
                    <Coffee size={18} />
                  </div>

                  <Mascot
                    state={mascotState}
                    gender={settings.mascotGender}
                    onToggleGender={toggleGender}
                  />

                  <div className="companion-speech">{companionCaption}</div>
                </div>
              </div>

              {/* Focus Intention Input */}
              <div className="desk-card intention-card">
                <div className="intention-header">
                  <span>Working on</span>
                  {intention.text && (
                    <button
                      className="intention-clear-btn"
                      onClick={() => setIntention({ text: "", done: false })}
                      type="button"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="intention-input-wrap">
                  <button
                    className={`intention-check-btn${intention.done ? " checked" : ""}`}
                    onClick={() =>
                      setIntention((prev) => ({ ...prev, done: !prev.done }))
                    }
                    aria-label={intention.done ? "Mark task incomplete" : "Mark task complete"}
                    type="button"
                  >
                    <Check size={13} />
                  </button>
                  <input
                    className={`intention-input${intention.done ? " done" : ""}`}
                    type="text"
                    placeholder="What are you focusing on?"
                    value={intention.text}
                    maxLength={80}
                    onChange={(e) =>
                      setIntention((prev) => ({ ...prev, text: e.target.value }))
                    }
                  />
                </div>
              </div>

              {/* Daily Goal & Stats */}
              <div className="desk-card stats-card">
                <div className="daily-goal-header">
                  <Target size={14} />
                  <span>
                    Daily Goal: {stats.dailySessions} of {settings.dailyGoal}
                  </span>
                  {dailyGoalReached && <span className="goal-reached">Reached</span>}
                </div>
                <div className="daily-goal-bar">
                  <div
                    className="daily-goal-fill"
                    style={{ width: `${dailyGoalProgress}%` }}
                  />
                </div>

                <div className="stats-grid">
                  <div className="stat-tile">
                    <div className="stat-val">
                      {stats.dailySessions}/{settings.dailyGoal}
                    </div>
                    <div className="stat-lbl">Today</div>
                  </div>
                  <div className="stat-tile">
                    <div className="stat-val">{stats.sessions}</div>
                    <div className="stat-lbl">Total</div>
                  </div>
                  <div className="stat-tile">
                    <div className="stat-val">{fmtMinutes(stats.focusMinutes)}m</div>
                    <div className="stat-lbl">Focus</div>
                  </div>
                  <div className="stat-tile">
                    <div className="stat-val">
                      {stats.streak} <Flame size={13} />
                    </div>
                    <div className="stat-lbl">Streak</div>
                  </div>
                </div>
              </div>
            </aside>
          </main>
        </div>
      </div>

      {/* Settings Panel */}
      <div className={`settings-panel ${showSettings ? "open" : ""}`}>
        <div className="settings-panel-header">
          <button
            className="settings-back-btn"
            onClick={() => setShowSettings(false)}
            aria-label="Back"
            type="button"
          >
            <ChevronLeft size={18} />
          </button>
          <h3>Settings</h3>
          <button
            className="settings-close-btn"
            onClick={() => setShowSettings(false)}
            aria-label="Close settings"
            type="button"
          >
            <X size={16} />
          </button>
        </div>

        <div className="settings-panel-content">
          {/* Duration Settings */}
          <div className="settings-section">
            <div className="settings-section-title">Timer Durations</div>
            <div className="settings-duration-grid">
              <label className="settings-duration-field">
                <span>Focus (min)</span>
                <input
                  inputMode="decimal"
                  min="0.05"
                  onChange={(event) =>
                    setDraftDurations((current) => ({
                      ...current,
                      focusMinutes: event.target.value,
                    }))
                  }
                  step="0.05"
                  type="number"
                  value={draftDurations.focusMinutes}
                />
              </label>
              <label className="settings-duration-field">
                <span>Break (min)</span>
                <input
                  inputMode="decimal"
                  min="0.05"
                  onChange={(event) =>
                    setDraftDurations((current) => ({
                      ...current,
                      breakMinutes: event.target.value,
                    }))
                  }
                  step="0.05"
                  type="number"
                  value={draftDurations.breakMinutes}
                />
              </label>
              <label className="settings-duration-field">
                <span>Long Break (min)</span>
                <input
                  inputMode="decimal"
                  min="0.05"
                  onChange={(event) =>
                    setDraftDurations((current) => ({
                      ...current,
                      longBreakMinutes: event.target.value,
                    }))
                  }
                  step="0.05"
                  type="number"
                  value={draftDurations.longBreakMinutes}
                />
              </label>
              <label className="settings-duration-field">
                <span>Daily Goal</span>
                <input
                  inputMode="numeric"
                  min="1"
                  max="99"
                  onChange={(event) =>
                    setDraftDurations((current) => ({
                      ...current,
                      dailyGoal: event.target.value,
                    }))
                  }
                  step="1"
                  type="number"
                  value={draftDurations.dailyGoal}
                />
              </label>
            </div>
            <button className="settings-apply-btn" onClick={applyDurations} type="button">
              Apply Changes
            </button>
          </div>

          {/* Toggle Settings */}
          <div className="settings-section">
            <div className="settings-section-title">Preferences</div>
            <div className="settings-toggle-list">
              <button
                className={`settings-toggle-item${settings.soundEnabled ? " active" : ""}`}
                onClick={() => toggleSetting("soundEnabled")}
                type="button"
              >
                <div className="settings-toggle-icon">
                  {settings.soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
                </div>
                <div className="settings-toggle-text">
                  <strong>Sound</strong>
                  <span>Play chime when sessions end</span>
                </div>
                <div className={`settings-toggle-switch${settings.soundEnabled ? " on" : ""}`} />
              </button>

              <button
                className={`settings-toggle-item${settings.notificationsEnabled ? " active" : ""}`}
                onClick={() => toggleSetting("notificationsEnabled")}
                type="button"
              >
                <div className="settings-toggle-icon">
                  {settings.notificationsEnabled ? <BellRing size={17} /> : <BellOff size={17} />}
                </div>
                <div className="settings-toggle-text">
                  <strong>Notifications</strong>
                  <span>Show alerts when sessions end</span>
                </div>
                <div className={`settings-toggle-switch${settings.notificationsEnabled ? " on" : ""}`} />
              </button>

              <button
                className={`settings-toggle-item${settings.autoStartBreak ? " active" : ""}`}
                onClick={() => toggleSetting("autoStartBreak")}
                type="button"
              >
                <div className="settings-toggle-icon">
                  <Zap size={17} />
                </div>
                <div className="settings-toggle-text">
                  <strong>Auto-start Break</strong>
                  <span>Automatically begin break after focus</span>
                </div>
                <div className={`settings-toggle-switch${settings.autoStartBreak ? " on" : ""}`} />
              </button>

              <button
                className={`settings-toggle-item${settings.autoStartFocus ? " active" : ""}`}
                onClick={() => toggleSetting("autoStartFocus")}
                type="button"
              >
                <div className="settings-toggle-icon">
                  <Play size={17} />
                </div>
                <div className="settings-toggle-text">
                  <strong>Auto-start Focus</strong>
                  <span>Automatically begin focus after break</span>
                </div>
                <div className={`settings-toggle-switch${settings.autoStartFocus ? " on" : ""}`} />
              </button>

              <button
                className={`settings-toggle-item${settings.longBreakEnabled ? " active" : ""}`}
                onClick={() => toggleSetting("longBreakEnabled")}
                type="button"
              >
                <div className="settings-toggle-icon">
                  <Coffee size={17} />
                </div>
                <div className="settings-toggle-text">
                  <strong>Long Breaks</strong>
                  <span>
                    {settings.longBreakEnabled
                      ? `${fmtMinutes(settings.longBreakMinutes)}m every 4 sessions`
                      : "Disabled"}
                  </span>
                </div>
                <div className={`settings-toggle-switch${settings.longBreakEnabled ? " on" : ""}`} />
              </button>

              {isDesktop && (
                <>
                  <button
                    className={`settings-toggle-item${windowState.isAlwaysOnTop ? " active" : ""}`}
                    onClick={handleAlwaysOnTop}
                    type="button"
                  >
                    <div className="settings-toggle-icon">
                      <MonitorUp size={17} />
                    </div>
                    <div className="settings-toggle-text">
                      <strong>Always on Top</strong>
                      <span>
                        {windowState.isAlwaysOnTop
                          ? "Window pinned above others"
                          : "Keep window floating"}
                      </span>
                    </div>
                    <div
                      className={`settings-toggle-switch${windowState.isAlwaysOnTop ? " on" : ""}`}
                    />
                  </button>

                  <button
                    className="settings-toggle-item"
                    onClick={handleCompactMode}
                    type="button"
                  >
                    <div className="settings-toggle-icon">
                      <Minimize2 size={17} />
                    </div>
                    <div className="settings-toggle-text">
                      <strong>Mini Mode</strong>
                      <span>Shrink to timer only</span>
                    </div>
                    <div className="settings-toggle-arrow">→</div>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Mascot */}
          <div className="settings-section">
            <div className="settings-section-title">Appearance</div>
            <div className="settings-toggle-list">
              <button
                className="settings-toggle-item"
                onClick={toggleGender}
                type="button"
              >
                <div className="settings-toggle-icon">
                  <Pencil size={17} />
                </div>
                <div className="settings-toggle-text">
                  <strong>Mascot</strong>
                  <span>Currently: {settings.mascotGender === "boy" ? "Boy" : "Girl"}</span>
                </div>
                <div className="settings-toggle-arrow">Switch</div>
              </button>
            </div>
          </div>

          {/* Reset Stats */}
          <div className="settings-section">
            <div className="settings-section-title">Data</div>
            <button className="settings-danger-btn" onClick={resetStats} type="button">
              <Trash2 size={15} />
              <span>Reset All Statistics</span>
            </button>
          </div>
        </div>
      </div>

      {/* Settings Overlay */}
      {showSettings && (
        <div className="settings-overlay" onClick={() => setShowSettings(false)} />
      )}
    </div>
  );
}
