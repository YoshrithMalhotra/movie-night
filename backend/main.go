package main

import (
	"encoding/json"
	"log"
	"math/rand"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/cors"
	"github.com/google/uuid"
)

func main() {
	rand.Seed(time.Now().UnixNano())

	tmdb := NewTMDBClient()
	if tmdb.token == "" {
		log.Println("WARNING: TMDB_TOKEN is not set, movie deck requests will fail")
	}
	store := NewStore()
	hub := NewHub(tmdb, store)

	r := chi.NewRouter()

	origins := strings.Split(envOr("ALLOWED_ORIGINS", "http://localhost:5173"), ",")
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   origins,
		AllowedMethods:   []string{"GET", "POST", "OPTIONS"},
		AllowedHeaders:   []string{"Content-Type"},
		AllowCredentials: true,
	}))

	r.Post("/api/rooms", createRoomHandler(hub, tmdb))
	r.Post("/api/rooms/{code}/join", joinRoomHandler(hub))
	r.Get("/api/rooms/{code}", getRoomHandler(hub))
	r.Get("/api/rooms/{code}/more", moreMoviesHandler(hub, tmdb))
	r.Get("/api/rooms/{code}/ws", wsHandler(hub))
	r.Get("/api/health", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("ok"))
	})

	port := envOr("PORT", "8080")
	log.Println("movie night backend listening on :" + port)
	log.Fatal(http.ListenAndServe(":"+port, r))
}

func writeJSON(w http.ResponseWriter, status int, v interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func newRoomCode() string {
	const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
	b := make([]byte, 5)
	for i := range b {
		b[i] = chars[rand.Intn(len(chars))]
	}
	return string(b)
}

type createRoomReq struct {
	HostName string `json:"hostName"`
	GenreID  int    `json:"genreId"`
}

func createRoomHandler(hub *Hub, tmdb *TMDBClient) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req createRoomReq
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.HostName == "" {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "hostName is required"})
			return
		}

		deck, err := tmdb.DiscoverDeck(req.GenreID, 1)
		if err != nil {
			log.Println("tmdb discover error:", err)
			writeJSON(w, http.StatusBadGateway, map[string]string{"error": "could not build movie deck"})
			return
		}

		code := newRoomCode()
		room := hub.CreateRoom(code, deck)

		memberID := uuid.NewString()
		room.mu.Lock()
		room.Members[memberID] = &Member{ID: memberID, Name: req.HostName, Online: false}
		room.mu.Unlock()

		writeJSON(w, http.StatusCreated, map[string]interface{}{
			"roomCode": code,
			"memberId": memberID,
			"deck":     deck,
		})
	}
}

type joinRoomReq struct {
	Name string `json:"name"`
}

func joinRoomHandler(hub *Hub) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		code := strings.ToUpper(chi.URLParam(r, "code"))
		room, ok := hub.GetRoom(code)
		if !ok {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "room not found"})
			return
		}

		var req joinRoomReq
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.Name == "" {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "name is required"})
			return
		}

		memberID := uuid.NewString()
		room.mu.Lock()
		room.Members[memberID] = &Member{ID: memberID, Name: req.Name, Online: false}
		room.mu.Unlock()

		writeJSON(w, http.StatusOK, map[string]interface{}{
			"memberId": memberID,
			"room":     room.Snapshot(),
		})
	}
}

func getRoomHandler(hub *Hub) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		code := strings.ToUpper(chi.URLParam(r, "code"))
		room, ok := hub.GetRoom(code)
		if !ok {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "room not found"})
			return
		}
		writeJSON(w, http.StatusOK, room.Snapshot())
	}
}

// moreMoviesHandler appends another page of TMDB results to a room's deck,
// e.g. once everyone has swiped through the first batch with no match.
func moreMoviesHandler(hub *Hub, tmdb *TMDBClient) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		code := strings.ToUpper(chi.URLParam(r, "code"))
		room, ok := hub.GetRoom(code)
		if !ok {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "room not found"})
			return
		}

		page, _ := strconv.Atoi(r.URL.Query().Get("page"))
		if page < 1 {
			page = 2
		}
		more, err := tmdb.DiscoverDeck(0, page)
		if err != nil {
			writeJSON(w, http.StatusBadGateway, map[string]string{"error": "could not fetch more movies"})
			return
		}

		room.mu.Lock()
		room.Deck = append(room.Deck, more...)
		room.mu.Unlock()

		writeJSON(w, http.StatusOK, map[string]interface{}{"added": more})
	}
}

func wsHandler(hub *Hub) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		code := strings.ToUpper(chi.URLParam(r, "code"))
		memberID := r.URL.Query().Get("memberId")
		memberName := r.URL.Query().Get("name")
		if memberID == "" {
			http.Error(w, "memberId query param required", http.StatusBadRequest)
			return
		}
		hub.ServeWS(w, r, code, memberID, memberName)
	}
}
