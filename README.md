# PLC Studio

A browser-based PLC programming trainer and simulator. It runs offline in the browser with no build step.

**Training use only.** It does not connect to real hardware. Never use it for machinery or safety functions.

## Features
- OB1, OB35, OB100, FC, FB and DB blocks in LAD, FBD, STL and SCL
- Timers, counters, comparisons, math, MOVE, shift, LIMIT, SCALE and PID
- REAL values, arrays, user data types, watch tables and force table
- Compile, download, run, go online and monitor
- PLC and HMI device configuration (demonstration settings)
- HMI screen editor with object library, alarms and SIM View
- `.pj` project files, motor and tank process models, light and dark themes

## Files
- `index.html`: page layout and dialogs
- `css/styles.css`: all styling and themes
- `js/core.js`: demo project, saved state and undo
- `js/language.js`: addresses and the SCL parser
- `js/runtime.js`: compile, scan cycle and CPU states
- `js/editor.js`: LAD, FBD, STL and project tree
- `js/actions.js`: commands, mouse and keyboard
- `js/hmi.js`: HMI editor and simulation
- `js/device.js`: device configuration
- `js/tools.js`: force, watch tables, math and data types
- `js/start.js`: start screen and block dialogs

The scripts share one global scope, so keep their order in `index.html`.

Developed by Padmalochan Jena.

## Use
Open `index.html` in a current browser, or install the Windows desktop app.
**Download** (Ctrl+L), press **Start CPU**, then **Go online** (Ctrl+K). Projects are
autosaved on the computer; use **Save** to keep a portable `.pj` file.

## Windows desktop app
The Windows installer is built automatically on pushes to `main`. Download
`PLC-Studio-Windows-Installer` from the run's **Artifacts** on the repository's
Actions page. You can also start a build from **Actions > Windows installer >
Run workflow**.

To build locally, install Node.js 22 or newer, then run:

```sh
npm ci
npm start
npm run dist:win
```

The installer is written to `release/PLC Studio-Setup-3.3.0.exe`. The desktop
app runs fully offline and keeps projects in its local application data; use
**Save** and **Open** to move projects between computers.

## Test
`npm test`

## Deploy
In GitHub, set **Settings > Pages > Source** to **Deploy from a branch**, then
choose `main` and `/ (root)`.

## Limits
Fixed 100 ms cycle. No GRAPH or real PLC communication. Protocol and access
settings are for demonstration only. SCL array indexes must be fixed numbers.
