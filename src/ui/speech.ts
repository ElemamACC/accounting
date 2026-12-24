export interface SpeechController {
  isSupported: () => boolean;
  speakEnglish: (text: string) => void;
}

export function createSpeechController(): SpeechController {
  let voicesReady = false;
  let englishVoice: SpeechSynthesisVoice | null = null;

  function loadVoices(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        voicesReady = true;
        englishVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith('en-us')) ??
          voices.find((v) => v.lang.toLowerCase().startsWith('en')) ??
          null;
      }
    } catch {
      voicesReady = false;
    }
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    loadVoices();
    try {
      window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    } catch {
      // Ignore if environment does not support event listener
    }
  }

  return {
    isSupported(): boolean {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
      loadVoices();
      return voicesReady || typeof SpeechSynthesisUtterance !== 'undefined';
    },
    speakEnglish(text: string): void {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'en-US';
        if (englishVoice) utter.voice = englishVoice;
        utter.rate = 0.92;
        window.speechSynthesis.speak(utter);
      } catch {
        // Safe silent fallback when audio is blocked or unavailable
      }
    }
  };
}
