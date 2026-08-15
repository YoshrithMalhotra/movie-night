package main

import (
	"context"
	"log"
	"os"

	firebase "firebase.google.com/go/v4"
	"google.golang.org/api/option"
)

// Store wraps a Firestore client. Kept deliberately thin: the Go process is
// the source of truth for live room state (in memory, in Room), Firestore
// is just where we checkpoint it so a restart doesn't lose an in-progress
// movie night.
type Store struct {
	ctx context.Context
	app *firebase.App
}

// NewStore returns nil (not an error) when Firebase credentials aren't
// configured, so the server can still run in "in-memory only" mode locally.
func NewStore() *Store {
	credPath := os.Getenv("FIREBASE_CREDENTIALS_PATH")
	if credPath == "" {
		log.Println("FIREBASE_CREDENTIALS_PATH not set, running without Firestore persistence")
		return nil
	}

	ctx := context.Background()
	app, err := firebase.NewApp(ctx, nil, option.WithCredentialsFile(credPath))
	if err != nil {
		log.Println("firebase init failed, continuing without persistence:", err)
		return nil
	}
	return &Store{ctx: ctx, app: app}
}

func (s *Store) SaveRoom(room *Room) {
	if s == nil {
		return
	}
	client, err := s.app.Firestore(s.ctx)
	if err != nil {
		log.Println("firestore client error:", err)
		return
	}
	defer client.Close()

	snapshot := room.Snapshot()
	_, err = client.Collection("rooms").Doc(room.Code).Set(s.ctx, snapshot)
	if err != nil {
		log.Println("firestore save error:", err)
	}
}

// LoadRoom rehydrates a room from Firestore, e.g. on backend restart when a
// client reconnects to a code the in-memory hub no longer has.
func (s *Store) LoadRoom(code string) (map[string]interface{}, bool) {
	if s == nil {
		return nil, false
	}
	client, err := s.app.Firestore(s.ctx)
	if err != nil {
		log.Println("firestore client error:", err)
		return nil, false
	}
	defer client.Close()

	doc, err := client.Collection("rooms").Doc(code).Get(s.ctx)
	if err != nil || !doc.Exists() {
		return nil, false
	}
	return doc.Data(), true
}
