const { contextBridge, ipcRenderer } = require('electron');

// تعريض APIs آمنة للـ renderer
contextBridge.exposeInMainWorld('electronAPI', {
  // معلومات النظام
  platform: process.platform,
  
  // إرسال رسائل للـ main process
  send: (channel, data) => {
    const validChannels = ['minimize', 'maximize', 'close'];
    if (validChannels.includes(channel)) {
      ipcRenderer.send(channel, data);
    }
  },
  
  // استقبال رسائل من الـ main process
  receive: (channel, func) => {
    const validChannels = ['update-available', 'update-downloaded'];
    if (validChannels.includes(channel)) {
      ipcRenderer.on(channel, (event, ...args) => func(...args));
    }
  }
});

console.log('✅ Preload script loaded');
