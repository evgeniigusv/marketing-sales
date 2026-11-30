const status = document.getElementById('status');
const message = document.getElementById('message');
const frame = document.getElementById('dashboard');
const id = location.hash.slice(1);
const valid = /^[A-Za-z0-9_-]{43}$/.test(id);
let pending = false;

function decodeKey(token) {
  const encoded = token.replaceAll('-', '+').replaceAll('_', '/') + '=';
  return Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
}

async function openReport() {
  if (pending) return;
  pending = true;
  try {
    const key = await crypto.subtle.importKey('raw', decodeKey(id), 'AES-GCM', false, ['decrypt']);
    const response = await fetch('./report.enc', {cache:'no-store', redirect:'error', referrerPolicy:'no-referrer'});
    if (!response.ok) throw new Error('missing-report');
    const data = new Uint8Array(await response.arrayBuffer());
    if (data.length < 29 || data[0] !== 1) throw new Error('invalid-report');
    const plain = await crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(1,13)}, key, data.subarray(13));
    frame.srcdoc = new TextDecoder('utf-8',{fatal:true}).decode(plain);
    frame.hidden = false;
    status.hidden = true;
  } catch {
    frame.hidden = true;
    status.hidden = false;
    message.textContent = 'Отчёт не открылся. Проверьте, что ссылка скопирована целиком, и обновите страницу.';
  } finally {
    pending = false;
  }
}

if (!valid) {
  message.textContent = 'Для просмотра нужна полная ссылка, которую вам передали.';
} else {
  addEventListener('message', event => {
    if (event.source === frame.contentWindow && event.data === 'marketing-refresh') openReport();
  });
  if (new URLSearchParams(location.search).get('tab') === 'results') {
    frame.addEventListener('load', () => frame.contentWindow.postMessage('marketing-open-results', '*'));
  }
  openReport();
}
