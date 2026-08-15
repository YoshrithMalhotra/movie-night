package main

import (
	"encoding/json"
	"log"
	"net/http"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	// Rooms are joined by code, not by origin, so we allow cross-origin
	// upgrades here and rely on the REST layer's CORS allowlist for the
	// rest of the API. Tighten this if you deploy publicly.
	CheckOrigin: func(r *http.Request) bool { return true },
}

type Client struct {
	conn     *websocket.Conn
	send     chan []byte
	roomCode string
	memberID string
}

type Hub struct {
	mu    sync.RWMutex
	rooms map[string]*Room
	tmdb  *TMDBClient
	store *Store // Firestore persistence, may be nil if unconfigured
}

func NewHub(tmdb *TMDBClient, store *Store) *Hub {
	return &Hub{rooms: make(map[string]*Room), tmdb: tmdb, store: store}
}

func (h *Hub) GetRoom(code string) (*Room, bool) {
	h.mu.RLock()
	defer h.mu.RUnlock()
	r, ok := h.rooms[code]
	return r, ok
}

func (h *Hub) CreateRoom(code string, deck []Movie) *Room {
	h.mu.Lock()
	defer h.mu.Unlock()
	room := NewRoom(code, deck)
	h.rooms[code] = room
	return room
}

type wsMessage struct {
	Type     string `json:"type"`
	MovieID  int    `json:"movieId,omitempty"`
	MemberID string `json:"memberId,omitempty"`
	Liked    bool   `json:"liked,omitempty"`
}

// broadcast sends a JSON payload to every connected client in a room.
func (h *Hub) broadcast(room *Room, payload interface{}) {
	data, err := json.Marshal(payload)
	if err != nil {
		log.Println("broadcast marshal error:", err)
		return
	}
	room.mu.RLock()
	defer room.mu.RUnlock()
	for _, c := range room.clients {
		select {
		case c.send <- data:
		default:
			// slow consumer, drop rather than block the room
		}
	}
}

// ServeWS upgrades the connection and pumps messages for one member.
func (h *Hub) ServeWS(w http.ResponseWriter, r *http.Request, roomCode, memberID, memberName string) {
	room, ok := h.GetRoom(roomCode)
	if !ok {
		http.Error(w, "room not found", http.StatusNotFound)
		return
	}

	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Println("ws upgrade error:", err)
		return
	}

	client := &Client{conn: conn, send: make(chan []byte, 16), roomCode: roomCode, memberID: memberID}

	room.mu.Lock()
	room.clients[memberID] = client
	if room.Members[memberID] == nil {
		room.Members[memberID] = &Member{ID: memberID, Name: memberName, Online: true}
	} else {
		room.Members[memberID].Online = true
	}
	room.mu.Unlock()

	h.broadcast(room, map[string]interface{}{"type": "member_joined", "member": room.Members[memberID], "members": snapshotMembers(room)})
	if h.store != nil {
		go h.store.SaveRoom(room)
	}

	go client.writePump()
	client.readPump(h, room)
}

func snapshotMembers(room *Room) []*Member {
	room.mu.RLock()
	defer room.mu.RUnlock()
	out := make([]*Member, 0, len(room.Members))
	for _, m := range room.Members {
		out = append(out, m)
	}
	return out
}

func (c *Client) writePump() {
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()
	for {
		select {
		case msg, ok := <-c.send:
			if !ok {
				c.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}
			if err := c.conn.WriteMessage(websocket.TextMessage, msg); err != nil {
				return
			}
		case <-ticker.C:
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

func (c *Client) readPump(h *Hub, room *Room) {
	defer func() {
		room.mu.Lock()
		delete(room.clients, c.memberID)
		if m, ok := room.Members[c.memberID]; ok {
			m.Online = false
		}
		room.mu.Unlock()
		h.broadcast(room, map[string]interface{}{"type": "member_left", "memberId": c.memberID, "members": snapshotMembers(room)})
		c.conn.Close()
	}()

	for {
		_, data, err := c.conn.ReadMessage()
		if err != nil {
			return
		}
		var msg wsMessage
		if err := json.Unmarshal(data, &msg); err != nil {
			continue
		}
		if msg.Type != "swipe" {
			continue
		}

		yesCount, isMatch := room.RecordVote(msg.MovieID, c.memberID, msg.Liked)

		h.broadcast(room, map[string]interface{}{
			"type":     "vote_update",
			"movieId":  msg.MovieID,
			"memberId": c.memberID,
			"liked":    msg.Liked,
			"yesCount": yesCount,
		})

		if isMatch {
			room.mu.RLock()
			var matched Movie
			for _, m := range room.Matches {
				if m.ID == msg.MovieID {
					matched = m
				}
			}
			room.mu.RUnlock()
			h.broadcast(room, map[string]interface{}{"type": "match", "movie": matched})
		}

		if h.store != nil {
			go h.store.SaveRoom(room)
		}
	}
}
