// Package cli defines the command line commands. Commands stay thin:
// load config, select hosts, run, report.
package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"github.com/yosiyasendale/fleet/internal/version"
)

// Execute runs the root command.
func Execute() error {
	return newRoot().Execute()
}

func newRoot() *cobra.Command {
	root := &cobra.Command{
		Use:          "fleet",
		Short:        "Check and manage your servers over SSH",
		SilenceUsage: true,
	}

	root.AddCommand(&cobra.Command{
		Use:   "version",
		Short: "Print version information",
		RunE: func(cmd *cobra.Command, _ []string) error {
			_, err := fmt.Fprintf(cmd.OutOrStdout(), "fleet %s (commit %s, built %s)\n",
				version.Version, version.Commit, version.Date)
			return err
		},
	})

	return root
}
