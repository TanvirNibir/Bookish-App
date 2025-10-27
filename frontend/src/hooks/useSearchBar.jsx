// src/hooks/useSearchBar.jsx - Enhanced UX Hook
import { useState, useCallback, useMemo, useRef } from "react";

const SEARCH_RECS_URL = "/api/search/generate";

const useSearchBar = ({ onBookAdded, onShelfRefresh } = {}) => {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ genre: "", yearPublished: "", pageAmount: "" });
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [addingId, setAddingId] = useState(null);
  const [lastSearchTime, setLastSearchTime] = useState(null);

  // Refs for cleanup
  const abortControllerRef = useRef(null);

  // Enhanced auth with error handling
  const getAuthData = useCallback(() => {
    try {
      const userData = localStorage.getItem("user");
      if (!userData) return { token: null, user: null };

      const user = JSON.parse(userData);
      return {
        token: user?.token || null,
        user: user || null
      };
    } catch (error) {
      console.error("Error parsing user data:", error);
      return { token: null, user: null };
    }
  }, []);

  const { token, user } = getAuthData();

  const applyFilters = useCallback(async () => {
    // Cancel previous request if still pending
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    setLoading(true);
    setError("");

    // Create new abort controller for this request
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const payload = {
        genre: (filters.genre || "").trim(),
        yearPublished: Number(filters.yearPublished),
        pageAmount: Number(filters.pageAmount),
      };

      // Validate payload
      if (!payload.genre || !payload.yearPublished || !payload.pageAmount) {
        throw new Error("Please fill in all filter fields");
      }

      if (!token) {
        throw new Error("Please log in to search for books");
      }

      const res = await fetch(SEARCH_RECS_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
        signal: abortController.signal,
      });

      if (!res.ok) {
        const errorText = await res.text();
        if (res.status === 401) {
          throw new Error("Session expired. Please log in again.");
        } else if (res.status === 429) {
          throw new Error("Too many requests. Please wait a moment and try again.");
        } else {
          throw new Error(errorText || `Request failed with status ${res.status}`);
        }
      }

      const data = await res.json();
      const resultsArray = Array.isArray(data) ? data : [];

      setResults(resultsArray);
      setLastSearchTime(new Date().toISOString());

      // Clear any previous errors
      setError("");

    } catch (e) {
      if (e.name === 'AbortError') {
        // Request was cancelled, don't update state
        return;
      }

      console.error("Search error:", e);
      setError(e?.message || "Something went wrong while searching");
      setResults([]);
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, [token, filters]);

  const clearFilters = useCallback(() => {
    // Cancel any pending requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setFilters({ genre: "", yearPublished: "", pageAmount: "" });
    setSearch("");
    setResults([]);
    setError("");
    setLastSearchTime(null);
  }, []);

  // Enhanced addToShelf with better error handling
  const addToShelf = useCallback(async (book) => {
    const key = book._id || book.id || `${book.title}-${book.author}-${book.published}`;

    // Prevent duplicate requests
    if (addingId === key) {
      return "adding";
    }

    setAddingId(key);

    try {
      const payload = {
        title: (book.title || "").trim(),
        author: (book.author || "Unknown").trim(),
        description: book.description || "",
        booktheme: book.booktheme || "",
        genre: book.genre || "",
        published:
          book.published != null && !Number.isNaN(Number(book.published))
            ? Number(book.published)
            : undefined,
        status: "TBR",
        notes: [],
        images: [],
      };

      // Validate required fields
      if (!payload.title || !payload.author) {
        throw new Error("Book title and author are required");
      }

      if (!token) {
        throw new Error("Please log in to add books to your shelf");
      }

      const res = await fetch("/api/bookshelf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorText = await res.text();
        if (res.status === 409) {
          // Book already exists
          onShelfRefresh?.();
          return "exists";
        } else if (res.status === 401) {
          throw new Error("Session expired. Please log in again.");
        } else {
          throw new Error(errorText || `Failed to add book (${res.status})`);
        }
      }

      const created = await res.json();
      onBookAdded?.(created);
      return "created";

    } catch (e) {
      console.error("Add to shelf failed:", e);
      // Show user-friendly error (could be enhanced with toast notifications)
      throw new Error(e?.message || "Failed to add book to shelf");
    } finally {
      setAddingId(null);
    }
  }, [token, onBookAdded, onShelfRefresh, addingId]);

  // Enhanced results filtering with debouncing
  const visibleResults = useMemo(() => {
    if (!search.trim()) return results;

    const searchTerm = search.trim().toLowerCase();
    return results.filter((b) => {
      const title = (b.title || "").toLowerCase();
      const author = (b.author || "").toLowerCase();
      const genre = (b.genre || "").toLowerCase();
      const description = (b.description || "").toLowerCase();

      return title.includes(searchTerm) ||
        author.includes(searchTerm) ||
        genre.includes(searchTerm) ||
        description.includes(searchTerm);
    });
  }, [results, search]);

  // Search statistics
  const searchStats = useMemo(() => {
    return {
      totalResults: results.length,
      filteredResults: visibleResults.length,
      lastSearchTime: lastSearchTime ? new Date(lastSearchTime).toLocaleTimeString() : null,
      hasFilters: Boolean(filters.genre || filters.yearPublished || filters.pageAmount)
    };
  }, [results.length, visibleResults.length, lastSearchTime, filters]);

  return {
    search, setSearch,
    filters, setFilters,
    applyFilters, clearFilters,
    loading, error,
    results: visibleResults,
    addToShelf, addingId,
    searchStats,
    isAuthenticated: Boolean(token),
    user
  };
};

export default useSearchBar;
