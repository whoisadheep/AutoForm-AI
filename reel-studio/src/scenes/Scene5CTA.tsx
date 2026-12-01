import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "../theme";
import {
  Entrance,
  SafeContainer,
  SceneExit,
} from "../components/MotionPrimitives";

export const Scene5CTA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Typewriter for "LINK" between frames 22..44
  const linkText = "LINK";
  const charsTyped = Math.floor(
    interpolate(frame, [22, 42], [0, linkText.length], {
      easing: theme.ease.out,
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );

  // Send button tap at frame 52
  const isSent = frame >= 54;
  const sentP = spring({
    frame: frame - 54,
    fps,
    config: theme.spring.bouncy,
  });

  // Follow button animation at frame 108
  const isFollowing = frame >= 108;
  const followP = spring({
    frame: frame - 108,
    fps,
    config: theme.spring.bouncy,
  });

  const breathe = 1 + Math.sin(frame / 20) * 0.015;

  return (
    <SceneExit exitFrames={10}>
      <SafeContainer style={{ justifyContent: "center", gap: 34 }}>
        {/* Header */}
        <Entrance delay={0} distance={28}>
          <div
            style={{
              fontFamily: theme.fonts.display,
              fontSize: 54,
              fontWeight: 700,
              lineHeight: 1.15,
              color: theme.colors.text,
              textAlign: "center",
              letterSpacing: "-0.02em",
            }}
          >
            Want to try{" "}
            <span style={{ color: theme.colors.accent }}>AutoForm AI</span>?
          </div>
        </Entrance>

        {/* Step 1: Comment "LINK" UI */}
        <Entrance delay={6} distance={34} style={{ width: "100%" }}>
          <div
            style={{
              background: theme.colors.surface,
              border: `1px solid ${theme.colors.surfaceBorder}`,
              borderRadius: 32,
              padding: "28px 30px",
              display: "flex",
              flexDirection: "column",
              gap: 20,
              boxShadow: "0 30px 70px -20px rgba(0,0,0,0.65)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span
                style={{
                  fontFamily: theme.fonts.mono,
                  fontSize: 22,
                  fontWeight: 700,
                  color: theme.colors.accent,
                  letterSpacing: "0.06em",
                }}
              >
                STEP 1 • COMMENT BELOW
              </span>
              <span
                style={{
                  fontFamily: theme.fonts.body,
                  fontSize: 22,
                  color: theme.colors.textDim,
                }}
              >
                Instant Auto-DM
              </span>
            </div>

            {/* Comment input bar */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                background: "rgba(9, 9, 15, 0.8)",
                border: `1.5px solid ${
                  charsTyped > 0
                    ? theme.colors.primary
                    : "rgba(255,255,255,0.12)"
                }`,
                borderRadius: 999,
                padding: "16px 18px 16px 28px",
                boxShadow:
                  charsTyped > 0 && !isSent
                    ? `0 0 40px ${theme.colors.glow}`
                    : "none",
              }}
            >
              <span
                style={{
                  fontFamily: theme.fonts.display,
                  fontSize: 34,
                  fontWeight: 700,
                  color:
                    charsTyped > 0
                      ? theme.colors.text
                      : "rgba(148,163,184,0.45)",
                  letterSpacing: "0.04em",
                }}
              >
                {charsTyped > 0
                  ? linkText.slice(0, charsTyped)
                  : "Add a comment..."}
              </span>

              <div
                style={{
                  padding: "12px 26px",
                  borderRadius: 999,
                  background: theme.colors.primary,
                  fontFamily: theme.fonts.display,
                  fontSize: 24,
                  fontWeight: 700,
                  color: "#FFFFFF",
                  transform: `scale(${
                    frame >= 50 && frame <= 55 ? 0.9 : 1
                  })`,
                }}
              >
                {isSent ? "Sent ✓" : "Post"}
              </div>
            </div>

            {/* DM Confirmation pill */}
            {isSent && (
              <div
                style={{
                  opacity: sentP,
                  transform: `translateY(${interpolate(sentP, [0, 1], [16, 0])}px)`,
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  padding: "14px 20px",
                  borderRadius: 18,
                  background: "rgba(16, 185, 129, 0.14)",
                  border: "1px solid rgba(16, 185, 129, 0.35)",
                }}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
                    stroke={theme.colors.success}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span
                  style={{
                    fontFamily: theme.fonts.body,
                    fontSize: 25,
                    fontWeight: 600,
                    color: theme.colors.success,
                  }}
                >
                  Extension Link sent to your DM!
                </span>
              </div>
            )}
          </div>
        </Entrance>

        {/* Step 2: Follow First Reminder */}
        <Entrance delay={72} distance={34} style={{ width: "100%" }}>
          <div
            style={{
              background: theme.colors.surface,
              border: `1px solid ${
                isFollowing
                  ? "rgba(16, 185, 129, 0.45)"
                  : theme.colors.surfaceBorder
              }`,
              borderRadius: 32,
              padding: "26px 30px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 20,
              transform: `scale(${breathe})`,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span
                style={{
                  fontFamily: theme.fonts.mono,
                  fontSize: 21,
                  fontWeight: 700,
                  color: theme.colors.rose,
                  letterSpacing: "0.06em",
                }}
              >
                IMPORTANT
              </span>
              <span
                style={{
                  fontFamily: theme.fonts.display,
                  fontSize: 32,
                  fontWeight: 700,
                  color: theme.colors.text,
                }}
              >
                Follow before DM!
              </span>
            </div>

            <div
              style={{
                padding: "16px 34px",
                borderRadius: 999,
                background: isFollowing
                  ? "rgba(16, 185, 129, 0.18)"
                  : theme.colors.primary,
                border: isFollowing
                  ? "1.5px solid rgba(16, 185, 129, 0.5)"
                  : "none",
                fontFamily: theme.fonts.display,
                fontSize: 28,
                fontWeight: 700,
                color: isFollowing ? theme.colors.success : "#FFFFFF",
                transform: `scale(${
                  isFollowing ? interpolate(followP, [0, 1], [0.88, 1]) : 1
                })`,
                boxShadow: !isFollowing
                  ? `0 0 45px ${theme.colors.glow}`
                  : "none",
              }}
            >
              {isFollowing ? "Following ✓" : "+ Follow"}
            </div>
          </div>
        </Entrance>
      </SafeContainer>
    </SceneExit>
  );
};
