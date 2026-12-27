// Regolit'in masaüstü penceresi: oyun dosyaları programın içinden okunur, internete yalnız arkadaşlarla oynarken bağlanır
const { app, BrowserWindow, protocol, ipcMain, Menu, session, screen } = require('electron');
const path = require('path'), fs = require('fs');
const KOK = path.join(__dirname, 'oyun'), ADRES = 'oyun://regolit/';
app.setName('Regolit');
app.commandLine.appendSwitch('force_high_performance_gpu'); // iki ekran kartlı bilgisayarda güçlü olanı kullan
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-features', 'WebRtcHideLocalIpsWithMdns'); // aynı evdeki bilgisayarlar birbirini doğrudan bulsun
protocol.registerSchemesAsPrivileged([{ scheme: 'oyun', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
if (!app.requestSingleInstanceLock()) app.quit(); // ikinci kez açılınca var olan pencere öne gelir
else {
  let w = null; const AYAR = path.join(app.getPath('userData'), 'pencere.json'), oku = () => { try { return JSON.parse(fs.readFileSync(AYAR, 'utf8')) || {}; } catch (e) { return {}; } }, yaz = d => { try { fs.writeFileSync(AYAR, JSON.stringify(d)); } catch (e) {} };
  const TUR = { '.html': 'text/html; charset=utf-8', '.mp3': 'audio/mpeg' };
  function ac() {
    const a = { tam: true, w: 1280, h: 720, ...oku() }, e = screen.getPrimaryDisplay().workAreaSize; Menu.setApplicationMenu(null);
    w = new BrowserWindow({ width: Math.min(a.w, e.width), height: Math.min(a.h, e.height), minWidth: 800, minHeight: 450, fullscreen: !!a.tam, backgroundColor: '#000000', title: 'Regolit', icon: process.platform == 'win32' ? undefined : path.join(__dirname, 'simge.png'), show: false, autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, backgroundThrottling: true, devTools: !app.isPackaged } });
    w.once('ready-to-show', () => { w.show(); w.focus(); });
    const bildir = () => { if (w && !w.isDestroyed()) w.webContents.send('tam', w.isFullScreen()); }, sakla = () => { if (!w || w.isDestroyed() || w.isMinimized()) return; const t = w.isFullScreen(), s = t ? oku() : (([x, y]) => ({ w: x, h: y }))(w.getSize()); yaz({ w: s.w || a.w, h: s.h || a.h, tam: t }); };
    w.on('enter-full-screen', () => { bildir(); sakla(); }); w.on('leave-full-screen', () => { bildir(); sakla(); }); w.on('close', sakla); w.on('closed', () => { w = null; });
    w.webContents.on('did-finish-load', bildir); w.webContents.on('will-prevent-unload', e => e.preventDefault()); // pencere kapatılınca oyun kendini kaydeder, soru sormaz
    w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', (e, u) => { if (!u.startsWith(ADRES)) e.preventDefault(); });
    w.webContents.on('before-input-event', (e, k) => { if (k.type != 'keyDown') return; if (k.key == 'F11' || k.key == 'Enter' && k.alt) { e.preventDefault(); w.setFullScreen(!w.isFullScreen()); } });
    w.loadURL(ADRES + 'index.html' + (process.argv.includes('--test') ? '#test' : ''));
  }
  app.on('second-instance', () => { if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.on('window-all-closed', () => app.quit());
  ipcMain.handle('tam', () => { if (w) w.setFullScreen(!w.isFullScreen()); }); ipcMain.on('cik', () => { if (w) w.close(); }); ipcMain.on('arka', (_, v) => { if (w) w.webContents.setBackgroundThrottling(!v); }); // oyunu kuran pencereyi küçültse de arkadaşları oynamaya devam eder
  app.whenReady().then(() => {
    protocol.handle('oyun', r => { const y = decodeURIComponent(new URL(r.url).pathname), f = path.normalize(path.join(KOK, y == '/' ? 'index.html' : y)); if (f !== KOK && !f.startsWith(KOK + path.sep) || !TUR[path.extname(f)]) return new Response('', { status: 404 }); return fs.promises.readFile(f).then(b => new Response(b, { headers: { 'content-type': TUR[path.extname(f)] } }), () => new Response('', { status: 404 })); });
    const S = session.defaultSession, IZIN = ['pointerLock', 'fullscreen', 'keyboardLock', 'clipboard-sanitized-write']; S.setPermissionRequestHandler((_, i, c) => c(IZIN.includes(i))); S.setPermissionCheckHandler((_, i) => IZIN.includes(i));
    S.webRequest.onBeforeRequest((d, c) => c({ cancel: !/^(oyun|blob|data|devtools|wss):/.test(d.url) })); ac();
  });
}
