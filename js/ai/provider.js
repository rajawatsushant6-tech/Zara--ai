// AI provider badalna ho to frontend mein sirf yahi file chhuni hai
function demoReply(text, name) {
  const t = text.toLowerCase();
  const hi = name ? ` ${name}` : '';
  if (/\b(hi|hello|hey|namaste)\b/.test(t)) return `Namaste${hi}! Main ZARA hoon. Abhi demo mode mein hoon.`;
  if (/\b(time|samay)\b/.test(t)) return `Abhi time hai ${new Date().toLocaleTimeString('en-IN')}.`;
  if (/\b(date|tareekh)\b/.test(t)) return `Aaj ${new Date().toLocaleDateString('en-IN', { dateStyle: 'full' })} hai.`;
  return 'Yeh mujhe abhi nahi aata. Asli AI ke liye Settings mein Backend URL daaliye. Tab tak "hello", "time" ya "date" try kijiye.';
}

export async function getReply(history, settings) {
  const last = history.at(-1).content;
  if (!settings.backendUrl) return demoReply(last, settings.userName);
  const res = await fetch(`${settings.backendUrl}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-App-Pin': encodeURIComponent(settings.pin || '') },
    body: JSON.stringify({ messages: history.slice(-12) })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Server error ${res.status}`);
  return data.reply;
}
