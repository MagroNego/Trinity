/** O pouco que as páginas podem pedir ao programa. */
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('trinity', { estado: () => ipcRenderer.invoke('estado'), placa: () => ipcRenderer.invoke('placa'), jogar: (s) => ipcRenderer.invoke('jogar', s), sair: () => ipcRenderer.invoke('sair'), imagem: (q) => ipcRenderer.invoke('imagem', q) });
