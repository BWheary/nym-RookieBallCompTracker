"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { usePlaybackTimeRef } from "./PlaybackContext";
import {
  CATCHER_CAMERA,
  SIDE_CAMERA,
  evaluateTimeline,
  lerp3,
} from "./timeline";

type Props = {
  resetToken: number;
};

/** Always drives the cinematic side ↔ catcher sequence (no manual orbit). */
export default function CinematicCamera({ resetToken }: Props) {
  const { camera } = useThree();
  const timeRef = usePlaybackTimeRef();
  const look = useRef(new THREE.Vector3(...SIDE_CAMERA.lookAt));
  void resetToken;

  useFrame(() => {
    const timeline = evaluateTimeline(timeRef.current);
    const blend = timeline.cameraBlend;
    const pos = lerp3(SIDE_CAMERA.position, CATCHER_CAMERA.position, blend);
    const target = lerp3(SIDE_CAMERA.lookAt, CATCHER_CAMERA.lookAt, blend);
    const fov =
      SIDE_CAMERA.fov + (CATCHER_CAMERA.fov - SIDE_CAMERA.fov) * blend;

    camera.position.set(pos[0], pos[1], pos[2]);
    look.current.set(target[0], target[1], target[2]);
    camera.lookAt(look.current);
    if ("fov" in camera) {
      (camera as THREE.PerspectiveCamera).fov = fov;
      (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
    }
  });

  return null;
}
