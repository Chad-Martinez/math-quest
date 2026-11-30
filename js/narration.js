// One narration controller owns playback and button state for each application.
export function createNarration({ el, button, onSpeak, lang = 'en-US', rate = .84 }) {
  let currentUtterance;
  function stopSpeech() {
    if (!currentUtterance) return;
    const active = currentUtterance;
    currentUtterance = null;
    active.finish();
    window.speechSynthesis?.cancel();
  }

  function listen(text, { label = 'Listen' } = {}) {
    const notice = el('span', { className: 'chapter-speech-status', role: 'status' });
    const control = button(label, () => {
      if (currentUtterance?.control === control) {
        stopSpeech();
        return;
      }
      stopSpeech();
      const speech = window.speechSynthesis;
      if (!speech || !window.SpeechSynthesisUtterance) {
        notice.textContent = 'Read aloud is unavailable in this browser.';
        return;
      }
      const copy = (typeof text === 'function' ? text() : text)
        .replaceAll('□', 'blank').replaceAll('−', ' minus ').replaceAll('+', ' plus ').replaceAll('=', ' equals ');
      const utterance = new SpeechSynthesisUtterance(copy);
      utterance.lang = lang;
      utterance.rate = rate;
      const local = speech.getVoices?.().find(voice => voice.localService && voice.lang.startsWith('en'));
      if (local) { utterance.voice = local; utterance.lang = local.lang; }
      notice.textContent = '';
      const active = { control, finish: () => {
        clearTimeout(timer);
        control.textContent = label;
        control.setAttribute('aria-label', label);
      } };
      function failed() {
        if (currentUtterance !== active) return;
        stopSpeech();
        notice.textContent = 'Could not play the audio. You can read the words on screen.';
      }
      const timer = setTimeout(failed, 6000);
      currentUtterance = active;
      control.textContent = 'Stop';
      control.setAttribute('aria-label', 'Stop');
      utterance.onstart = () => clearTimeout(timer);
      utterance.onend = () => {
        if (currentUtterance !== active) return;
        currentUtterance = null;
        active.finish();
      };
      utterance.onerror = failed;
      try { speech.speak(utterance); onSpeak?.(); } catch { failed(); }
    }, 'chapter-secondary');
    control.setAttribute('aria-label', label);
    return el('span', { className: 'chapter-listen' }, control, notice);
  }
  return { listen, stopSpeech };
}
