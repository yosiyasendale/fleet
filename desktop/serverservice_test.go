package main

import (
	"os"
	"path/filepath"
	"testing"
)

func TestServerServicePersistsInventory(t *testing.T) {
	path := filepath.Join(t.TempDir(), "config", "servers.json")
	service := newServerService(path)

	if servers, err := service.ListServers(); err != nil || len(servers) != 0 {
		t.Fatalf("ListServers() = %v, %v; want empty list and nil error", servers, err)
	}

	added, err := service.AddServer("production", "example.test", "deploy", 2222)
	if err != nil {
		t.Fatalf("AddServer() error = %v", err)
	}
	if added.ID == "" || added.AddedAt.IsZero() {
		t.Fatalf("AddServer() returned incomplete server: %+v", added)
	}

	reopened := newServerService(path)
	servers, err := reopened.ListServers()
	if err != nil {
		t.Fatalf("ListServers() after reopen error = %v", err)
	}
	if len(servers) != 1 ||
		servers[0].ID != added.ID ||
		servers[0].Name != added.Name ||
		servers[0].Host != added.Host ||
		servers[0].User != added.User ||
		servers[0].Port != added.Port ||
		!servers[0].AddedAt.Equal(added.AddedAt) {
		t.Fatalf("ListServers() after reopen = %+v, want [%+v]", servers, added)
	}
}

func TestServerServiceRejectsInvalidAndDuplicateServers(t *testing.T) {
	service := newServerService(filepath.Join(t.TempDir(), "servers.json"))
	cases := []struct {
		label string
		name  string
		host  string
		user  string
		port  int
	}{
		{label: "missing name", host: "example.test", user: "deploy", port: 22},
		{label: "missing host", name: "production", user: "deploy", port: 22},
		{label: "missing user", name: "production", host: "example.test", port: 22},
		{label: "zero port", name: "production", host: "example.test", user: "deploy", port: 0},
		{label: "large port", name: "production", host: "example.test", user: "deploy", port: 65536},
	}
	for _, test := range cases {
		t.Run(test.label, func(t *testing.T) {
			if _, err := service.AddServer(test.name, test.host, test.user, test.port); err == nil {
				t.Fatal("AddServer() error = nil, want validation error")
			}
		})
	}

	if _, err := service.AddServer("production", "example.test", "deploy", 22); err != nil {
		t.Fatalf("AddServer() error = %v", err)
	}
	if _, err := service.AddServer("PRODUCTION", "other.test", "root", 22); err == nil {
		t.Fatal("AddServer() error = nil, want duplicate name error")
	}
}

func TestServerServiceReportsCorruptInventory(t *testing.T) {
	path := filepath.Join(t.TempDir(), "servers.json")
	if err := os.WriteFile(path, []byte("{"), 0600); err != nil {
		t.Fatal(err)
	}

	if _, err := newServerService(path).ListServers(); err == nil {
		t.Fatal("ListServers() error = nil, want parse error")
	}
}

func TestServerServiceDeletesServer(t *testing.T) {
	service := newServerService(filepath.Join(t.TempDir(), "servers.json"))
	server, err := service.AddServer("production", "example.test", "deploy", 22)
	if err != nil {
		t.Fatalf("AddServer() error = %v", err)
	}
	if err := service.DeleteServer(server.ID); err != nil {
		t.Fatalf("DeleteServer() error = %v", err)
	}
	servers, err := service.ListServers()
	if err != nil {
		t.Fatalf("ListServers() error = %v", err)
	}
	if len(servers) != 0 {
		t.Fatalf("ListServers() = %+v after delete, want empty list", servers)
	}
	if err := service.DeleteServer(server.ID); err == nil {
		t.Fatal("DeleteServer() error = nil for unknown server, want error")
	}
}
