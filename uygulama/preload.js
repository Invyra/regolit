const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('REGOLIT_APP', { tam: () => { ipcRenderer.invoke('tam'); }, cik: () => ipcRenderer.send('cik'), arka: v => ipcRenderer.send('arka', !!v), tamDinle: f => { ipcRenderer.on('tam', (_, v) => f(!!v)); } });
