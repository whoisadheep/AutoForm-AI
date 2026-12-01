import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "../theme";
import {
  Entrance,
  SafeContainer,
  SceneExit,
} from "../components/MotionPrimitives";

export const Scene4NoPanic: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Frames 0..42: 11:58 PM panic; Frame 42: Snap to SUBMITTED 11:42 PM
  const isCalm = frame >= 42;
  const flipP = spring({
    frame: frame - 42,
    fps,
    config: theme.spring.bouncy,
  });

  // Subtle panic shake before frame 40
  const shakeX =
    frame < 40 ? Math.sin(frame * 1.9) * interpolate(frame, [10, 40], [0, 5], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) : 0;

  return (
    <SceneExit exitFrames={10}>
      <SafeContainer style={{ justifyContent: "center", gap: 36 }}>
        <Entrance delay={0} distance={28}>
          <div
            style={{
              padding: "12px 26px",
              borderRadius: 999,
              background: isCalm
                ? "rgba(16, 185, 129, 0.14)"
                : "rgba(251, 113, 133, 0.14)",
              border: `1px solid ${
                isCalm
                  ? "rgba(16, 185, 129, 0.4)"
                  : "rgba(251, 113, 133, 0.45)"
              }`,
              fontFamily: theme.fonts.mono,
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: "0.06em",
              color: isCalm ? theme.colors.success : theme.colors.rose,
            }}
          >
            {isCalm ? "SUBMITTED EARLY ✓" : "DEADLINE: 11:59 PM"}
          </div>
        </Entrance>

        {/* Huge Clock */}
        <Entrance delay={4} distance={36}>
          <div
            style={{
              transform: `translateX(${shakeX}px) scale(${
                isCalm ? interpolate(flipP, [0, 1], [0.88, 1]) : 1
              })`,
              fontFamily: theme.fonts.mono,
              fontSize: 122,
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
              letterSpacing: "-0.04em",
              color: isCalm ? theme.colors.success : theme.colors.rose,
              textShadow: isCalm
                ? "0 0 60px rgba(16, 185, 129, 0.4)"
                : `0 0 60px ${theme.colors.roseGlow}`,
              textAlign: "center",
            }}
          >
            {isCalm ? "11:42 PM" : "11:58 PM"}
          </div>
        </Entrance>

        {/* Headline */}
        <Entrance delay={12} distance={28}>
          <div
            style={{
              fontFamily: theme.fonts.display,
              fontSize: 56,
              fontWeight: 700,
              lineHeight: 1.15,
              color: theme.colors.text,
              textAlign: "center",
            }}
          >
            {isCalm ? (
              <>
                No More{" "}
                <span style={{ color: theme.colors.success }}>
                  Deadline Panic
                </span>
              </>
            ) : (
              <>
                11:59 PM{" "}
                <span style={{ color: theme.colors.rose }}>Panic?</span>
              </>
            )}
          </div>
        </Entrance>

        {/* Calm confirmation card */}
        {isCalm && (
          <div
            style={{
              opacity: flipP,
              transform: `translateY(${interpolate(flipP, [0, 1], [24, 0])}px) scale(${interpolate(
                flipP,
                [0, 1],
                [0.92, 1]
              )})`,
              padding: "20px 32px",
              borderRadius: 24,
              background: theme.colors.surface,
              border: "1px solid rgba(16, 185, 129, 0.35)",
              fontFamily: theme.fonts.body,
              fontSize: 28,
              fontWeight: 600,
              color: theme.colors.text,
              textAlign: "center",
            }}
          >
            Response recorded • Zero stress
          </div>
        )}
      </SafeContainer>
    </SceneExit>
  );
};
