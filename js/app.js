import * as store from './storage.js';
import { getReply } from './ai/provider.js';
import * as voice from './voice.js';

const $ = id => document.getElementById(id);
let settings, history = [], busy = false, state = 'idle', turn = 0;

function show(m) {
  const div = document.createElement('div');
  div.className = `msg ${m.role}`;
  div.textContent = m.content; // textContent = HTML injection se safety
  $('chat').append(div);
  $('chat').scrollTop = $('chat').scrollHeight;
}

async function add(role, content) {
  const m = { role, content };
  history.push(m);
  show(m);
  await store.addMessage(m);
}

function setState(text, mode = 'idle') {
  state = mode;
  $('status').textContent = text;
  $('orb').classList.toggle('thinking', mode === 'thinking');
}

async function send() {
  const text = $('input').value.trim();
  if (!text || busy) return;
  busy = true;
  voice.stop();
  const my = ++turn;
  let spoken = false;
  $('input').value = '';
  try {
    await add('user', text);
    setState('Soch rahi hoon', 'thinking');
    const reply = await getReply(history, settings);
    await add('assistant', reply);
    if (settings.autoSpeak && voice.canSpeak && my === turn) {
      setState('Bol rahi hoon', 'speaking');
      spoken = await voice.speak(reply, settings);
    }
    if (my === turn) setState('Taiyaar');
  } catch (e) {
    setState(`Jawab nahi mila: ${e.message}`);
  } finally {
    busy = false;
  }
  if (spoken && my === turn && $('loop').checked) hear();
}

async function hear() {
  if (busy || state === 'listening') return;
  voice.stop(); // bolte waqt mic dabane se ZARA ruk jati hai
  const my = ++turn;
  setState('Sun rahi hoon', 'listening');
  try {
    const text = await voice.listen(settings.lang);
    if (my !== turn) return;
    setState('Taiyaar');
    if (text) { $('input').value = text; await send(); }
  } catch (e) {
    setState(e.message === 'not-allowed' ? 'Mic permission band hai. Site settings mein allow karein.' : `Voice error: ${e.message}`);
  }
}

function fillVoices() {
  $('voice').replaceChildren(new Option('Auto', ''),
    ...voice.voicesFor($('lang').value).map(v => new Option(`${v.name} (${v.lang})`, v.name)));
  $('voice').value = settings.voiceName;
  if ($('voice').selectedIndex < 0) $('voice').value = '';
}

$('mic').onclick = hear;
$('stop').onclick = () => { turn++; voice.stop(); $('loop').checked = false; setState('Taiyaar'); };
$('lang').onchange = fillVoices;
$('preview').onclick = () => voice.speak('Namaste, main ZARA hoon.', { lang: $('lang').value, voiceName: $('voice').value });
if (voice.canSpeak) speechSynthesis.onvoiceschanged = () => fillVoices();
if (!voice.canListen) { $('mic').disabled = true; $('mic').textContent = 'Mic support nahi'; }

const cleanUrl = () => $('backendUrl').value.trim().replace(/\/+$/, '');

$('send').onclick = send;
$('input').onkeydown = e => { if (e.key === 'Enter') send(); };
$('openSettings').onclick = () => {
  $('userName').value = settings.userName;
  $('backendUrl').value = settings.backendUrl;
  $('testResult').textContent = '';
  $('lang').value = settings.lang;
  $('pin').value = settings.pin || '';
  $('autoSpeak').checked = settings.autoSpeak;
  fillVoices();
  $('settings').showModal();
};
$('close').onclick = () => $('settings').close();
$('save').onclick = async () => {
  if (!confirm('Settings badalni hain?')) return;
  settings = {
    userName: $('userName').value.trim(), backendUrl: cleanUrl(), pin: $('pin').value.trim(),
    lang: $('lang').value, voiceName: $('voice').value, autoSpeak: $('autoSpeak').checked
  };
  await store.saveSettings(settings);
  $('settings').close();
};
$('test').onclick = async () => {
  try {
    const res = await fetch(`${cleanUrl()}/health`);
    const data = await res.json();
    $('testResult').textContent = !data.ok ? 'Backend ne error diya' : data.ready ? 'Backend connected, secrets set hain' : 'Connected, lekin secrets baaki hain';
  } catch {
    $('testResult').textContent = 'Connect nahi hua. URL aur ALLOWED_ORIGIN check karein.';
  }
};
$('clear').onclick = async () => {
  if (busy || !confirm('Poori chat history delete karni hai? Wapas nahi aayegi.')) return;
  await store.clearMessages();
  history = [];
  $('chat').replaceChildren();
  $('settings').close();
};

try {
  settings = await store.getSettings();
  history = await store.getMessages();
  history.forEach(show);
} catch {
  settings = { userName: '', backendUrl: '', lang: 'hi-IN', voiceName: '', autoSpeak: true };
  setState('Storage band hai, chat save nahi hogi');
}
// 3D load na ho to orb hi chalta rahega
import('./avatar.js')
  .then(a => a.startAvatar($('orb'), () => state))
  .catch(e => console.warn('Avatar load nahi hua:', e));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
