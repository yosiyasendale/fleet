# fleet

Check and manage your servers over SSH. No agent on the servers.

Status: early development. This repository currently contains a Go CLI scaffold;
the desktop app and server-management features in the design are not implemented yet.

## Build on Windows, Linux, or macOS

Install Go 1.27.5 or newer, then run from the repository root:

```sh
go test ./...
go build ./cmd/fleet
```

Go creates `fleet.exe` on Windows and `fleet` on Linux or macOS. Run the version
command with:

```powershell
.\fleet.exe version
```

```sh
./fleet version
```

CI runs the build, vet, and test checks on Windows, Linux, and macOS. The
release configuration produces Linux, macOS, and Windows binaries for amd64
and arm64.
