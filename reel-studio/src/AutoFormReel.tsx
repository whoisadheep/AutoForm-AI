import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { slide } from "@remotion/transitions/slide";
import {
  BgMesh,
  Grade,
  Grain,
  Vignette,
} from "./components/MotionPrimitives";
import { Scene1Hook } from "./scenes/Scene1Hook";
import { Scene2ProblemToSolution } from "./scenes/Scene2ProblemToSolution";
import { Scene3DemoAndModes } from "./scenes/Scene3DemoAndModes";
import { Scene4NoPanic } from "./scenes/Scene4NoPanic";
import { Scene5CTA } from "./scenes/Scene5CTA";
import { Scene6LoopOutro } from "./scenes/Scene6LoopOutro";

const SFX_EVENTS: Array<{ frame: number; file: string; volume: number }> = [
  { frame: 2, file: "sfx/thump.wav", volume: 0.5 },
  { frame: 60, file: "sfx/whoosh.wav", volume: 0.4 },
  { frame: 116, file: "sfx/pop.wav", volume: 0.5 },
  { frame: 180, file: "sfx/whoosh.wav", volume: 0.4 },
  { frame: 218, file: "sfx/click.wav", volume: 0.6 },
  { frame: 232, file: "sfx/pop.wav", volume: 0.35 },
  { frame: 256, file: "sfx/pop.wav", volume: 0.35 },
  { frame: 280, file: "sfx/pop.wav", volume: 0.4 },
  { frame: 312, file: "sfx/pop.wav", volume: 0.38 },
  { frame: 326, file: "sfx/pop.wav", volume: 0.38 },
  { frame: 340, file: "sfx/pop.wav", volume: 0.42 },
  { frame: 425, file: "sfx/whoosh.wav", volume: 0.4 },
  { frame: 467, file: "sfx/chime.wav", volume: 0.55 },
  { frame: 530, file: "sfx/whoosh.wav", volume: 0.4 },
  { frame: 582, file: "sfx/click.wav", volume: 0.55 },
  { frame: 638, file: "sfx/pop.wav", volume: 0.5 },
  { frame: 725, file: "sfx/whoosh.wav", volume: 0.4 },
];

export const AutoFormReel: React.FC = () => {
  return (
    <AbsoluteFill>
      {/* Layer 1: Animated gradient mesh background */}
      <BgMesh />

      {/* Layer 2 & 3: Staged scenes with smooth transitions */}
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={72}>
          <Scene1Hook />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-bottom" })}
          timing={linearTiming({ durationInFrames: 10 })}
        />

        <TransitionSeries.Sequence durationInFrames={130}>
          <Scene2ProblemToSolution />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: 10 })}
        />

        <TransitionSeries.Sequence durationInFrames={255}>
          <Scene3DemoAndModes />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-bottom" })}
          timing={linearTiming({ durationInFrames: 10 })}
        />

        <TransitionSeries.Sequence durationInFrames={115}>
          <Scene4NoPanic />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: 10 })}
        />

        <TransitionSeries.Sequence durationInFrames={205}>
          <Scene5CTA />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-bottom" })}
          timing={linearTiming({ durationInFrames: 10 })}
        />

        <TransitionSeries.Sequence durationInFrames={113}>
          <Scene6LoopOutro />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      {/* Layer 4: Color grade */}
      <Grade />

      {/* Layer 5: Film grain + vignette */}
      <Grain />
      <Vignette />

      {/* Subtle SFX track */}
      {SFX_EVENTS.map((evt, idx) => (
        <Sequence key={idx} from={evt.frame} durationInFrames={30}>
          <Audio src={staticFile(evt.file)} volume={evt.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
