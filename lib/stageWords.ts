import type { JourneyStage } from "./types";

/**
 * The four stages, in the three languages a Karnataka hospital signs its
 * corridors in. Single nouns only: these are signposts, not translated advice.
 */
export const STAGE_WORDS: Record<JourneyStage, { en: string; kn: string; hi: string }> = {
  admission: { en: "Admission", kn: "ದಾಖಲಾತಿ", hi: "भर्ती" },
  investigation: { en: "Investigation", kn: "ಪರೀಕ್ಷೆಗಳು", hi: "जाँच" },
  procedure: { en: "Procedure", kn: "ಚಿಕಿತ್ಸೆ", hi: "उपचार" },
  recovery: { en: "Recovery", kn: "ಚೇತರಿಕೆ", hi: "स्वास्थ्य लाभ" },
};
