export interface CinematicPhoto {
  src: string;
  caption: string;
  note?: string;
  alt: string;
  /** Normalized 0..1 crop position, matching the wish booth focus. */
  focus?: number;
}

/** Fill `{name}` placeholders in a cinematic UI string. */
export function formatCinematicTemplate(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

export interface AlbumLabels {
  aria: string;
  controls: string;
  contents: string;
  coverSubtitle: string;
  defaultClosingTitle: string;
  open: string;
  next: string;
  replay: string;
  read: string;
  back: string;
  end: string;
  hintOpen: string;
  hintTurn: string;
  hintDone: string;
  hintRead: string;
  statusOpen: string;
  statusTurn: string;
  statusDone: string;
  progressSpread: string;
  progressPage: string;
  photoAlt: string;
}

export interface AlbumContent {
  photos: readonly CinematicPhoto[];
  coverTitle: string;
  coverSubtitle: string;
  closingTitle: string;
  closingNote: string;
}

export interface VintageLabels {
  aria: string;
  title: string;
  controls: string;
  warming: string;
  hintIdle: string;
  hintCounting: string;
  hintSmile: string;
  hintFeeding: string;
  hintPull: string;
  hintDone: string;
  statusIdle: string;
  statusCounting: string;
  statusSmile: string;
  statusFeeding: string;
  statusPull: string;
  statusDone: string;
  start: string;
  busy: string;
  pull: string;
  replay: string;
  read: string;
  smile: string;
  stripFooter: string;
  memories: string;
  photoLine: string;
}

export interface PolaroidLabels {
  aria: string;
  title: string;
  controls: string;
  instructions: string;
  statusIdle: string;
  statusExposing: string;
  statusDeveloping: string;
  statusReady: string;
  statusComplete: string;
  statusInspect: string;
  hintIdle: string;
  hintExposing: string;
  hintDeveloping: string;
  hintReady: string;
  hintComplete: string;
  hintInspect: string;
  takePhoto: string;
  takingPhoto: string;
  helpDevelop: string;
  backToPhotos: string;
  replay: string;
  read: string;
  progress: string;
  photos: string;
  photoLine: string;
}

export interface LetterLabels {
  skip: string;
  replay: string;
  back: string;
  next: string;
  scrollHint: string;
  documentTitle: string;
  letterLabel: string;
  languageGroup: string;
}

export interface CinematicCopy {
  album: AlbumLabels;
  vintage: VintageLabels;
  polaroid: PolaroidLabels;
  letter: LetterLabels;
}
