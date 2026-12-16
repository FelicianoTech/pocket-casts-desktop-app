const electron = require( "electron" );
const path = require('path');
const { shell, app, Tray, Menu, BrowserWindow } = electron;
const HOMEPAGE = "https://pocketcasts.com/podcasts"
const HOMEPAGE_ORIGIN = new URL(HOMEPAGE).origin;
const fs = require('fs');

// Wayland compositors give the app no control over minimizing:
// a compositor-initiated minimize delivers no Electron event,
// isMinimized() stays false while KWin reports minimized=true,
// and setMinimizable(false) is ignored (verified on Electron 44
// and 45.6.2, Plasma 6 Wayland; matches the official docs:
// "On Wayland, 'minimized' is not currently a supported state"
// and "On Linux the setter is a no-op"). So "minimize to tray" can only
// work where the minimize event is delivered (X11, macOS,
// Windows); on Wayland the option is shown disabled.
const ozonePlatform = process.argv.find(a => a.startsWith('--ozone-platform='))?.split('=')[1];
const ozoneHint = process.argv.find(a => a.startsWith('--ozone-platform-hint='))?.split('=')[1]
    || process.env.ELECTRON_OZONE_PLATFORM_HINT;
const forcedX11 = ozonePlatform === 'x11' || (!ozonePlatform && ozoneHint === 'x11');
const isWayland = process.platform === 'linux' && !forcedX11 &&
    (!!process.env.WAYLAND_DISPLAY || process.env.XDG_SESSION_TYPE === 'wayland');
// Inside Flatpak the desktop entry is tech.feliciano.pocket-casts.desktop
// while the default app_id would be pocket-casts. Match the Flatpak id;
// inert on every other packaging format where FLATPAK_ID is unset.
if (process.env.FLATPAK_ID) {
  app.setDesktopName(`${process.env.FLATPAK_ID}.desktop`);
}

let iconPath = path.join(__dirname, 'tray-icon.png');
let mainWindow;
let appIcon = null;
let isQuitting = false;

class Store {
  constructor(opts) {
      this.defaults = opts.defaults;
      const userDataPath = (electron.app || electron.remote.app).getPath('userData');
      this.path = path.join(userDataPath, opts.configName + '.json');

      this.data = parseDataFile(this.path, {});
  }

  get(key) {
      if (Object.prototype.hasOwnProperty.call(this.data, key)) {
          return this.data[key];
      }
      return this.defaults[key];
  }

  set(key, val) {
      this.data[key] = val;
      fs.writeFileSync(this.path, JSON.stringify(this.data));
  }
}

function parseDataFile(filePath, defaults) {
  try {
      const parsed = JSON.parse(fs.readFileSync(filePath));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed;
      }
      return defaults;
  } catch (error) {
      return defaults;
  }
}

function getValidatedWindowDimension(dimen) {
  if (dimen <= 0) return 1
  else return dimen
}

// Avoid Multiple Instances
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) { app.quit(); }

function showWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

app.on('second-instance', showWindow);
app.on('activate', showWindow);

app.on('before-quit', () => {
  isQuitting = true;
});

app.on( "ready", () => {
  const userPrefs = new Store({
    configName: 'prefs',
    defaults: {
      windowWidth: 1200,
      windowHeight: 900,
      windowMaximized: false,
      closeToTray: true,
      minimizeToTray: false
    }
  });

	mainWindow = new BrowserWindow({
		width: getValidatedWindowDimension(userPrefs.get('windowWidth')),
		height: getValidatedWindowDimension(userPrefs.get('windowHeight')),
		webPreferences: {
			nodeIntegration: false
    },
    show: false
  });
  
  if (userPrefs.get("windowMaximized") == true){
    // if the user starts the app maximized, set the unmaximized size to the default window size
    mainWindow.setSize(1200, 900)
    mainWindow.maximize()
  }

  mainWindow.show()

  function tap(selector) {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.webContents
      .executeJavaScript(`document.querySelector(${JSON.stringify(selector)})?.click()`)
      .catch(() => {});
  }

  function toggleWindow() {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      showWindow();
    }
  }

  function buildTrayMenu() {
    const visible = mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible();
    return Menu.buildFromTemplate([
      {
        label: visible ? 'Hide' : 'Show',
        click: toggleWindow
      },
      {
        type: 'separator'
      },
      {
        label: 'Play / Pause',
        click: function(){
          tap('.play_pause_button');
        }
      },
      {
        label: 'Skip forward 30 sec',
        click: function(){
          tap('.skip_forward_button');
        }
      },
      {
        label: 'Skip back 15 sec',
        click: function(){
          tap('.skip_back_button');
        }
      },
      {
        type: 'separator'
      },
      {
        label: 'Close to tray',
        type: 'checkbox',
        checked: userPrefs.get('closeToTray') === true,
        click: function(item){
          userPrefs.set('closeToTray', item.checked);
          refreshTrayMenu();
        }
      },
      {
        label: 'Minimize to tray',
        type: 'checkbox',
        enabled: !isWayland,
        checked: userPrefs.get('minimizeToTray') === true && !isWayland,
        click: function(item){
          userPrefs.set('minimizeToTray', item.checked);
          refreshTrayMenu();
        }
      },
      {
        type: 'separator'
      },
      {
        label: 'Quit',
        accelerator: 'Alt+F4',
        click: function(){
          isQuitting = true;
          app.quit();
        }
      }
    ]);
  }

  function refreshTrayMenu() {
    if (appIcon) {
      appIcon.setContextMenu(buildTrayMenu());
    }
  }

  if (iconPath.includes('/app.asar/')){
		iconPath = iconPath.replace('/app.asar/', '/')
  }
  appIcon = new Tray(iconPath);
  appIcon.setToolTip('Pocket Casts');
  appIcon.setContextMenu(buildTrayMenu());

  // Left-click restores the window; the menu above stays on right-click.
  appIcon.on('click', showWindow);

	mainWindow.setMenuBarVisibility( false );
	mainWindow.loadURL( HOMEPAGE );

	mainWindow.webContents.on( "will-navigate", ( ev, url ) => {
		let parsed = null;
		try { parsed = new URL(url); } catch (e) { parsed = null; }
		if( !parsed || parsed.origin !== HOMEPAGE_ORIGIN ){
			ev.preventDefault();
			if( parsed && (parsed.protocol === 'https:' || parsed.protocol === 'http:') ){
				shell.openExternal( url );
			}
		}
	});

	// Register media controls
	globalShortcut.register( 'MediaPlayPause', () => {
		mainWindow.webContents.executeJavaScript( "document.querySelector( '.play_pause_button' ).click()");
	});
	globalShortcut.register( 'MediaPreviousTrack', () => {
		mainWindow.webContents.executeJavaScript( "document.querySelector( '.skip_back_button' ).click()");
	});
	globalShortcut.register( 'MediaNextTrack', () => {
		mainWindow.webContents.executeJavaScript( "document.querySelector( '.skip_forward_button' ).click()");
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting && userPrefs.get('closeToTray')) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('minimize', (event) => {
    if (!isQuitting && !isWayland && userPrefs.get('minimizeToTray')) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('show', refreshTrayMenu);
  mainWindow.on('hide', refreshTrayMenu);

  mainWindow.on( "resize", () => {
    let { width, height } = mainWindow.getBounds();

    userPrefs.set('windowWidth', width);
    userPrefs.set('windowHeight', height);
  });

  mainWindow.on( "maximize", () => {
    userPrefs.set('windowMaximized', true);
  });

  mainWindow.on( "unmaximize", () => {
    userPrefs.set('windowMaximized', false);
  });

  mainWindow.on( "closed", () => {
      mainWindow = null;
  });
});

app.on( "window-all-closed", () => {
	if( process.platform !== "darwin" ){
		app.quit()
	}
});
