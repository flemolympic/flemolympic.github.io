import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(process.argv[2] || 'upstream');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const write = (p, s) => fs.writeFileSync(path.join(root, p), s);
function mustReplace(src, search, repl, label) {
  const found = search instanceof RegExp ? search.test(src) : src.includes(search);
  if (!found) throw new Error('Motif introuvable: ' + label);
  return src.replace(search, repl);
}

// 1. Script pont avant l'application.
write('public/edp-patch.js', fs.readFileSync(path.resolve('edp-patch.js'), 'utf8'));

let html = read('index.html');
html = mustReplace(html,
  '<script type="module" src="/src/index.jsx"></script>',
  '<script src="/edp-patch.js"></script>\n    <script type="module" src="/src/index.jsx"></script>',
  'script index');
html = mustReplace(html,
  /<script>\s*if \("serviceWorker" in navigator\) \{[\s\S]*?<\/script>/,
  '<!-- service worker désactivé pour l\'hébergement panel -->',
  'service worker');
write('index.html', html);

// 2. Ne pas rediriger vers ecole-directe.plus quand l'app est hébergée pour le panel.
let rootJsx = read('src/components/Root.jsx');
rootJsx = mustReplace(rootJsx,
  'if (location.pathname === "/unsubscribe-emails" || window.location.hostname === "localhost" || !window.location.hostname) {',
  'if (location.pathname === "/unsubscribe-emails" || window.location.hostname === "localhost" || !window.location.hostname || window.location.hostname.endsWith(".github.io") || window.location.hostname === "panel.flemolympic.workers.dev") {',
  'devChannel');
// 3. Ne jamais renvoyer vers la page d'installation de l'extension.
rootJsx = mustReplace(rootJsx,
  'if (!isEDPUnblockInstalled) {',
  'if (false && !isEDPUnblockInstalled) {',
  'unblock redirect');
write('src/components/Root.jsx', rootJsx);

console.log('EDP patché: ' + root);
