import { useContext, useState, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { BookContext } from "../components/BookContext";
import { useNavigate } from "react-router-dom";
import "../styles/mainPage.css";

// Constants
const API_ENDPOINTS = {
  BOOKSHELF: "/api/bookshelf",
  BOOKSHELF_BY_ID: (id) => `/api/bookshelf/${id}`
};

const STATUS_OPTIONS = {
  TBR: "TBR",
  READING: "Reading",
  READ: "Read"
};

const STAR_RATINGS = [1, 2, 3, 4, 5];

const DEFAULT_RATING = {
  stars: 0,
  review: ""
};


// Utility functions
const getAuthToken = () => {
  try {
    const userStr = localStorage.getItem("user");
    if (!userStr) return null;
    const user = JSON.parse(userStr);
    return user?.token || null;
  } catch (error) {
    console.warn("Failed to parse user from localStorage:", error);
    return null;
  }
};

const cleanValue = (value) => {
  return String(value || "").trim() || null;
};

export default function BookModal({ book, onClose, onShelfRefresh }) {
  const { setBooks } = useContext(BookContext);
  const navigate = useNavigate();
  const [isBusy, setIsBusy] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);
  const [stars, setStars] = useState(book?.rating?.stars ?? 0);
  const [reviewText, setReviewText] = useState(book?.rating?.review ?? "");

  const token = getAuthToken();
  const id = book?._id;
  const isSaved = Boolean(id);

  const showMustBeSavedAlert = useCallback(() => {
    alert("Add this book to your shelf first.");
  }, []);


  // Display helpers
  const displayValues = useMemo(() => ({
    author: cleanValue(book?.author) || "Unknown",
    genre: cleanValue(book?.genre) || "—",
    theme: cleanValue(book?.booktheme) || "—",
    published: book?.published != null && !Number.isNaN(Number(book?.published))
      ? Number(book.published)
      : "—",
    description: cleanValue(book?.description) || "No description available."
  }), [book]);

  const addToShelf = useCallback(async () => {
    if (isBusy || !token) return;

    try {
      setIsBusy(true);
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
        status: STATUS_OPTIONS.TBR,
        notes: [],
        images: [],
      };

      const response = await fetch(API_ENDPOINTS.BOOKSHELF, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        if (response.status === 409) {
          alert("Book already exists in your shelf");
          onShelfRefresh?.();
          return;
        }
        const errorText = await response.text();
        throw new Error(errorText || "Failed to add to shelf");
      }

      const created = await response.json();
      setBooks((prev) => [created, ...prev]);
      onClose?.();
    } catch (error) {
      console.error("Add to shelf failed:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to add to shelf.";
      alert(errorMessage);
    } finally {
      setIsBusy(false);
    }
  }, [book, token, isBusy, setBooks, onClose, onShelfRefresh]);

  const updateStatus = useCallback(async (status) => {
    if (!id) return showMustBeSavedAlert();
    if (isBusy || !token) return;

    try {
      setIsBusy(true);
      const response = await fetch(API_ENDPOINTS.BOOKSHELF_BY_ID(id), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to update status");
      }

      const updated = await response.json();
      setBooks((prev) => prev.map((b) => (b._id === updated._id ? updated : b)));
      onClose?.();
    } catch (error) {
      console.error("Failed to update status:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to update status.";
      alert(errorMessage);
    } finally {
      setIsBusy(false);
    }
  }, [id, isBusy, token, showMustBeSavedAlert, setBooks, onClose]);

  const deleteBook = useCallback(async () => {
    if (!id) return showMustBeSavedAlert();
    if (isBusy || !token) return;

    try {
      setIsBusy(true);
      const response = await fetch(API_ENDPOINTS.BOOKSHELF_BY_ID(id), {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to delete book");
      }

      setBooks((prev) => prev.filter((b) => b._id !== id));
      onClose?.();
    } catch (error) {
      console.error("Failed to delete book:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to delete book.";
      alert(errorMessage);
    } finally {
      setIsBusy(false);
    }
  }, [id, isBusy, token, showMustBeSavedAlert, setBooks, onClose]);

  // Review flow
  const startReview = useCallback(() => {
    if (!isSaved) return showMustBeSavedAlert();
    setStars(book?.rating?.stars ?? DEFAULT_RATING.stars);
    setReviewText(book?.rating?.review ?? DEFAULT_RATING.review);
    setReviewMode(true);
  }, [isSaved, book, showMustBeSavedAlert]);

  const saveReviewAndMarkRead = useCallback(async (e) => {
    e.preventDefault();
    if (!id) return showMustBeSavedAlert();
    if (isBusy || !token) return;

    try {
      setIsBusy(true);
      const response = await fetch(API_ENDPOINTS.BOOKSHELF_BY_ID(id), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          status: STATUS_OPTIONS.READ,
          rating: {
            stars: Number(stars) || DEFAULT_RATING.stars,
            review: reviewText || DEFAULT_RATING.review
          },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to save review");
      }

      const updated = await response.json();
      setBooks((prev) =>
        prev.map((b) => (b._id === (updated?._id ?? id) ? updated : b))
      );

      setReviewMode(false);

      navigate("/recommendations", {
        state: {
          from: "review",
          bookId: updated?._id ?? id,
          title: updated?.title ?? book?.title,
          author: updated?.author ?? book?.author,
          stars: Number(stars) || DEFAULT_RATING.stars,
        },
      });
    } catch (error) {
      console.error("Failed to save review:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to save review.";
      alert(errorMessage);
    } finally {
      setIsBusy(false);
    }
  }, [id, isBusy, token, stars, reviewText, showMustBeSavedAlert, setBooks, navigate, book]);

  const Star = useCallback(({ value }) => (
    <button
      type="button"
      className={`star-btn ${value <= (Number(stars) || 0) ? "filled" : ""}`}
      onClick={() => setStars(value)}
      disabled={isBusy}
      aria-label={`${value} star${value === 1 ? "" : "s"}`}
      style={{
        fontSize: "1.4rem",
        lineHeight: 1,
        background: "none",
        border: "none",
        cursor: isBusy ? "not-allowed" : "pointer",
        opacity: isBusy ? 0.6 : 1,
        transition: "opacity 0.2s ease"
      }}
    >
      {value <= (Number(stars) || 0) ? "★" : "☆"}
    </button>
  ), [stars, isBusy]);

  // Action handlers
  const handleCloseModal = useCallback(() => {
    if (isBusy) return;
    onClose();
  }, [isBusy, onClose]);

  const handleModalClick = useCallback((e) => {
    e.stopPropagation();
  }, []);

  return createPortal(
    <div className="popup-overlay" onClick={handleCloseModal}>
      <div className="popup fancy-popup" onClick={handleModalClick}>
        {!reviewMode ? (
          <>
            {/* DETAILS SECTION */}
            <div className="popup-details-section">
              <div className="popup-title-row">
                <h3>{book?.title || "Untitled"}</h3>
                {isSaved ? (
                  <span className="popup-status-badge saved">Saved on shelf</span>
                ) : (
                  <span className="popup-status-badge search">Search result</span>
                )}
              </div>

              <div className="metadata-container">
                <div className="metadata-span">
                  <span className="icon">👤</span>
                  <span className="text">Author: {displayValues.author}</span>
                </div>
                <div className="metadata-span">
                  <span className="icon">🏷️</span>
                  <span className="text">Genre: {displayValues.genre}</span>
                </div>
                <div className="metadata-span">
                  <span className="icon">📅</span>
                  <span className="text">Published: {displayValues.published}</span>
                </div>
              </div>

              <div className="description-box">
                {displayValues.description}
              </div>
            </div>

            {/* ACTIONS SECTION */}
            <p className="popup-subtext">
              {isSaved
                ? "Choose a status, add notes, or delete 📖"
                : "This is a search result. Add it to your shelf first."}
            </p>

            <div className="status-buttons-container">
              {!isSaved ? (
                <button
                  className="status-btn read"
                  onClick={addToShelf}
                  disabled={isBusy}
                  type="button"
                >
                  ➕ Add to Shelf
                </button>
              ) : (
                <>
                  <button
                    className="status-btn tbr"
                    onClick={() => updateStatus(STATUS_OPTIONS.TBR)}
                    disabled={isBusy}
                    type="button"
                  >
                    🖊️ TBR
                  </button>
                  <button
                    className="status-btn reading"
                    onClick={() => updateStatus(STATUS_OPTIONS.READING)}
                    disabled={isBusy}
                    type="button"
                  >
                    👓 Reading
                  </button>
                  <button
                    className="status-btn read"
                    onClick={startReview}
                    disabled={isBusy}
                    title="Mark as Read with a review"
                    type="button"
                  >
                    ✔️ Read
                  </button>
                  <button
                    className="status-btn notes"
                    onClick={() => navigate(`/notes/${id}`)}
                    disabled={isBusy}
                    type="button"
                  >
                    📝 Notes
                  </button>
                  <button
                    className="status-btn delete"
                    onClick={deleteBook}
                    disabled={isBusy}
                    type="button"
                  >
                    🗑️ Delete
                  </button>
                </>
              )}
            </div>

            <button
              className="close-btn"
              onClick={handleCloseModal}
              disabled={isBusy}
              type="button"
            >
              ✖
            </button>
          </>
        ) : (
          <form onSubmit={saveReviewAndMarkRead}>
            <h3>Review: {book?.title}</h3>
            <p className="popup-subtext">Rate 0–5 stars and add a short review.</p>

            <div className="star-rating-container">
              {STAR_RATINGS.map((value) => (
                <Star key={value} value={value} />
              ))}
              <span className="rating-display">{Number(stars) || 0}/5</span>
            </div>

            <textarea
              rows={4}
              placeholder="Write a quick thought…"
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              disabled={isBusy}
            />

            <div className="status-buttons-container">
              <button
                type="button"
                className="status-btn tbr"
                onClick={() => setReviewMode(false)}
                disabled={isBusy}
              >
                ← Back
              </button>
              <button
                type="button"
                className="status-btn reading"
                onClick={() => updateStatus(STATUS_OPTIONS.READ)}
                disabled={isBusy}
                title="Mark as Read without review"
              >
                Skip review
              </button>
              <button
                type="submit"
                className="status-btn read"
                disabled={isBusy}
              >
                {isBusy ? "Saving…" : "Save & Mark Read"}
              </button>
            </div>

            <button
              className="close-btn"
              onClick={handleCloseModal}
              disabled={isBusy}
              type="button"
            >
              ✖
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
