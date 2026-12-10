package main

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

type Server struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	Host      string    `json:"host"`
	User      string    `json:"user"`
	Port      int       `json:"port"`
	AddedAt   time.Time `json:"addedAt"`
}

type ServerService struct {
	path string
	mu   sync.Mutex
}

func NewServerService() (*ServerService, error) {
	configDir, err := os.UserConfigDir()
	if err != nil {
		return nil, fmt.Errorf("find user config directory: %w", err)
	}
	return newServerService(filepath.Join(configDir, "fleet", "servers.json")), nil
}

func newServerService(path string) *ServerService {
	return &ServerService{path: path}
}

func (s *ServerService) ListServers() ([]Server, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.read()
}

func (s *ServerService) AddServer(name, host, user string, port int) (Server, error) {
	name = strings.TrimSpace(name)
	host = strings.TrimSpace(host)
	user = strings.TrimSpace(user)
	if name == "" || host == "" || user == "" {
		return Server{}, errors.New("name, host, and username are required")
	}
	if port < 1 || port > 65535 {
		return Server{}, errors.New("port must be between 1 and 65535")
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	servers, err := s.read()
	if err != nil {
		return Server{}, err
	}
	for _, server := range servers {
		if strings.EqualFold(server.Name, name) {
			return Server{}, fmt.Errorf("a server named %q already exists", name)
		}
	}

	id, err := newServerID()
	if err != nil {
		return Server{}, fmt.Errorf("create server ID: %w", err)
	}
	server := Server{
		ID:      id,
		Name:    name,
		Host:    host,
		User:    user,
		Port:    port,
		AddedAt: time.Now().UTC(),
	}
	servers = append(servers, server)
	if err := s.write(servers); err != nil {
		return Server{}, err
	}
	return server, nil
}

func (s *ServerService) DeleteServer(id string) error {
	if strings.TrimSpace(id) == "" {
		return errors.New("server ID is required")
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	servers, err := s.read()
	if err != nil {
		return err
	}
	for index, server := range servers {
		if server.ID == id {
			servers = append(servers[:index], servers[index+1:]...)
			return s.write(servers)
		}
	}
	return fmt.Errorf("server %q was not found", id)
}

func (s *ServerService) read() ([]Server, error) {
	data, err := os.ReadFile(s.path)
	if errors.Is(err, os.ErrNotExist) {
		return []Server{}, nil
	}
	if err != nil {
		return nil, fmt.Errorf("read server inventory: %w", err)
	}

	var servers []Server
	if err := json.Unmarshal(data, &servers); err != nil {
		return nil, fmt.Errorf("parse server inventory: %w", err)
	}
	if servers == nil {
		servers = []Server{}
	}
	return servers, nil
}

func (s *ServerService) write(servers []Server) error {
	data, err := json.MarshalIndent(servers, "", "  ")
	if err != nil {
		return fmt.Errorf("encode server inventory: %w", err)
	}
	if err := os.MkdirAll(filepath.Dir(s.path), 0700); err != nil {
		return fmt.Errorf("create server inventory directory: %w", err)
	}
	if err := os.WriteFile(s.path, data, 0600); err != nil {
		return fmt.Errorf("write server inventory: %w", err)
	}
	return nil
}

func newServerID() (string, error) {
	var id [16]byte
	if _, err := rand.Read(id[:]); err != nil {
		return "", err
	}
	return hex.EncodeToString(id[:]), nil
}
