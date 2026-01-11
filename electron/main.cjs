const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');

let mainWindow;
let backendProcess;

// التحقق إذا كان الباك إند يعمل
function checkBackendRunning() {
  return new Promise((resolve) => {
    const req = http.get('http://localhost:5000/api/drivers', (res) => {
      resolve(true); // أي استجابة تعني أنه يعمل
    });
    req.on('error', () => resolve(false));
    req.setTimeout(3000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

// تشغيل الباك إند
async function startBackend() {
  const isRunning = await checkBackendRunning();
  if (isRunning) {
    console.log('✅ الباك إند يعمل بالفعل');
    return;
  }

  const backendPath = path.join(__dirname, '..', 'backend', 'server-postgres.js');
  backendProcess = spawn('node', [backendPath], {
    cwd: path.join(__dirname, '..', 'backend'),
    stdio: 'inherit'
  });

  backendProcess.on('error', (err) => {
    console.error('فشل في تشغيل الباك إند:', err);
  });

  console.log('✅ تم تشغيل الباك إند');
}

// إنشاء النافذة الرئيسية
async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    icon: path.join(__dirname, 'icon.ico'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs')
    },
    titleBarStyle: 'default',
    show: false,
    backgroundColor: '#1f2937'
  });

  // في وضع التطوير
  if (process.env.NODE_ENV === 'development') {
    // محاولة الاتصال بـ 3000 أولاً ثم 3001
    const tryPorts = [3000, 3001, 5173];
    let connected = false;
    
    for (const port of tryPorts) {
      try {
        await new Promise((resolve, reject) => {
          const req = http.get(`http://localhost:${port}`, (res) => {
            if (res.statusCode === 200) resolve();
            else reject();
          });
          req.on('error', reject);
          req.setTimeout(1000, () => {
            req.destroy();
            reject();
          });
        });
        mainWindow.loadURL(`http://localhost:${port}`);
        connected = true;
        console.log(`✅ متصل بـ localhost:${port}`);
        break;
      } catch (e) {
        continue;
      }
    }
    
    if (!connected) {
      mainWindow.loadURL('http://localhost:3000');
    }
    mainWindow.webContents.openDevTools();
  } else {
    // في وضع الإنتاج - تحميل الملفات المبنية
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // إزالة القائمة
  mainWindow.setMenuBarVisibility(false);
}

// عند جاهزية التطبيق
app.whenReady().then(async () => {
  await startBackend();
  
  // انتظار قليل حتى يشتغل الباك إند
  setTimeout(async () => {
    await createWindow();
  }, 1000);

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createWindow();
    }
  });
});

// إغلاق التطبيق
app.on('window-all-closed', () => {
  // إيقاف الباك إند
  if (backendProcess) {
    backendProcess.kill();
  }
  
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (backendProcess) {
    backendProcess.kill();
  }
});
