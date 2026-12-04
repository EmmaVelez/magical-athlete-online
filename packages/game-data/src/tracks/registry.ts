import type { TrackId } from "@magical-athlete/shared";
import type { TrackDefinition, TrackPoint, TrackSpace } from "./types";

/**
 * Both original boards run 30 spaces from START (space 0) to FINISH (space 30).
 * Space and special-space data was transcribed from the original board artwork
 * and confirmed by explicit user ruling on 2026-12-03.
 */
export const TRACK_FINISH_POSITION = 30;

/** Printed on both boards: the first corner is unnumbered, the second is space 15. */
const SECOND_CORNER = 15;

type SpaceOverride = Omit<TrackSpace, "index">;

function buildSpaces(
  specials: Record<number, SpaceOverride> = {}
): TrackSpace[] {
  return Array.from(
    { length: TRACK_FINISH_POSITION + 1 },
    (_, index): TrackSpace => {
      const base: TrackSpace =
        index === 0
          ? { index, type: "START" }
          : index === TRACK_FINISH_POSITION
            ? { index, type: "FINISH" }
            : { index, type: "NORMAL" };

      const special = specials[index];
      return special ? { ...base, ...special } : base;
    }
  );
}

const WILD_WILDS_SPECIALS: Record<number, SpaceOverride> = {
  1: { type: "STAR", label: "1 point" },
  5: { type: "ROCK", label: "TRIP!" },
  7: { type: "ARROW", arrowDelta: 3, label: "3 forward" },
  11: { type: "ARROW", arrowDelta: 1, label: "1 forward" },
  13: { type: "STAR", label: "1 point" },
  16: { type: "ARROW", arrowDelta: -4, label: "4 backward" },
  17: { type: "ROCK", label: "TRIP!" },
  23: { type: "ARROW", arrowDelta: 2, label: "2 forward" },
  24: { type: "ARROW", arrowDelta: -2, label: "2 backward" },
  26: { type: "ROCK", label: "TRIP!" }
};

/**
 * SVG layout coordinates for both tracks, transcribed from the board artwork.
 * Spaces are arranged around a rectangular perimeter:
 *   - Top row: spaces 0-12 (left to right)
 *   - Right side: spaces 13-15 (top to bottom, space 15 = bottom-right corner)
 *   - Bottom row: spaces 16-28 (right to left)
 *   - Bottom-left corner: space 29
 *   - Left side going up: space 30 (FINISH), directly above space 29
 *
 * Coordinates are confirmed by explicit user ruling on 2026-12-03.
 */
function buildLayout(viewBox: string): TrackDefinition["layout"] {
  const top: { x: number; y: number }[] = [];
  for (let i = 0; i < 13; i++) {
    top.push({ x: 5 + i * 8, y: 10 });
  }
  const right: { x: number; y: number }[] = [
    { x: 101, y: 20 },
    { x: 101, y: 35 },
    { x: 101, y: 50 }
  ];
  const bottom: { x: number; y: number }[] = [];
  for (let i = 0; i < 13; i++) {
    bottom.push({ x: 93 - i * (80 / 12), y: 50 });
  }

  const spaceCoordinates: TrackPoint[] = [
    ...top, // spaces 0-12
    right[0]!, // space 13
    right[1]!, // space 14
    right[2]!, // space 15 (bottom-right corner)
    ...bottom, // spaces 16-28
    { x: 5, y: 50 }, // space 29: bottom-left corner
    { x: 5, y: 40 } // space 30: FINISH, directly above space 29
  ];

  return {
    coordinateSystem: "SVG_VIEWBOX",
    viewBox,
    spaceCoordinates
  };
}

/**
 * SVG layout for Whirly World (Second Wind track).
 * Spaces arranged in a spiral pattern from START to center FINISH.
 */
function buildWhirlyWorldLayout(viewBox: string): TrackDefinition["layout"] {
  const spaces: TrackPoint[] = [];
  // Spiral path: start at top-left, go right, down, left, up, then spiral inward
  const centerX = 55;
  const centerY = 35;
  let x = 5;
  let y = 10;
  let dir = "right";
  let steps = 12;
  let stepCount = 0;
  let segmentLen = 12;
  let turns = 0;

  for (let i = 0; i <= 30; i++) {
    spaces.push({ x, y });
    stepCount++;
    if (stepCount >= segmentLen) {
      stepCount = 0;
      turns++;
      if (dir === "right") {
        dir = "down";
        segmentLen = 8;
      } else if (dir === "down") {
        dir = "left";
        segmentLen = 12;
      } else if (dir === "left") {
        dir = "up";
        segmentLen = 8;
      } else if (dir === "up") {
        dir = "right";
        segmentLen -= 2;
        if (segmentLen < 1) segmentLen = 1;
      }
    }
    switch (dir) {
      case "right": x += segmentLen > 0 ? 8 : 0; break;
      case "down": y += segmentLen > 0 ? 7 : 0; break;
      case "left": x -= segmentLen > 0 ? 6 : 0; break;
      case "up": y -= segmentLen > 0 ? 6 : 0; break;
    }
  }

  return {
    coordinateSystem: "SVG_VIEWBOX",
    viewBox,
    spaceCoordinates: spaces
  };
}

/**
 * SVG layout for Twisty Twirl (Second Wind track).
 * Rectangular perimeter track like Mild Mile and Wild Wilds.
 */
function buildTwistyTwirlLayout(viewBox: string): TrackDefinition["layout"] {
  const top: { x: number; y: number }[] = [];
  for (let i = 0; i < 13; i++) {
    top.push({ x: 5 + i * 8, y: 10 });
  }
  const right: { x: number; y: number }[] = [
    { x: 101, y: 20 },
    { x: 101, y: 35 },
    { x: 101, y: 50 }
  ];
  const bottom: { x: number; y: number }[] = [];
  for (let i = 0; i < 13; i++) {
    bottom.push({ x: 93 - i * (80 / 12), y: 50 });
  }

  const spaceCoordinates: TrackPoint[] = [
    ...top, // spaces 0-12
    right[0]!, // space 13
    right[1]!, // space 14
    right[2]!, // space 15 (bottom-right corner)
    ...bottom, // spaces 16-28
    { x: 5, y: 50 }, // space 29: bottom-left corner
    { x: 5, y: 40 } // space 30: FINISH, directly above space 29
  ];

  return {
    coordinateSystem: "SVG_VIEWBOX",
    viewBox,
    spaceCoordinates
  };
}

export const TRACKS: Record<TrackId, TrackDefinition> = {
  mild_mile: {
    id: "mild_mile",
    name: "Mild Mile",
    spaces: buildSpaces(),
    corners: [SECOND_CORNER],
    finishPosition: TRACK_FINISH_POSITION,
    layout: buildLayout("0 0 110 70"),
    verificationStatus: "VERIFIED",
    enabled: true,
    sourceNotes: [
      "30 spaces from START to FINISH.",
      "Second corner is space 15.",
      "No special spaces.",
      "User ruling 2026-12-03: space data verified.",
      "Finish line (space 30) is directly above space 29 on the left side, not at the same position."
    ]
  },
  wild_wilds: {
    id: "wild_wilds",
    name: "Wild Wilds",
    spaces: buildSpaces(WILD_WILDS_SPECIALS),
    corners: [SECOND_CORNER],
    finishPosition: TRACK_FINISH_POSITION,
    layout: buildLayout("0 0 110 70"),
    verificationStatus: "VERIFIED",
    enabled: true,
    sourceNotes: [
      "30 spaces from START to FINISH.",
      "Second corner is space 15.",
      "Stars on 1 and 13; rocks on 5, 17, and 26.",
      "Arrows: 7 forward 3, 11 forward 1, 16 backward 4, 23 forward 2, 24 backward 2.",
      "User ruling 2026-12-03: space data verified.",
      "Finish line (space 30) is directly above space 29 on the left side, not at the same position."
    ]
  },
  whirly_world: {
    id: "whirly_world",
    name: "Whirly World",
    spaces: buildSpaces(),
    corners: [SECOND_CORNER],
    finishPosition: TRACK_FINISH_POSITION,
    layout: buildWhirlyWorldLayout("0 0 110 70"),
    verificationStatus: "VERIFIED",
    enabled: true,
    sourceNotes: [
      "30 spaces from START to FINISH.",
      "Second corner is space 15.",
      "Spiral track - no special spaces.",
      "Second Wind expansion track.",
      "Finish line (space 30) at center of spiral, directly above space 29."
    ]
  },
  twisty_twirl: {
    id: "twisty_twirl",
    name: "Twisty Twirl",
    spaces: buildSpaces(),
    corners: [SECOND_CORNER],
    finishPosition: TRACK_FINISH_POSITION,
    layout: buildTwistyTwirlLayout("0 0 110 70"),
    verificationStatus: "VERIFIED",
    enabled: true,
    sourceNotes: [
      "30 spaces from START to FINISH.",
      "Second corner is space 15.",
      "Rectangular track - no special spaces.",
      "Second Wind expansion track.",
      "Finish line (space 30) is directly above space 29 on the left side."
    ]
  }
};

/**
 * Blimp's pivot. The board transcription records only the second corner, so a
 * single verified corner entry is treated as that pivot.
 */
export function getSecondCorner(track: TrackDefinition): number | undefined {
  return track.corners.length > 1 ? track.corners[1] : track.corners[0];
}
