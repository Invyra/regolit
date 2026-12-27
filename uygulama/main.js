// Regolit'in masaüstü penceresi: oyun dosyaları programın içinden okunur, internete yalnız arkadaşlarla oynarken bağlanır
const { app, BrowserWindow, protocol, ipcMain, Menu, session, screen } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os'), crypto = require('crypto'), { spawn } = require('child_process');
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
  /* Güncelleme: yeni sürüm yalnız oyunun kendi GitHub sayfasından alınır, dosyanın özeti tutmazsa kurulmaz */
  const DEPO = 'Invyra/regolit', DOSYA = 'Regolit-Kurulum.exe', SURUM = process.argv.includes('--test') && process.env.RGL_SURUM || app.getVersion(), sayi = v => v.split('.').map(Number), buyuk = (a, b) => { for (let i = 0; i < 3; i++) if ((a[i] || 0) != (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); return false; }; let yeni = null, iniyor = false;
  async function yeniVar() { if (process.platform != 'win32') return null; const r = await session.fromPartition('guncelle').fetch(`https://api.github.com/repos/${DEPO}/releases/latest`, { headers: { accept: 'application/vnd.github+json' } }); if (!r.ok) return null; const j = await r.json(), v = String(j.tag_name).replace(/^v/, ''), a = (j.assets || []).find(q => q.name == DOSYA); if (!/^\d+\.\d+\.\d+$/.test(v) || !buyuk(sayi(v), sayi(SURUM)) || !a || a.state != 'uploaded' || !String(a.browser_download_url).startsWith(`https://github.com/${DEPO}/releases/download/`) || !/^sha256:[0-9a-f]{64}$/.test(a.digest || '')) return null; return { v, url: a.browser_download_url, ozet: a.digest.slice(7), boy: a.size }; }
  async function indirKur() { const y = yeni || await yeniVar(); if (!y) throw new Error('yok'); const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'regolit-')), DOSYA), h = crypto.createHash('sha256'), r = await session.fromPartition('guncelle').fetch(y.url); if (!r.ok) throw new Error('indirme ' + r.status); const d = await fs.promises.open(f, 'w'); let n = 0, son = -1; try { for await (const p of r.body) { const b = Buffer.from(p); h.update(b); await d.write(b); n += b.length; const k = Math.floor(n / y.boy * 100); if (k != son && w) w.webContents.send('inme', son = k); } } finally { await d.close(); } if (n != y.boy || h.digest('hex') != y.ozet) { fs.unlinkSync(f); throw new Error('dosya bozuk'); } spawn(f, ['/S', '/YENIDEN'], { detached: true, stdio: 'ignore' }).unref(); setTimeout(() => app.quit(), 300); return true; }
  ipcMain.handle('surum', async () => { try { yeni = await yeniVar(); } catch (e) { yeni = null; } return { simdi: SURUM, yeni: yeni && yeni.v }; });
  ipcMain.handle('guncelle', async () => { if (iniyor) return 'iniyor'; iniyor = true; try { await indirKur(); return 'tamam'; } catch (e) { iniyor = false; return String(e.message || e); } });
  app.whenReady().then(() => {
    protocol.handle('oyun', r => { const y = decodeURIComponent(new URL(r.url).pathname), f = path.normalize(path.join(KOK, y == '/' ? 'index.html' : y)); if (f !== KOK && !f.startsWith(KOK + path.sep) || !TUR[path.extname(f)]) return new Response('', { status: 404 }); return fs.promises.readFile(f).then(b => new Response(b, { headers: { 'content-type': TUR[path.extname(f)] } }), () => new Response('', { status: 404 })); });
    const S = session.defaultSession, IZIN = ['pointerLock', 'fullscreen', 'keyboardLock', 'clipboard-sanitized-write']; S.setPermissionRequestHandler((_, i, c) => c(IZIN.includes(i))); S.setPermissionCheckHandler((_, i) => IZIN.includes(i));
    S.webRequest.onBeforeRequest((d, c) => c({ cancel: !/^(oyun|blob|data|devtools|wss):/.test(d.url) })); ac();
  });
}
