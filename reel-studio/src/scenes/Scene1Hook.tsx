import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "../theme";
import {
  Entrance,
  SafeContainer,
  SceneExit,
  WordReveal,
} from "../components/MotionPrimitives";

export const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const heartScale = spring({
    frame: frame - 4,
    fps,
    config: theme.spring.bouncy,
  });
  const breathe = 1 + Math.sin(frame / 18) * 0.025;
  const rays = 12;

  return (
    <SceneExit exitFrames={10}>
      <SafeContainer>
        {/* Top POV badge */}
        <Entrance delay={0} distance={24}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              padding: "12px 24px",
              borderRadius: 999,
              background: "rgba(251, 113, 133, 0.12)",
              border: "1px solid rgba(251, 113, 133, 0.35)",
              marginBottom: 42,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                fill={theme.colors.rose}
              />
            </svg>
            <span
              style={{
                fontFamily: theme.fonts.mono,
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: "0.08em",
                color: theme.colors.rose,
              }}
            >
              POV: ENGINEERING BOYFRIEND
            </span>
          </div>
        </Entrance>

        {/* Hero radial heart mark */}
        <div
          style={{
            position: "relative",
            width: 170,
            height: 170,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 44,
            transform: `scale(${heartScale * breathe})`,
          }}
        >
          {Array.from({ length: rays }).map((_, i) => {
            const p = spring({
              frame: frame - 6 - i * 1.1,
              fps,
              config: theme.spring.snappy,
            });
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  width: 6,
                  height: 30 * Math.max(0, p),
                  borderRadius: 6,
                  background: theme.colors.rose,
                  opacity: 0.75 * p,
                  transformOrigin: "50% 0%",
                  transform: `translateX(-50%) rotate(${
                    (360 / rays) * i
                  }deg) translateY(58px)`,
                }}
              />
            );
          })}
          <div
            style={{
              width: 108,
              height: 108,
              borderRadius: 32,
              background: "rgba(251, 113, 133, 0.16)",
              border: "1px solid rgba(251, 113, 133, 0.4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: `0 0 60px ${theme.colors.roseGlow}`,
            }}
          >
            <svg width="56" height="56" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                fill={theme.colors.rose}
              />
            </svg>
          </div>
        </div>

        {/* Hero Headline */}
        <WordReveal
          text="Kyunki my boyfriend is too loving"
          delay={6}
          per={3}
          highlightWords={["too", "loving"]}
          highlightColor={theme.colors.rose}
          style={{
            fontFamily: theme.fonts.display,
            fontSize: 82,
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: "-0.03em",
            color: theme.colors.text,
            textAlign: "center",
          }}
        />

        {/* Subtle subtitle */}
        <Entrance delay={26} distance={20}>
          <div
            style={{
              marginTop: 28,
              fontFamily: theme.fonts.body,
              fontSize: 30,
              fontWeight: 500,
              color: theme.colors.textDim,
              textAlign: "center",
              opacity: interpolate(frame, [26, 40], [0, 1], {
                easing: theme.ease.out,
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            Wait till you see what he built for me
          </div>
        </Entrance>
      </SafeContainer>
    </SceneExit>
  );
};
