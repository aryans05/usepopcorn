import { useEffect, useState } from "react";
import StarRating from "./StarRating"; // Make sure StarRating is created correctly

const API_KEY = "c4a13def";

export default function App() {
  const [query, setQuery] = useState("");
  const [movies, setMovies] = useState([]);
  const [watched, setWatched] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [notification, setNotification] = useState("");

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      async function fetchMovies() {
        if (!query) {
          setMovies([]);
          setError("");
          return;
        }

        if (!navigator.onLine) {
          setError("Offline: Cannot fetch movies.");
          setMovies([]);
          return;
        }

        setIsLoading(true);
        setError("");

        try {
          const res = await fetch(
            `http://www.omdbapi.com/?apikey=${API_KEY}&s=${query}`
          );
          if (!res.ok) throw new Error("Something went wrong with the request");
          const data = await res.json();

          if (data.Response === "True") {
            setMovies(data.Search);
          } else {
            throw new Error(data.Error || "Movie not found");
          }
        } catch (err) {
          setError(err.message);
          setMovies([]);
        } finally {
          setIsLoading(false);
        }
      }

      if (query.length < 1) {
        setMovies([]);
        setError("");
        return;
      }

      fetchMovies();
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [query]);

  function handleSelectMovie(id) {
    setSelectedId((prevId) => (prevId === id ? null : id));
    setQuery(""); // Reset the search bar in NavBar
  }

  function handleCloseMovie() {
    setSelectedId(null);
  }

  function handleAddWatched(movieWithRating) {
    const alreadyWatched = watched.some(
      (m) => m.imdbID === movieWithRating.imdbID
    );

    if (alreadyWatched) {
      setNotification(
        `"${movieWithRating.Title}" is already in your watched list.`
      );
      setTimeout(() => setNotification(""), 3000);
      return;
    }

    setWatched((prev) => [...prev, movieWithRating]);
    setSelectedId(null);
    setNotification("");
  }

  function handleRemoveWatched(imdbID) {
    setWatched((prev) => prev.filter((movie) => movie.imdbID !== imdbID));
  }

  return (
    <>
      <NavBar>
        <Logo />
        <Search query={query} setQuery={setQuery} />
        <NumResults movies={movies} />
      </NavBar>

      {notification && <div className="notification">{notification}</div>}

      <Main>
        <Box>
          {isLoading ? (
            <Loader />
          ) : error ? (
            <ErrorMessage message={error} />
          ) : (
            <MovieList movies={movies} onSelectMovie={handleSelectMovie} />
          )}
        </Box>
        <Box>
          {selectedId ? (
            <MovieDetails
              selectedId={selectedId}
              onCloseMovie={handleCloseMovie}
              onAddWatched={handleAddWatched}
            />
          ) : (
            <>
              <WatchedSummary watched={watched} />
              <WatchedMoviesList
                watched={watched}
                onRemoveWatched={handleRemoveWatched}
              />
            </>
          )}
        </Box>
      </Main>
    </>
  );
}

function NavBar({ children }) {
  return <nav className="nav-bar">{children}</nav>;
}

function Logo() {
  return (
    <div className="logo">
      <span role="img" aria-label="popcorn">
        🍿
      </span>
      <h1>usePopcorn</h1>
    </div>
  );
}

function Search({ query, setQuery }) {
  return (
    <input
      className="search"
      type="text"
      placeholder="Search movies..."
      value={query}
      onChange={(e) => setQuery(e.target.value)}
    />
  );
}

function NumResults({ movies }) {
  return (
    <p className="num-results">
      Found <strong>{movies.length}</strong> results
    </p>
  );
}

function Main({ children }) {
  return <main className="main">{children}</main>;
}

function Box({ children }) {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <div className="box">
      <button className="btn-toggle" onClick={() => setIsOpen((open) => !open)}>
        {isOpen ? "–" : "+"}
      </button>
      {isOpen && children}
    </div>
  );
}

function MovieList({ movies, onSelectMovie }) {
  return (
    <ul className="list list-movies">
      {movies?.map((movie) => (
        <Movie key={movie.imdbID} movie={movie} onSelectMovie={onSelectMovie} />
      ))}
    </ul>
  );
}

function Movie({ movie, onSelectMovie }) {
  return (
    <li onClick={() => onSelectMovie(movie.imdbID)}>
      <img src={movie.Poster} alt={`${movie.Title} poster`} />
      <h3>{movie.Title}</h3>
      <p>
        <span>📋</span> {movie.Year}
      </p>
    </li>
  );
}

function MovieDetails({ selectedId, onCloseMovie, onAddWatched }) {
  const [movie, setMovie] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [userRating, setUserRating] = useState(0);

  useEffect(() => {
    async function fetchMovieDetails() {
      setIsLoading(true);
      const res = await fetch(
        `https://www.omdbapi.com/?apikey=${API_KEY}&i=${selectedId}`
      );
      const data = await res.json();
      setMovie(data);
      setIsLoading(false);
    }

    if (selectedId) {
      fetchMovieDetails();
    }
  }, [selectedId]);

  if (isLoading) return <p className="loader">Loading...</p>;

  const {
    Title,
    Year,
    Poster,
    Runtime,
    imdbRating,
    Plot,
    Released,
    Actors,
    Director,
    Genre,
  } = movie;

  function handleAdd() {
    const watchedMovie = {
      imdbID: selectedId,
      Title,
      Year,
      Poster: Poster !== "N/A" ? Poster : "fallback.jpg",
      imdbRating: Number(imdbRating),
      runtime: Runtime ? Number(Runtime.split(" ")[0]) : 0,
      userRating,
    };

    onAddWatched(watchedMovie);
    onCloseMovie();
    setUserRating(0);
  }

  return (
    <div className="details">
      <header>
        <button className="btn-back" onClick={onCloseMovie}>
          ←
        </button>
        <img src={Poster} alt={`Poster of ${Title}`} />
        <div className="details-overview">
          <h2>{Title}</h2>
          <p>
            {Released} • {Runtime}
          </p>
          <p>{Genre}</p>
          <p>
            <span>⭐</span> {imdbRating}
          </p>
        </div>
      </header>

      <section className="rating-section">
        <StarRating maxRating={10} onSetRating={setUserRating} />

        {userRating > 0 && (
          <button className="btn-add" onClick={handleAdd}>
            + Add to watch list
          </button>
        )}

        <p>
          <em>{Plot}</em>
        </p>
        <p>Starring {Actors}</p>
        <p>Directed by {Director}</p>
      </section>
    </div>
  );
}

function WatchedSummary({ watched }) {
  const average = (arr) =>
    arr.reduce((acc, val) => acc + val, 0) / arr.length || 0;
  const avgImdbRating = average(watched.map((m) => m.imdbRating));
  const avgUserRating = average(watched.map((m) => m.userRating));
  const avgRuntime = average(watched.map((m) => m.runtime));

  return (
    <div className="summary">
      <h2>Movies you watched</h2>
      <p>
        <span>#️⃣</span> {watched.length} movies
      </p>
      <p>
        <span>⭐</span> {avgImdbRating.toFixed(1)} IMDb
      </p>
      <p>
        <span>🌟</span> {avgUserRating.toFixed(1)} Your Rating
      </p>
      <p>
        <span>⏳</span> {avgRuntime.toFixed(0)} min
      </p>
    </div>
  );
}

function WatchedMoviesList({ watched, onRemoveWatched }) {
  return (
    <ul className="list">
      {watched.map((movie) => (
        <li key={movie.imdbID} className="watched-item">
          <img src={movie.Poster} alt={`${movie.Title} poster`} />
          <h3>{movie.Title}</h3>
          <div>
            <p>
              <span>⭐</span> {movie.imdbRating}
            </p>
            <p>
              <span>🌟</span> {movie.userRating}
            </p>
            <div className="runtime-remove">
              <p>
                <span>⏳</span> {movie.runtime} min
              </p>
              <button
                className="btn-remove"
                onClick={() => onRemoveWatched(movie.imdbID)}
              >
                &times;
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Loader() {
  return <p className="loader">Loading...</p>;
}

function ErrorMessage({ message }) {
  return (
    <p className="error">
      <span>⛔</span> {message}
    </p>
  );
}
