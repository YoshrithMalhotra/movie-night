package main

// RecordVote stores a member's swipe for a movie and reports whether that
// vote just pushed the movie past the room's majority threshold. "Majority"
// means more than half of the CURRENT room members have swiped right on the
// same movie -- it fires the moment that happens, even if some members
// haven't voted on that movie yet, since their vote can no longer change
// the outcome.
func (r *Room) RecordVote(movieID int, memberID string, liked bool) (yesCount int, isNewMatch bool) {
	r.mu.Lock()
	defer r.mu.Unlock()

	if r.Votes[movieID] == nil {
		r.Votes[movieID] = make(map[string]bool)
	}
	r.Votes[movieID][memberID] = liked

	yesCount = 0
	for _, v := range r.Votes[movieID] {
		if v {
			yesCount++
		}
	}

	threshold := len(r.Members)/2 + 1
	if len(r.Members) == 0 {
		return yesCount, false
	}

	alreadyMatched := false
	for _, m := range r.Matches {
		if m.ID == movieID {
			alreadyMatched = true
			break
		}
	}

	isNewMatch = !alreadyMatched && yesCount >= threshold
	if isNewMatch {
		for i := range r.Deck {
			if r.Deck[i].ID == movieID {
				r.Matches = append(r.Matches, r.Deck[i])
				break
			}
		}
	}

	return yesCount, isNewMatch
}
