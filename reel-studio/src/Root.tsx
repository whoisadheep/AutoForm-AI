import React from "react";
import { Composition } from "remotion";
import { AutoFormReel } from "./AutoFormReel";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="AutoFormReel"
      component={AutoFormReel}
      durationInFrames={840}
      fps={30}
      width={1080}
      height={1920}
    />
  );
};
