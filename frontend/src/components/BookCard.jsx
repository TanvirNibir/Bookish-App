import { useState, useCallback, useMemo } from "react";
import BookModal from "./BookModal";
import "../styles/mainPage.css";

// Constants
const STATUS_CLASS_MAP = {
  TBR: "tbr",
  Reading: "reading",
  Read: "read"
};

const DISPLAY_CONFIG = {
  TITLE_PREVIEW_LENGTH: 20,
  FALLBACK_TEXT: "BK"
};

// Utility functions
const getStatusClass = (status) => {
  if (!status) return "";
  return STATUS_CLASS_MAP[status] || "";
};

const getTitlePreview = (title) => {
  if (!title) return DISPLAY_CONFIG.FALLBACK_TEXT;
  // For vertical display, show clean title
  const maxLength = 12; // Reasonable length for vertical display
  if (title.length <= maxLength) {
    return title.toUpperCase();
  }
  // Show first part of title with ellipsis
  return title.slice(0, maxLength - 3).toUpperCase() + "...";
};

export default function BookCard({ book, onMarkAsRead }) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleOpenModal = useCallback(() => {
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const statusClass = useMemo(() => getStatusClass(book.status), [book.status]);
  const titlePreview = useMemo(() => getTitlePreview(book.title), [book.title]);

  return (
    <>
      <div className="book-card">
        <div
          className="book-shape"
          onClick={handleOpenModal}
          title="Open book actions"
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleOpenModal();
            }
          }}
          aria-label={`Open details for ${book.title || 'book'}`}
        >
          <div className="cover-placeholder">
            {titlePreview}
          </div>
        </div>
        {book.status && (
          <div className={`book-status-badge ${statusClass}`}>
            {book.status}
          </div>
        )}
      </div>

      {isModalOpen && (
        <BookModal
          book={book}
          onClose={handleCloseModal}
          onShelfRefresh={onMarkAsRead}
        />
      )}
    </>
  );
}
