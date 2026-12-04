import type { TrackId, VerificationStatus } from "@magical-athlete/shared";

export type TrackSpaceType =
  | "NORMAL"
  | "START"
  | "FINISH"
  | "STAR"
  | "ROCK"
  | "ARROW"
  | "WHIRL";

export interface TrackSpace {
  index: number;
  type: TrackSpaceType;
  /** Signed spaces for an ARROW space; negative means toward START. */
  arrowDelta?: number;
  /**
   * For a WHIRL space: the paired space a racer warps to after stopping here.
   * A whirl always has exactly one counterpart, so this is the other end.
   */
  warpTo?: number;
  /** Printed text on the space, such as "TRIP!" or "2 backward". */
  label?: string;
}

export interface TrackPoint {
  x: number;
  y: number;
}

export interface TrackLayout {
  coordinateSystem: "SVG_VIEWBOX";
  viewBox: string;
  spaceCoordinates: TrackPoint[];
  tokenAnchors?: TrackPoint[];
}

export interface TrackDefinition {
  id: TrackId;
  name: "Mild Mile" | "Wild Wilds" | "Whirly World" | "Twisty Twirl";
  spaces: TrackSpace[];
  /**
   * Verified corner spaces in ascending order. If only the second corner has
   * been transcribed, it is stored alone; use `getSecondCorner`.
   */
  corners: number[];
  /** First corner, used by twist cards such as The Leaking Pinata. */
  firstCorner?: number;
  finishPosition: number;
  /**
   * Space index whose forward crossing triggers the race's single twist draw.
   * On Twisty Twirl this is 13, meaning passing from space 13 to space 14.
   */
  twistBoundary?: number;
  layout: TrackLayout;
  verificationStatus: VerificationStatus;
  enabled: boolean;
  sourceNotes: string[];
}
