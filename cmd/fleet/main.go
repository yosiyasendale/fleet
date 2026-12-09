package main

import (
	"os"

	"github.com/yosiyasendale/fleet/internal/cli"
)

func main() {
	if err := cli.Execute(); err != nil {
		os.Exit(1)
	}
}
