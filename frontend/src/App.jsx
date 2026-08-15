import React, { useState, useEffect, useRef, useCallback } from "react";
import { ensureSignedIn } from "./firebase.js";
import { createRoom, joinRoom, getRoom, fetchMoreMovies, connectRoomSocket } from "./api.js";
import Home from "./components/Home.jsx";
import Lobby from "./components/Lobby.jsx";
import MatchModal from "./components/MatchModal.jsx";

export default function App() {
  const [screen, setScreen] = useState("home"); // home | room
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [roomCode, setRoomCode] = useState("");
  const [memberId, setMemberId] = useState("");
  const [memberName, setMemberName] = useState("");
  const [members, setMembers] = useState([]);
  const [deck, setDeck] = useState([]);
  const [index, setIndex] = useState(0);
  const [votes, setVotes] = useState({});
  const [matches, setMatches] = useState([]);
  const [activeMatch, setActiveMatch] = useState(null);

  const socketRef = useRef(null);
  const pageRef = useRef(1);

  useEffect(() => {
    ensureSignedIn().catch((e) => console.error("anonymous sign-in failed", e));
  }, []);

  function handleSocketMessage(msg) {
    if (msg.type === "member_joined" || msg.type === "member_left") {
      setMembers(msg.members || []);
    }
    if (msg.type === "vote_update") {
      setVotes((prev) => ({
        ...prev,
        [msg.movieId]: { ...(prev[msg.movieId] || {}), [msg.memberId]: msg.liked },
      }));
    }
    if (msg.type === "match") {
      setMatches((prev) => [...prev, msg.movie]);
      setActiveMatch(msg.movie);
    }
  }

  function openSocket(code, mId, mName) {
    const { socket, sendSwipe } = connectRoomSocket(code, mId, mName, handleSocketMessage);
    socketRef.current = { socket, sendSwipe };
  }

  async function handleCreateRoom(hostName) {
    setBusy(true);
    setError("");
    try {
      const res = await createRoom(hostName);
      setRoomCode(res.roomCode);
      setMemberId(res.memberId);
      setMemberName(hostName);
      setDeck(res.deck);
      setIndex(0);
      setMembers([{ id: res.memberId, name: hostName, online: true }]);
      openSocket(res.roomCode, res.memberId, hostName);
      setScreen("room");
    } catch (e) {
      setError(e.message || "Could not create a room. Is the backend running?");
    } finally {
      setBusy(false);
    }
  }

  async function handleJoinRoom(code, name) {
    setBusy(true);
    setError("");
    try {
      const joined = await joinRoom(code, name);
      const room = joined.room;
      setRoomCode(code);
      setMemberId(joined.memberId);
      setMemberName(name);
      setDeck(room.deck || []);
      setVotes(room.votes || {});
      setMatches(room.matches || []);
      setMembers(room.members || []);
      setIndex(0);
      openSocket(code, joined.memberId, name);
      setScreen("room");
    } catch (e) {
      setError(e.message || "Could not join that room. Check the code and try again.");
    } finally {
      setBusy(false);
    }
  }

  const swipe = useCallback((movie, liked) => {
    socketRef.current?.sendSwipe(movie.id, liked);
    setIndex((i) => i + 1);
  }, []);

  const loadMore = useCallback(async () => {
    pageRef.current += 1;
    try {
      const res = await fetchMoreMovies(roomCode, pageRef.current);
      setDeck((prev) => [...prev, ...(res.added || [])]);
    } catch (e) {
      console.error("could not fetch more movies", e);
    }
  }, [roomCode]);

  function leaveRoom() {
    socketRef.current?.socket?.close();
    socketRef.current = null;
    setScreen("home");
    setRoomCode("");
    setDeck([]);
    setIndex(0);
    setVotes({});
    setMatches([]);
    setMembers([]);
    pageRef.current = 1;
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", justifyContent: "center", padding: "28px 16px" }}>
      {screen === "home" && (
        <Home onCreate={handleCreateRoom} onJoin={handleJoinRoom} busy={busy} error={error} />
      )}

      {screen === "room" && (
        <Lobby
          roomCode={roomCode}
          memberId={memberId}
          members={members}
          deck={deck}
          index={index}
          votes={votes}
          matches={matches}
          onSwipe={swipe}
          onLoadMore={loadMore}
          onLeave={leaveRoom}
        />
      )}

      {activeMatch && (
        <MatchModal movie={activeMatch} onClose={() => setActiveMatch(null)} />
      )}
    </div>
  );
}
