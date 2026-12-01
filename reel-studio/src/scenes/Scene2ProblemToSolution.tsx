import React from "react";
import {
  Img,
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

export const Scene2ProblemToSolution: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Phase 1 (0..58): Girlfriend complains in chat
  // Phase 2 (58..120): Boyfriend builds AutoForm AI
  const phase2Progress = spring({
    frame: frame - 56,
    fps,
    config: theme.spring.smooth,
  });

  const chatShiftY = interpolate(phase2Progress, [0, 1], [0, -28], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const logoZoom = interpolate(frame, [56, 120], [1, 1.08], {
    easing: theme.ease.inOut,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const float = Math.sin(frame / 24) * 4;

  return (
    <SceneExit exitFrames={10}>
      <SafeContainer style={{ justifyContent: "center", gap: 34 }}>
        {/* Chat bubble */}
        <Entrance
          delay={2}
          distance={40}
          style={{
            width: "100%",
            transform: `translateY(${chatShiftY}px)`,
          }}
        >
          <div
            style={{
              background: theme.colors.surface,
              border: `1px solid ${theme.colors.surfaceBorder}`,
              borderRadius: 32,
              padding: "30px 34px",
              boxShadow: "0 30px 70px -20px rgba(0,0,0,0.65)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: 16,
              }}
            >
              <div
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: "50%",
                  background: theme.colors.rose,
                }}
              />
              <span
                style={{
                  fontFamily: theme.fonts.mono,
                  fontSize: 22,
                  fontWeight: 600,
                  color: theme.colors.textDim,
                }}
              >
                HER • 11:40 PM
              </span>
            </div>

            <div
              style={{
                fontFamily: theme.fonts.display,
                fontSize: 40,
                fontWeight: 700,
                lineHeight: 1.24,
                color: theme.colors.text,
              }}
            >
              "College ke{" "}
              <span style={{ color: theme.colors.rose }}>
                forms aur quizzes
              </span>{" "}
              se pak gayi hu..."
            </div>
          </div>
        </Entrance>

        {/* Staggered annoying tasks (visible early, fades softly as solution enters) */}
        <div
          style={{
            display: "flex",
            gap: 16,
            width: "100%",
            justifyContent: "center",
            opacity: interpolate(frame, [52, 66], [1, 0.35], {
              easing: theme.ease.out,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {["Google Forms", "MCQ Quizzes", "50+ Fields"].map((tag, i) => {
            const p = spring({
              frame: frame - 14 - i * 4,
              fps,
              config: theme.spring.snappy,
            });
            return (
              <div
                key={tag}
                style={{
                  opacity: p,
                  transform: `translateY(${interpolate(p, [0, 1], [20, 0])}px) scale(${interpolate(
                    p,
                    [0, 1],
                    [0.9, 1]
                  )})`,
                  padding: "12px 22px",
                  borderRadius: 16,
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  fontFamily: theme.fonts.body,
                  fontSize: 24,
                  fontWeight: 600,
                  color: theme.colors.textDim,
                }}
              >
                {tag}
              </div>
            );
          })}
        </div>

        {/* Phase 2: Boyfriend's Solution Card */}
        <div
          style={{
            width: "100%",
            opacity: interpolate(phase2Progress, [0, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            transform: `translateY(${interpolate(phase2Progress, [0, 1], [56, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }) + float}px) scale(${interpolate(phase2Progress, [0, 1], [0.9, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })})`,
          }}
        >
          <div
            style={{
              background:
                "linear-gradient(145deg, rgba(124, 58, 237, 0.22), rgba(18, 18, 28, 0.96))",
              border: `1.5px solid ${theme.colors.primary}`,
              borderRadius: 36,
              padding: "36px 36px",
              display: "flex",
              alignItems: "center",
              gap: 28,
              boxShadow: `0 0 65px ${theme.colors.glow}`,
            }}
          >
            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: 28,
                overflow: "hidden",
                flexShrink: 0,
                background: "#0B0B14",
                border: "1px solid rgba(255,255,255,0.14)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Img
                src={staticFile("logo.png")}
                style={{
                  width: 96,
                  height: 96,
                  objectFit: "contain",
                  transform: `scale(${logoZoom})`,
                }}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <span
                style={{
                  fontFamily: theme.fonts.mono,
                  fontSize: 21,
                  fontWeight: 700,
                  color: theme.colors.accent,
                  letterSpacing: "0.06em",
                }}
              >
                SO HE BUILT THIS EXTENSION
              </span>
              <span
                style={{
                  fontFamily: theme.fonts.display,
                  fontSize: 54,
                  fontWeight: 700,
                  letterSpacing: "-0.02em",
                  color: theme.colors.text,
                  lineHeight: 1.05,
                }}
              >
                AutoForm AI
              </span>
              <span
                style={{
                  fontFamily: theme.fonts.body,
                  fontSize: 25,
                  color: theme.colors.textDim,
                  fontWeight: 500,
                }}
              >
                Chrome • Edge • Firefox
              </span>
            </div>
          </div>
        </div>
      </SafeContainer>
    </SceneExit>
  );
};
