import React, { useEffect, useMemo, useState, useContext, useCallback } from "react";
import { useLocation } from "react-router-dom";
import RecommendationBox from "./RecommendationBox";
import "../styles/recommendation.css";
import { BookContext } from "../components/BookContext";

// Constants
const API_BASE = import.meta.env.VITE_API_BASE || "";
const ENDPOINTS = {
  SEARCH: `${API_BASE}/api/search/generate`,
  BOOK_RECOMMENDATIONS: `${API_BASE}/api/book-recommendations/generate`,
  RANDOM_RECOMMENDATIONS: `${API_BASE}/api/book-recommendations/random`,
  BOOKSHELF: `${API_BASE}/api/bookshelf`
};

const PAGINATION = {
  PAGE_SIZE: 10
};

// Utility functions
const createBookKey = (title = "", author = "Unknown", extra = {}) => {
  const cleanTitle = String(title).trim().toLowerCase();
  const cleanAuthor = String(author).trim().toLowerCase();

  // Prefer title+author when available to match bookshelf items consistently
  if (cleanTitle || cleanAuthor) {
    return `${cleanTitle}|${cleanAuthor}`;
  }

  // Fallback: include additional fields to avoid collisions for items missing title/author
  const cleanGenre = String(extra.genre ?? "").trim().toLowerCase();
  const cleanPublished = extra.published != null && !Number.isNaN(Number(extra.published))
    ? String(Number(extra.published))
    : "";
  const cleanDescription = String(extra.description ?? "").trim().toLowerCase().slice(0, 80);

  return `${cleanTitle}|${cleanAuthor}|${cleanGenre}|${cleanPublished}|${cleanDescription}`;
};

const getAuthHeaders = (token) => ({
  "Content-Type": "application/json",
  ...(token && { Authorization: `Bearer ${token}` })
});

// Custom hooks for better separation of concerns
const useAuth = () => {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  return {
    token: user?.token || null,
    isAuthenticated: !!user?.token
  };
};

const useRecommendationData = (locationState) => {
  const { books } = useContext(BookContext);
  const isFromReview = locationState?.from === "review";
  const isFromNavbar = !locationState || (!locationState.from && !locationState.genre && !locationState.pageAmount && !locationState.yearPublished);
  const reviewedBook = isFromReview ? books?.find(book => book._id === locationState?.bookId) : null;

  const recommendationParams = useMemo(() => ({
    genre: reviewedBook?.genre || locationState?.genre || "Fantasy",
    pageAmount: Number(locationState?.pageAmount ?? 300),
    yearPublished: Number(locationState?.yearPublished ?? 2015),
    author: reviewedBook?.author || locationState?.author,
    rating: reviewedBook?.rating?.stars || locationState?.stars || 0
  }), [reviewedBook, locationState]);

  return {
    isFromReview,
    isFromNavbar,
    reviewedBook,
    recommendationParams
  };
};

const useBookState = () => {
  const { books, setBooks } = useContext(BookContext);
  const [addedKeys, setAddedKeys] = useState(() => {
    const keys = new Set();
    books?.forEach(book => keys.add(createBookKey(book.title, book.author, {
      genre: book.genre,
      published: book.published,
      description: book.description,
    })));
    return keys;
  });

  // Keep addedKeys in sync with bookshelf changes
  useEffect(() => {
    const keys = new Set();
    books?.forEach(book => keys.add(createBookKey(book.title, book.author, {
      genre: book.genre,
      published: book.published,
      description: book.description,
    })));
    setAddedKeys(keys);
  }, [books]);

  return { books, setBooks, addedKeys };
};

export default function Recommendations() {
  const { state } = useLocation();
  const { token } = useAuth();
  const { isFromReview, isFromNavbar, reviewedBook, recommendationParams } = useRecommendationData(state);
  const { books, setBooks, addedKeys } = useBookState();

  // Component state
  const [recommendations, setRecommendations] = useState([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addingBookId, setAddingBookId] = useState("");
  const [isFetching, setIsFetching] = useState(false);

  // Simple pagination logic - show 10 books per page
  const currentPageRecommendations = useMemo(() => {
    if (!recommendations.length) {
      return [];
    }

    const startIndex = currentPage * PAGINATION.PAGE_SIZE;
    const endIndex = startIndex + PAGINATION.PAGE_SIZE;

    return recommendations.slice(startIndex, endIndex);
  }, [recommendations, currentPage]);

  useEffect(() => {
    let alive = true;

    // Prevent multiple simultaneous requests
    if (isFetching) {
      return;
    }

    (async () => {
      try {
        setIsFetching(true);
        setLoading(true);
        setError("");

        // Choose endpoint and payload based on how user accessed recommendations
        let endpoint, payload;

        if (isFromReview && reviewedBook) {
          // Use personalized recommendations based on reviewed book
          endpoint = ENDPOINTS.BOOK_RECOMMENDATIONS;
          payload = {
            title: reviewedBook.title,
            author: reviewedBook.author,
            rating: recommendationParams.rating,
            genre: reviewedBook.genre
          };
        } else if (isFromNavbar) {
          // Use random recommendations when accessed from navbar
          endpoint = ENDPOINTS.RANDOM_RECOMMENDATIONS;
          payload = {}; // No payload needed for random recommendations
        } else {
          // Use search-based recommendations
          endpoint = ENDPOINTS.SEARCH;
          payload = {
            genre: recommendationParams.genre,
            pageAmount: recommendationParams.pageAmount,
            yearPublished: recommendationParams.yearPublished
          };
        }


        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });


        if (!res.ok) {
          const errorText = await res.text();
          console.error("API Error:", errorText);
          throw new Error(errorText);
        }
        const data = await res.json();
        if (!alive) {
          return;
        }
        const recommendationsArray = Array.isArray(data) ? data : [];
        setRecommendations(recommendationsArray);
        setCurrentPage(0);
      } catch (e) {
        console.error("Recommendations fetch failed:", e);
        if (!alive) {
          return;
        }
        setError("Failed to load recommendations.");
        setRecommendations([]);
      } finally {
        if (alive) {
          setLoading(false);
          setIsFetching(false);
        }
      }
    })();
    return () => { alive = false; };
  }, [recommendationParams, token, isFromReview, isFromNavbar, reviewedBook?._id]);

  // Navigation handlers
  const handleNextPage = useCallback(() => {
    if (!recommendations.length) {
      return;
    }
    const totalPages = Math.ceil(recommendations.length / PAGINATION.PAGE_SIZE);
    setCurrentPage(prev => (prev + 1) % totalPages);
  }, [recommendations.length]);

  // Book management functions
  const addBookToShelf = useCallback(async (recommendation) => {
    const bookKey = createBookKey(recommendation.title, recommendation.author, {
      genre: recommendation.genre,
      published: recommendation.published,
      description: recommendation.description,
    });

    // Prevent duplicate requests or adding books already in shelf
    if (addingBookId === bookKey || addedKeys.has(bookKey)) {
      return;
    }

    try {
      setAddingBookId(bookKey);

      const bookPayload = {
        title: (recommendation.title || "").trim(),
        author: (recommendation.author || "Unknown").trim(),
        description: recommendation.description || "",
        booktheme: recommendation.booktheme || "",
        genre: recommendation.genre || "",
        published: recommendation.published && !Number.isNaN(Number(recommendation.published))
          ? Number(recommendation.published)
          : undefined,
        status: "TBR",
        notes: [],
        images: [],
      };

      const response = await fetch(ENDPOINTS.BOOKSHELF, {
        method: "POST",
        headers: getAuthHeaders(token),
        body: JSON.stringify(bookPayload),
      });

      if (!response.ok) {
        if (response.status === 409) {
          // Book already exists - mark as added without showing error
          setAddedKeys(prev => new Set(prev).add(bookKey));
          return;
        }
        throw new Error(`HTTP ${response.status}: ${await response.text()}`);
      }

      const newBook = await response.json();
      setBooks(prev => [newBook, ...prev]);
      setAddedKeys(prev => new Set(prev).add(bookKey));
    } catch (error) {
      console.error("Failed to add book to shelf:", error);
      // Could show inline error message here if needed
    } finally {
      setAddingBookId("");
    }
  }, [addingBookId, addedKeys, setBooks, token]);

  // Render helpers
  const renderHeader = () => {
    const totalPages = Math.ceil(recommendations.length / PAGINATION.PAGE_SIZE);
    const currentPageNumber = currentPage + 1;

    return (
      <div className="rec-header">
        <div>
          <h1 className="rec-title">📚 Bookish Suggestions</h1>
          {isFromReview && reviewedBook && (
            <p className="rec-subtitle">
              Based on your review of "{reviewedBook.title}" by {reviewedBook.author} ({recommendationParams.rating}/5 stars)
            </p>
          )}
          {isFromNavbar && (
            <p className="rec-subtitle">
              Discover amazing books across various genres - handpicked just for you!
            </p>
          )}
          {!loading && recommendations.length > 0 && (
            <div className="rec-page-info">
              <span>Page {currentPageNumber} of {totalPages}</span>
              <span>•</span>
              <span>{recommendations.length} total recommendations</span>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={handleNextPage}
          className="rec-nav-btn"
          aria-label={`Show next page (${totalPages > 0 ? `page ${currentPageNumber + 1 > totalPages ? 1 : currentPageNumber + 1}` : 'no pages available'})`}
          title={`Show next page${totalPages > 0 ? ` (${currentPageNumber + 1 > totalPages ? 'back to page 1' : `page ${currentPageNumber + 1}`})` : ''}`}
          disabled={!recommendations.length}
        >
          <span>➡️</span> Next Page
        </button>
      </div>
    );
  };

  const renderRecommendations = () => {


    if (loading) {
      return <div className="rec-loading"><p>Loading recommendations…</p></div>;
    }

    if (!currentPageRecommendations.length) {
      return (
        <div className="rec-no-results">
          <p>{error || "No recommendations available at the moment."}</p>
        </div>
      );
    }

    return currentPageRecommendations.map((recommendation, index) => {
      const bookKey = createBookKey(recommendation.title, recommendation.author, {
        genre: recommendation.genre,
        published: recommendation.published,
        description: recommendation.description,
      });
      const isAdded = addedKeys.has(bookKey);
      const isAdding = addingBookId === bookKey;

      return (
        <RecommendationBox
          key={`${recommendation.title}-${recommendation.author}-${currentPage}-${index}`}
          title={recommendation.title}
          author={recommendation.author}
          genre={recommendation.genre}
          description={recommendation.description}
          booktheme={recommendation.booktheme}
          published={recommendation.published}
          onAdd={() => addBookToShelf(recommendation)}
          adding={isAdding}
          added={isAdded}
        />
      );
    });
  };

  return (
    <section>
      <div className="rec-page">
        {renderHeader()}
        <div className="rec-grid">
          {renderRecommendations()}
        </div>
      </div>
    </section>
  );
}
