// Browser ki free Web Speech API
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;
export const canListen = !!Rec;
export const canSpeak = !!synth;
let rec = null, finishSpeech = null;

const norm = s => s.replace('_', '-').toLowerCase();
export const voicesFor = lang => canSpeak
  ? synth.getVoices().filter(v => norm(v.lang).startsWith(lang.slice(0, 2))) : [];

export function speak(text, { lang, voiceName }) {
  if (!canSpeak) return Promise.resolve(false);
  stop();
  return new Promise(resolve => {
    const u = new SpeechSynthesisUtterance(text);
    const list = voicesFor(lang);
    // Browser gender nahi batata: pehle aapki pasand, phir naam se andaza
    const v = list.find(x => x.name === voiceName)
      || list.find(x => norm(x.lang) === norm(lang) && /female|swara|heera|neerja|kalpana/i.test(x.name))
      || list.find(x => norm(x.lang) === norm(lang));
    if (v) u.voice = v;
    u.lang = lang;
    u.pitch = 1.15;
    const done = ok => { if (finishSpeech === done) finishSpeech = null; resolve(ok); };
    finishSpeech = done;
    u.onend = () => done(true);
    u.onerror = () => done(false);
    synth.speak(u);
  });
}

export function listen(lang) {
  return new Promise((resolve, reject) => {
    let text = '', error = '';
    rec = new Rec();
    rec.lang = lang;
    rec.onresult = e => { text = e.results[0][0].transcript; };
    rec.onerror = e => { error = e.error; };
    rec.onend = () => {
      rec = null;
      if (error && !['no-speech', 'aborted'].includes(error)) reject(new Error(error));
      else resolve(text);
    };
    rec.start();
  });
}

export function stop() {
  rec?.abort();
  synth?.cancel();
  finishSpeech?.(false);
}
