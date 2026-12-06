export function speechAvailable(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

/** Reads English text aloud with the system voice. Returns false when the WebView has no speech support. */
export function speak(text: string): boolean {
  if (!speechAvailable() || !text.trim()) return false;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    const voice = synth.getVoices().find((item) => item.lang?.toLowerCase().startsWith("en"));
    if (voice) utterance.voice = voice;
    utterance.rate = 0.92;
    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
