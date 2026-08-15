package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"time"
)

const tmdbBase = "https://api.themoviedb.org/3"

type TMDBClient struct {
	token  string
	region string
	http   *http.Client
}

func NewTMDBClient() *TMDBClient {
	return &TMDBClient{
		token:  os.Getenv("TMDB_TOKEN"),
		region: envOr("TMDB_REGION", "US"),
		http:   &http.Client{Timeout: 8 * time.Second},
	}
}

func envOr(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func (c *TMDBClient) get(path string, out interface{}) error {
	req, err := http.NewRequest("GET", tmdbBase+path, nil)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+c.token)
	req.Header.Set("Accept", "application/json")

	resp, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("tmdb request failed: %s (%s)", resp.Status, path)
	}
	return json.NewDecoder(resp.Body).Decode(out)
}

type tmdbGenre struct {
	ID   int    `json:"id"`
	Name string `json:"name"`
}

var genreCache map[int]string

func (c *TMDBClient) genreMap() (map[int]string, error) {
	if genreCache != nil {
		return genreCache, nil
	}
	var res struct {
		Genres []tmdbGenre `json:"genres"`
	}
	if err := c.get("/genre/movie/list?language=en-US", &res); err != nil {
		return nil, err
	}
	genreCache = make(map[int]string)
	for _, g := range res.Genres {
		genreCache[g.ID] = g.Name
	}
	return genreCache, nil
}

type tmdbDiscoverResult struct {
	Results []struct {
		ID            int     `json:"id"`
		Title         string  `json:"title"`
		Overview      string  `json:"overview"`
		PosterPath    string  `json:"poster_path"`
		ReleaseDate   string  `json:"release_date"`
		VoteAverage   float64 `json:"vote_average"`
		GenreIDs      []int   `json:"genre_ids"`
	} `json:"results"`
}

// DiscoverDeck builds a swipe deck from TMDB's discover endpoint. genreID is
// optional (0 = no filter); page lets the frontend paginate for "more
// movies" once a deck runs out.
func (c *TMDBClient) DiscoverDeck(genreID int, page int) ([]Movie, error) {
	genres, err := c.genreMap()
	if err != nil {
		return nil, err
	}

	if page < 1 {
		page = 1
	}
	path := fmt.Sprintf(
		"/discover/movie?language=en-US&sort_by=popularity.desc&include_adult=false&page=%d&watch_region=%s&with_watch_monetization_types=flatrate",
		page, c.region,
	)
	if genreID > 0 {
		path += fmt.Sprintf("&with_genres=%d", genreID)
	}

	var res tmdbDiscoverResult
	if err := c.get(path, &res); err != nil {
		return nil, err
	}

	deck := make([]Movie, 0, len(res.Results))
	for _, m := range res.Results {
		var genreNames []string
		for _, gid := range m.GenreIDs {
			if name, ok := genres[gid]; ok {
				genreNames = append(genreNames, name)
			}
		}
		providers, _ := c.WatchProviders(m.ID)
		deck = append(deck, Movie{
			ID:          m.ID,
			Title:       m.Title,
			Overview:    m.Overview,
			PosterPath:  m.PosterPath,
			ReleaseDate: m.ReleaseDate,
			VoteAverage: m.VoteAverage,
			Genres:      genreNames,
			Providers:   providers,
		})
	}
	return deck, nil
}

type tmdbWatchProvidersResult struct {
	Results map[string]struct {
		Flatrate []struct {
			ProviderName string `json:"provider_name"`
		} `json:"flatrate"`
	} `json:"results"`
}

// WatchProviders returns the flatrate (subscription) streaming services a
// movie is available on in the configured region.
func (c *TMDBClient) WatchProviders(movieID int) ([]string, error) {
	var res tmdbWatchProvidersResult
	if err := c.get(fmt.Sprintf("/movie/%d/watch/providers", movieID), &res); err != nil {
		return nil, err
	}
	regionData, ok := res.Results[c.region]
	if !ok {
		return []string{}, nil
	}
	names := make([]string, 0, len(regionData.Flatrate))
	for _, p := range regionData.Flatrate {
		names = append(names, p.ProviderName)
	}
	return names, nil
}
