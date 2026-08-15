const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

async function post(path, body) {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

async function get(path) {
  const res = await fetch(`${API_URL}${path}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export function createRoom(hostName, genreId = 0) {
  return post("/api/rooms", { hostName, genreId });
}

export function joinRoom(code, name) {
  return post(`/api/rooms/${code}/join`, { name });
}

export function getRoom(code) {
  return get(`/api/rooms/${code}`);
}

export function fetchMoreMovies(code, page) {
  return get(`/api/rooms/${code}/more?page=${page}`);
}

// Opens a WebSocket for a room and wires up a handler for incoming
// messages. Returns { socket, sendSwipe } so the caller can push swipes and
// close the connection on unmount.
export function connectRoomSocket(code, memberId, memberName, onMessage) {
  const wsUrl = API_URL.replace(/^http/, "ws");
  const socket = new WebSocket(
    `${wsUrl}/api/rooms/${code}/ws?memberId=${encodeURIComponent(memberId)}&name=${encodeURIComponent(memberName)}`
  );

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch (e) {
      console.error("bad ws message", e);
    }
  };

  function sendSwipe(movieId, liked) {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: "swipe", movieId, memberId, liked }));
    }
  }

  return { socket, sendSwipe };
}
