# fleet

Check and manage your servers over SSH. No agent on the servers.

Status: early development. The cross-platform desktop shell is in place, with a
local server inventory. SSH checks, projects, and remote operations are not
implemented yet.

## Build the CLI

Install Go 1.27.5 or newer, then run from the repository root:

```sh
go test ./...
go build ./cmd/fleet
```

Go creates `fleet.exe` on Windows and `fleet` on Linux or macOS. Run it with:

```powershell
.\fleet.exe version
```

```sh
./fleet version
```

## Build the desktop app

The desktop app uses Wails v3 and React. Install Go 1.27.5 or newer, Node.js
24+, and the Wails CLI:

```sh
go install github.com/wailsapp/wails/v3/cmd/wails3@v3.0.0
```

Platform prerequisites:

- Windows: WebView2 Runtime (included with most Windows installations)
- macOS: Xcode Command Line Tools (`xcode-select --install`)
- Linux: Ubuntu 24.04+ or another distribution with GTK 4 and WebKitGTK 6.0;
  on Ubuntu/Debian install `build-essential pkg-config libgtk-4-dev
  libwebkitgtk-6.0-dev`

Run the app in development mode or create a production build:

```sh
cd desktop
wails3 dev
# or
wails3 build
```

The desktop build runs natively on Windows, Linux, and macOS. CI builds it on
all three operating systems. The current server inventory is stored locally
under the operating system's standard user config directory; it does not save
SSH credentials.
