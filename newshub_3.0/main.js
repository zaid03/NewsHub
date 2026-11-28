const { app, BrowserWindow, ipcMain } = require("electron"); 
const path = require('path');

const DB_PATH = path.resolve(__dirname, '../../database/newshub.db');

function createWindow() {
  let mainWindow = new BrowserWindow({
    icon: "./src/assets/logo2.ico",
    fullscreenable: true,
    webPreferences: {
      nodeIntegration: true,       
      contextIsolation: false,    
      webviewTag: true,
      webSecurity: false,
      enableRemoteModule: true,
    },
  });

  mainWindow.on("ready-to-show", mainWindow.show);
  mainWindow.maximize();

  fetch('http://localhost:3000/api/user-exist').then(res => res.json()).then(data => {
    if (!data.success) {
      mainWindow.loadFile("./src/components/preference.html");
    } else {
      mainWindow.loadFile("./src/index.html");
    }
  }).catch(error => {
      console.error("Error checking preferences:", error);
  });
  

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

ipcMain.on('navigate-to', (event, file) => {
  const webContents = event.sender;

  webContents.loadFile(path.join(__dirname, 'src', file)).then(() => {
    webContents.executeJavaScript('window.scrollTo(0, 0)');
  });
});

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});