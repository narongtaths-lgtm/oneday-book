export interface ScriptSection {
  type: string;
  title: string;
  content: string; // The narration text
}

export interface GeneratedScript {
  bookTitle: string;
  sections: ScriptSection[];
}

export interface LibraryItem extends GeneratedScript {
  id: string;
  createdAt: number;
}

export enum VoiceName {
  Puck = 'Puck',
  Charon = 'Charon',
  Kore = 'Kore',
  Fenrir = 'Fenrir',
  Zephyr = 'Zephyr',
  Aoede = 'Aoede',
  Enceladus = 'Enceladus',
  Leda = 'Leda',
  Iapetus = 'Iapetus',
}

export interface SectionAudioData {
  isGenerating: boolean;
  audioUrl: string | null;
  duration: number;
  error: string | null;
}
