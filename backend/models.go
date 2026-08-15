package main

import "sync"

// Movie is the trimmed-down shape the frontend actually needs, assembled
// from a couple of different TMDB endpoints (discover + watch/providers).
type Movie struct {
	ID          int      `json:"id"`
	Title       string   `json:"title"`
	Overview    string   `json:"overview"`
	PosterPath  string   `json:"posterPath"`
	ReleaseDate string   `json:"releaseDate"`
	VoteAverage float64  `json:"voteAverage"`
	Genres      []string `json:"genres"`
	Runtime     int      `json:"runtime,omitempty"`
	Providers   []string `json:"providers"` // e.g. ["Netflix", "Prime Video"]
}

type Member struct {
	ID     string `json:"id"`
	Name   string `json:"name"`
	Online bool   `json:"online"`
}

// Room holds all live state for one movie night. All access must go through
// the mutex since both HTTP handlers and websocket goroutines touch it.
type Room struct {
	mu sync.RWMutex

	Code    string             `json:"code"`
	Members map[string]*Member `json:"members"`
	Deck    []Movie            `json:"deck"`
	// Votes[movieID][memberID] = liked
	Votes   map[int]map[string]bool `json:"votes"`
	Matches []Movie                 `json:"matches"`

	clients map[string]*Client // memberID -> websocket client
}

func NewRoom(code string, deck []Movie) *Room {
	return &Room{
		Code:    code,
		Members: make(map[string]*Member),
		Deck:    deck,
		Votes:   make(map[int]map[string]bool),
		Matches: []Movie{},
		clients: make(map[string]*Client),
	}
}

// Snapshot returns a JSON-safe copy of room state for REST responses.
func (r *Room) Snapshot() map[string]interface{} {
	r.mu.RLock()
	defer r.mu.RUnlock()

	members := make([]*Member, 0, len(r.Members))
	for _, m := range r.Members {
		members = append(members, m)
	}

	return map[string]interface{}{
		"code":    r.Code,
		"members": members,
		"deck":    r.Deck,
		"votes":   r.Votes,
		"matches": r.Matches,
	}
}

func (r *Room) MajorityThreshold() int {
	r.mu.RLock()
	defer r.mu.RUnlock()
	return len(r.Members)/2 + 1
}
