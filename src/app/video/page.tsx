"use client";

import { useState, useRef, useEffect } from "react";
import { C } from "@/lib/slideshow-types";

/* WHY: Dedicated full-screen video page for the holiday party speech.
   Navigate screens to uncscares.org/video, tap to play, then go back
   to /leader or /sync when done. No integration with slideshow rotation. */

export default function VideoPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);

  const [paused, setPaused] = useState(false);

  function handlePlay() {
    if (videoRef.current) {
      videoRef.current.play();
      setStarted(true);
      setPaused(false);
    }
  }

  function togglePause() {
    if (!videoRef.current || !started || ended) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setPaused(false);
    } else {
      videoRef.current.pause();
      setPaused(true);
    }
  }

  /* WHY: Keyboard controls — spacebar to play/pause, left/right to seek 5s */
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === " ") {
        e.preventDefault();
        if (!started) handlePlay();
        else togglePause();
      }
      if (e.key === "ArrowLeft" && videoRef.current) {
        videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 5);
      }
      if (e.key === "ArrowRight" && videoRef.current) {
        videoRef.current.currentTime = Math.min(videoRef.current.duration, videoRef.current.currentTime + 5);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  return (
    <div
      className="fixed inset-0 flex items-center justify-center overflow-hidden"
      style={{ background: C.midnightNavy, cursor: started && !ended ? "none" : "pointer" }}
    >
      <video
        ref={videoRef}
        src="/video/speech.mp4"
        className="w-full h-full object-contain"
        playsInline
        onEnded={() => { setEnded(true); setPaused(false); }}
        onClick={() => {
          if (!started) handlePlay();
          else if (!ended) togglePause();
        }}
      />

      {/* Play overlay — shown before video starts */}
      {!started && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-8 z-10"
          onClick={handlePlay}
        >
          {/* Play button */}
          <div
            className="w-24 h-24 rounded-full flex items-center justify-center"
            style={{
              background: "rgba(255,255,255,0.15)",
              backdropFilter: "blur(8px)",
              border: "2px solid rgba(255,255,255,0.3)",
            }}
          >
            <svg width="40" height="40" viewBox="0 0 24 24" fill="white">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          <p
            className="uppercase tracking-[0.4em] font-medium"
            style={{ color: "rgba(255,255,255,0.5)", fontFamily: "var(--font-montserrat)", fontSize: "12px" }}
          >
            Tap to Play
          </p>
        </div>
      )}

      {/* Replay overlay — shown after video ends */}
      {ended && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-8 z-10"
          onClick={() => {
            if (videoRef.current) {
              videoRef.current.currentTime = 0;
              videoRef.current.play();
              setEnded(false);
            }
          }}
        >
          <div
            className="w-24 h-24 rounded-full flex items-center justify-center"
            style={{
              background: "rgba(255,255,255,0.15)",
              backdropFilter: "blur(8px)",
              border: "2px solid rgba(255,255,255,0.3)",
            }}
          >
            <svg width="36" height="36" viewBox="0 0 24 24" fill="white">
              <path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" />
            </svg>
          </div>
          <p
            className="uppercase tracking-[0.4em] font-medium"
            style={{ color: "rgba(255,255,255,0.5)", fontFamily: "var(--font-montserrat)", fontSize: "12px" }}
          >
            Tap to Replay
          </p>
        </div>
      )}
    </div>
  );
}
