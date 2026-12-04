import type { TrackId, VerificationStatus } from "@magical-athlete/shared";

export type TrackSpaceType = "NORMAL" | "START" | "FINISH" | "STAR" | "ROCK" | "ARROW";

export interface TrackSpace {
  index: number;
  type: TrackSpaceType;
  /** Signed spaces for an ARROW space; negative means toward START. */
  arrowDelta?: number;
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
  finishPosition: number;
  layout: TrackLayout;
  verificationStatus: VerificationStatus;
  enabled: boolean;
  sourceNotes: string[];
}
