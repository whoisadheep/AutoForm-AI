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
  WordReveal,
} from "../components/MotionPrimitives";

export const Scene6LoopOutro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const logoScale = spring({
    frame: frame - 4,
    fps,
    config: theme.spring.bouncy,
  });
  const breathe = 1 + Math.sin(frame / 20) * 0.02;

  // Gentle fade in the last 8 frames so loop into Scene 1 feels seamless
  const loopOpacity = interpolate(
    frame,
    [durationInFrames - 8, durationInFrames - 1],
    [1, 0.85],
    {
      easing: theme.ease.in,
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  return (
    <SafeContainer style={{ opacity: loopOpacity, gap: 36 }}>
      <div
        style={{
          width: 136,
          height: 136,
          borderRadius: 36,
          background: "rgba(124, 58, 237, 0.16)",
          border: `1.5px solid ${theme.colors.primary}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transform: `scale(${logoScale * breathe})`,
          boxShadow: `0 0 65px ${theme.colors.glow}`,
        }}
      >
        <Img
          src={staticFile("logo.png")}
          style={{ width: 96, height: 96, objectFit: "contain" }}
        />
      </div>

      <WordReveal
        text="Aur main itna chill isliye reh paati hu..."
        delay={10}
        per={4}
        highlightWords={["chill"]}
        highlightColor={theme.colors.accent}
        style={{
          fontFamily: theme.fonts.display,
          fontSize: 66,
          fontWeight: 700,
          lineHeight: 1.12,
          letterSpacing: "-0.025em",
          color: theme.colors.text,
          textAlign: "center",
        }}
      />

      <Entrance delay={36} distance={20}>
        <div
          style={{
            padding: "14px 28px",
            borderRadius: 999,
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.1)",
            fontFamily: theme.fonts.mono,
            fontSize: 22,
            fontWeight: 600,
            color: theme.colors.textDim,
            letterSpacing: "0.06em",
          }}
        >
          AUTOFORM AI • ZERO DEADLINE STRESS
        </div>
      </Entrance>
    </SafeContainer>
  );
};
