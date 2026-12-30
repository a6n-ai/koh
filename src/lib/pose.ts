// Head pose: a small tilt of the whole figure (degrees, clockwise) and, on a face, a turn that slides the features sideways.
export const POSE_ROT: Record<string, number> = { none: 0, tiltLeft: -7, tiltRight: 7, leanLeft: -4, leanRight: 4 };
export const POSE_TURN: Record<string, number> = { turnLeft: -14, turnRight: 14, leanLeft: -8, leanRight: 8 };
export const POSES_MASCOT = ["none", "tiltLeft", "tiltRight", "leanLeft", "leanRight"];
export const POSES_HUMAN = ["none", "tiltLeft", "tiltRight", "turnLeft", "turnRight", "leanLeft", "leanRight"];
export const rotateOf = (pose: string | undefined, cx = 256, cy = 300) => (POSE_ROT[pose ?? "none"] ? `rotate(${POSE_ROT[pose!]} ${cx} ${cy})` : "");
