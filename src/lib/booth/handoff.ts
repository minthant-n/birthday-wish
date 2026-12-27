import type { BoothSettings } from "../types";

/** In-memory handoff from /booth to /create; photos upload only on publish. */
export interface BoothHandoffDraft {
  photos: Blob[];
  booth: BoothSettings;
}

let pending: BoothHandoffDraft | null = null;

export function setBoothHandoff(draft: BoothHandoffDraft): void {
  pending = draft;
}

export function takeBoothHandoff(): BoothHandoffDraft | null {
  const draft = pending;
  pending = null;
  return draft;
}
