package cli

import (
	"bytes"
	"errors"
	"strings"
	"testing"
)

func TestVersionCommand(t *testing.T) {
	root := newRoot()
	var out bytes.Buffer
	root.SetOut(&out)
	root.SetArgs([]string{"version"})

	if err := root.Execute(); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(out.String(), "dev") {
		t.Fatalf("unexpected output: %q", out.String())
	}
}

func TestVersionCommandReturnsOutputError(t *testing.T) {
	wantErr := errors.New("write failed")
	root := newRoot()
	root.SetOut(failingWriter{err: wantErr})
	root.SetArgs([]string{"version"})

	if err := root.Execute(); !errors.Is(err, wantErr) {
		t.Fatalf("Execute() error = %v, want %v", err, wantErr)
	}
}

type failingWriter struct {
	err error
}

func (w failingWriter) Write([]byte) (int, error) {
	return 0, w.err
}
