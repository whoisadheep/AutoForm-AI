import React from "react";
import {
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { theme } from "../theme";
import {
  Entrance,
  SafeContainer,
  SceneExit,
} from "../components/MotionPrimitives";

export const Scene3DemoAndModes: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // Subtle Ken Burns zoom on the real screen recording + crop outer black border
  const demoZoom = interpolate(frame, [0, durationInFrames], [1.07, 1.11], {
    easing: theme.ease.inOut,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Live timer ticking during the demo
  const timerVal = interpolate(frame, [10, 140], [0, 2.4], {
    easing: theme.ease.out,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const modes = [
    { title: "Long Surveys", sub: "50+ fields in seconds" },
    { title: "Internship Forms", sub: "Auto-tailored answers" },
    { title: "Practice Quizzes", sub: "Instant MCQ reasoning" },
  ];

  return (
    <SceneExit exitFrames={10}>
      <SafeContainer style={{ justifyContent: "center", gap: 28 }}>
        {/* Top headline */}
        <Entrance delay={0} distance={26}>
          <div
            style={{
              fontFamily: theme.fonts.display,
              fontSize: 48,
              fontWeight: 700,
              color: theme.colors.text,
              textAlign: "center",
              letterSpacing: "-0.02em",
            }}
          >
            Just{" "}
            <span style={{ color: theme.colors.accent }}>One Click</span> &
            Done
          </div>
        </Entrance>

        {/* Real Screen Recording Glass Card */}
        <Entrance delay={4} distance={36} style={{ width: "100%" }}>
          <div
            style={{
              position: "relative",
              background: theme.colors.surface,
              border: `1.5px solid rgba(124, 58, 237, 0.45)`,
              borderRadius: 30,
              overflow: "hidden",
              boxShadow: `0 36px 80px -22px rgba(0,0,0,0.75), 0 0 55px ${theme.colors.glow}`,
            }}
          >
            {/* Compact Header Bar */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "16px 24px",
                background: "rgba(12, 12, 20, 0.95)",
                borderBottom: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Img
                  src={staticFile("logo.png")}
                  style={{ width: 32, height: 32, borderRadius: 8 }}
                />
                <span
                  style={{
                    fontFamily: theme.fonts.mono,
                    fontSize: 20,
                    fontWeight: 700,
                    color: theme.colors.accent,
                    letterSpacing: "0.05em",
                  }}
                >
                  LIVE DEMO • AUTOFORM AI
                </span>
              </div>

              <div
                style={{
                  padding: "6px 14px",
                  borderRadius: 999,
                  background: "rgba(16, 185, 129, 0.16)",
                  border: "1px solid rgba(16, 185, 129, 0.4)",
                  fontFamily: theme.fonts.mono,
                  fontSize: 20,
                  fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                  color: theme.colors.success,
                }}
              >
                {timerVal.toFixed(1)}s
              </div>
            </div>

            {/* Real Demo Video (starts at 6s to skip recorder bar, 3.1x speed covers full fill) */}
            <div
              style={{
                width: "100%",
                aspectRatio: "16 / 9.2",
                overflow: "hidden",
                background: "#0B0B14",
                position: "relative",
              }}
            >
              <OffthreadVideo
                src={staticFile("autoform_demo.mp4")}
                startFrom={Math.round(6 * fps)}
                playbackRate={3.1}
                muted
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  transform: `scale(${demoZoom})`,
                }}
              />
            </div>
          </div>
        </Entrance>

        {/* Staggered 3 Use-Case Pills (frames 130+) */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 14,
            width: "100%",
          }}
        >
          {modes.map((m, idx) => {
            const delay = 132 + idx * 14;
            const p = spring({
              frame: frame - delay,
              fps,
              config: theme.spring.snappy,
            });
            return (
              <div
                key={m.title}
                style={{
                  opacity: interpolate(p, [0, 1], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                  transform: `translateY(${interpolate(p, [0, 1], [28, 0], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  })}px) scale(${interpolate(p, [0, 1], [0.94, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  })})`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "18px 26px",
                  borderRadius: 22,
                  background: theme.colors.surface,
                  border: "1px solid rgba(255,255,255,0.09)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: "50%",
                      background: theme.colors.accent,
                      boxShadow: `0 0 18px ${theme.colors.cyanGlow}`,
                    }}
                  />
                  <span
                    style={{
                      fontFamily: theme.fonts.display,
                      fontSize: 30,
                      fontWeight: 700,
                      color: theme.colors.text,
                    }}
                  >
                    {m.title}
                  </span>
                </div>
                <span
                  style={{
                    fontFamily: theme.fonts.body,
                    fontSize: 23,
                    fontWeight: 500,
                    color: theme.colors.success,
                  }}
                >
                  {m.sub} ✓
                </span>
              </div>
            );
          })}
        </div>
      </SafeContainer>
    </SceneExit>
  );
};
