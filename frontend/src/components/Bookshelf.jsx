
import React, { useContext, useEffect, useMemo, useState, useCallback } from "react";
import { BookContext } from "../components/BookContext";
import BookCard from "./BookCard";
import Review from "./Review";
import "../styles/mainPage.css";

// Constants
const PAGINATION = {
  SLOTS_PER_PAGE: 16,
  DEFAULT_PAGE: 0
};

const FILTERS = {
  ALL: "ALL",
  TBR: "TBR",
  READING: "Reading",
  READ: "Read",
  NOTES: "Notes"
};

const STATUS_MAPPING = {
  "TO BE READ": "TBR",
  "IN PROGRESS": "READING"
};

const API_ENDPOINTS = {
  BOOKSHELF: "/api/bookshelf"
};

const FORM_CONFIG = {
  INITIAL_STATE: {
    title: "",
    author: "",
    description: "",
    booktheme: "",
    published: "",
    genre: ""
  },
  VALIDATION: {
    REQUIRED_FIELDS: ["title"]
  }
};

// Utility functions
const normalizeStatus = (status = "") => {
  const normalized = String(status).trim().toUpperCase();
  return STATUS_MAPPING[normalized] || normalized;
};

const getAuthHeaders = (token) => ({
  "Content-Type": "application/json",
  "Authorization": `Bearer ${token}`
});

const validateFormData = (form) => {
  if (!form.title.trim()) {
    return { isValid: false, error: "Title is required." };
  }
  return { isValid: true };
};

const createBookPayload = (form) => ({
  title: form.title.trim(),
  author: form.author.trim() || "Unknown",
  description: form.description.trim() || "No description provided.",
  booktheme: form.booktheme.trim() || "General",
  genre: form.genre.trim() || "General",
  published: Number.isFinite(Number(form.published)) ? Number(form.published) : 0,
  status: "TBR",
  notes: [],
  images: [],
  rating: { stars: 0, review: "" }
});

// UI Components
const AddBookFormModal = ({ form, isSubmitting, message, onFieldChange, onSubmit, onClose }) => (
  <div className="popup-overlay" onClick={onClose}>
    <div className="popup fancy-popup" onClick={(e) => e.stopPropagation()}>
      <div className="popup-title-row">
        <h3>Add Book</h3>
      </div>
      <form onSubmit={onSubmit}>
        <div className="popup-details-section">
          <FormField label="Title *" name="title" type="text" value={form.title} onChange={onFieldChange} placeholder="e.g., Atomic Habits" required />
          <FormField label="Author" name="author" type="text" value={form.author} onChange={onFieldChange} placeholder="e.g., James Clear" />
          <FormField label="Description" name="description" type="textarea" value={form.description} onChange={onFieldChange} placeholder="Short description..." rows={4} />
          <FormField label="Published Year" name="published" type="number" value={form.published} onChange={onFieldChange} placeholder="e.g., 2018" />
          <FormField label="Genre" name="genre" type="text" value={form.genre} onChange={onFieldChange} placeholder="e.g., Productivity" />
        </div>
        <div className="status-buttons-container">
          <button type="button" className="status-btn tbr" onClick={onClose} disabled={isSubmitting}>Cancel</button>
          <button type="submit" className="status-btn read" disabled={isSubmitting || !form.title.trim()}>{isSubmitting ? "Saving..." : "Add Book"}</button>
        </div>
        {message && (<p className="popup-subtext" style={{ marginTop: 8 }}>{message}</p>)}
        <button className="close-btn" onClick={onClose} disabled={isSubmitting} type="button">✖</button>
      </form>
    </div>
  </div>
);

const FormField = ({ label, name, type, value, onChange, placeholder, required, rows }) => (
  <label style={{ display: "grid", gap: 6 }}>
    <span style={{ fontWeight: 500, color: "#333" }}>{label}</span>
    {type === "textarea" ? (
      <textarea
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        style={{
          padding: "10px 12px",
          borderRadius: 8,
          border: "1px solid #ddd",
          resize: "vertical",
          fontFamily: "inherit",
          fontSize: "14px"
        }}
      />
    ) : (
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        style={{
          padding: "10px 12px",
          borderRadius: 8,
          border: "1px solid #ddd",
          fontFamily: "inherit",
          fontSize: "14px"
        }}
      />
    )}
  </label>
);

// Custom hooks
const useAuth = () => {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  return {
    token: user?.token || null,
    isAuthenticated: !!user?.token
  };
};

const useBookForm = () => {
  const [form, setForm] = useState(FORM_CONFIG.INITIAL_STATE);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const updateFormField = useCallback((field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  }, []);

  const resetForm = useCallback(() => {
    setForm(FORM_CONFIG.INITIAL_STATE);
    setMessage("");
  }, []);

  const validateForm = useCallback(() => {
    const validation = validateFormData(form);
    if (!validation.isValid) {
      setMessage(validation.error || "Invalid form data");
      return false;
    }
    setMessage("");
    return true;
  }, [form]);

  return {
    form,
    isSubmitting,
    message,
    updateFormField,
    resetForm,
    validateForm,
    setMessage,
    setIsSubmitting
  };
};

const useBookReview = () => {
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);

  const openReview = useCallback((book) => {
    if (!book?._id) {
      alert("Please add book to shelf first.");
      return;
    }
    setSelectedBook(book);
    setIsReviewOpen(true);
  }, []);

  const closeReview = useCallback(() => {
    setIsReviewOpen(false);
    setSelectedBook(null);
  }, []);

  return {
    isReviewOpen,
    selectedBook,
    openReview,
    closeReview
  };
};

export default function Bookshelf() {
  const { books, setBooks } = useContext(BookContext);
  const { token } = useAuth();
  const bookForm = useBookForm();
  const bookReview = useBookReview();

  // Component state
  const [currentPage, setCurrentPage] = useState(0);
  const [activeFilter, setActiveFilter] = useState(FILTERS.ALL);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Data fetching
  const fetchBookshelf = useCallback(async () => {
    if (!token) {
      console.warn("No auth token available for bookshelf fetch");
      return;
    }

    try {
      const response = await fetch(API_ENDPOINTS.BOOKSHELF, {
        headers: getAuthHeaders(token),
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => "Unknown error");
        throw new Error(`Failed to load bookshelf: ${errorText}`);
      }

      const data = await response.json().catch(() => []);
      setBooks(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to fetch bookshelf:", error);
      // Could add error state here if needed
    }
  }, [token, setBooks]);

  useEffect(() => {
    fetchBookshelf();
  }, [fetchBookshelf]);

  // Filtering logic
  const filteredBooks = useMemo(() => {
    switch (activeFilter) {
      case FILTERS.TBR:
        return books.filter(book => normalizeStatus(book.status) === "TBR");
      case FILTERS.READING:
        return books.filter(book => normalizeStatus(book.status) === "READING");
      case FILTERS.READ:
        return books.filter(book => normalizeStatus(book.status) === "READ");
      case FILTERS.NOTES:
        return books.filter(book => Array.isArray(book.notes) && book.notes.length > 0);
      case FILTERS.ALL:
      default:
        return books;
    }
  }, [books, activeFilter]);

  // Pagination logic
  const totalPages = Math.ceil(filteredBooks.length / PAGINATION.SLOTS_PER_PAGE) || 1;
  const currentPageBooks = useMemo(() => {
    const startIndex = currentPage * PAGINATION.SLOTS_PER_PAGE;
    const endIndex = startIndex + PAGINATION.SLOTS_PER_PAGE;
    return filteredBooks.slice(startIndex, endIndex);
  }, [filteredBooks, currentPage]);

  const displaySlots = useMemo(() => {
    const slots = [...currentPageBooks];
    while (slots.length < PAGINATION.SLOTS_PER_PAGE) {
      slots.push(null);
    }
    return slots;
  }, [currentPageBooks]);

  // Keep page in valid range
  useEffect(() => {
    const maxPage = Math.max(0, totalPages - 1);
    if (currentPage > maxPage) {
      setCurrentPage(PAGINATION.DEFAULT_PAGE);
    }
  }, [activeFilter, totalPages, currentPage]);

  // Navigation handlers
  const goToPreviousPage = useCallback(() => {
    setCurrentPage(prev => Math.max(PAGINATION.DEFAULT_PAGE, prev - 1));
  }, []);

  const goToNextPage = useCallback(() => {
    setCurrentPage(prev => Math.min(totalPages - 1, prev + 1));
  }, [totalPages]);

  const handleFilterChange = useCallback((newFilter) => {
    setActiveFilter(newFilter);
    setCurrentPage(PAGINATION.DEFAULT_PAGE); // Reset to first page when filter changes
  }, []);

  // Form handlers
  const handleFormFieldChange = useCallback((e) => {
    const { name, value } = e.target;
    bookForm.updateFormField(name, value);
  }, [bookForm]);

  const handleFormSubmit = useCallback(async (e) => {
    e.preventDefault();

    if (bookForm.isSubmitting || !bookForm.validateForm()) {
      return;
    }

    try {
      bookForm.setIsSubmitting(true);
      bookForm.setMessage("");

      const bookData = createBookPayload(bookForm.form);

      const response = await fetch(API_ENDPOINTS.BOOKSHELF, {
        method: "POST",
        headers: getAuthHeaders(token),
        body: JSON.stringify(bookData),
      });

      if (response.status === 409) {
        bookForm.setMessage("Already in your shelf ✓");
        await fetchBookshelf();
        setTimeout(handleFormClose, 800);
        return;
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to add book");
      }

      const newBook = await response.json();
      setBooks(prev => [newBook, ...prev]);
      bookForm.setMessage("Added ✓");
      setTimeout(handleFormClose, 800);
    } catch (error) {
      console.error("Failed to add book:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to add book";
      bookForm.setMessage(errorMessage);
    } finally {
      bookForm.setIsSubmitting(false);
    }
  }, [bookForm, token, fetchBookshelf, setBooks]);

  const handleFormClose = useCallback(() => {
    if (bookForm.isSubmitting) {
      return;
    }
    setIsFormOpen(false);
    bookForm.resetForm();
    setCurrentPage(PAGINATION.DEFAULT_PAGE);
  }, [bookForm]);

  const handleFormOpen = useCallback(() => {
    setIsFormOpen(true);
  }, []);

  // Render helper components
  const FilterButtons = useMemo(() => {
    const filterConfig = [
      { value: FILTERS.ALL, label: "📚 All" },
      { value: FILTERS.TBR, label: "🖊️ TBR" },
      { value: FILTERS.READING, label: "👓 Reading" },
      { value: FILTERS.READ, label: "✔️ Read" },
      { value: FILTERS.NOTES, label: "📝 Notes" }
    ];

    return (
      <div className="mainpage-filters" style={{ alignItems: 'center' }}>
        {filterConfig.map(({ value, label }) => (
          <button
            key={value}
            className={activeFilter === value ? "active" : ""}
            onClick={() => handleFilterChange(value)}
            type="button"
          >
            {label}
          </button>
        ))}
        <div style={{ marginLeft: 'auto' }}>
          <button type="button" className="status-btn read" onClick={handleFormOpen} disabled={bookForm.isSubmitting}>+ Add Book</button>
        </div>
      </div>
    );
  }, [activeFilter, handleFilterChange]);

  const BookshelfGrid = useMemo(() => (
    <div className="bookshelf">
      <h2 className="shelf-title">Bookshelf</h2>
      <div className="shelf-container">
        {displaySlots.map((book, index) => (
          <div key={book?._id || book?.id || `empty-${index}`} className="book-slot">
            {book ? (
              <div className="book-sideways-fixed">
                <BookCard
                  book={book}
                  onMarkAsRead={() => bookReview.openReview(book)}
                />
              </div>
            ) : (
              <div className="empty-slot" />
            )}
          </div>
        ))}
      </div>
    </div>
  ), [displaySlots, bookReview.openReview]);

  const PaginationControls = useMemo(() => (
    <div className="shelf-nav">
      <button
        className="nav-btn"
        onClick={goToPreviousPage}
        disabled={currentPage === PAGINATION.DEFAULT_PAGE}
        aria-label="Previous page"
        type="button"
      >
        ◀
      </button>
      <span className="page-indicator">
        {filteredBooks.length ? currentPage + 1 : PAGINATION.DEFAULT_PAGE}/{totalPages}
      </span>
      <button
        className="nav-btn"
        onClick={goToNextPage}
        disabled={currentPage >= totalPages - 1}
        aria-label="Next page"
        type="button"
      >
        ▶
      </button>
    </div>
  ), [currentPage, totalPages, filteredBooks.length, goToPreviousPage, goToNextPage]);

  return (
    <div>
      {FilterButtons}
      {BookshelfGrid}
      {PaginationControls}

      {isFormOpen && (
        <AddBookFormModal
          form={bookForm.form}
          isSubmitting={bookForm.isSubmitting}
          message={bookForm.message}
          onFieldChange={handleFormFieldChange}
          onSubmit={handleFormSubmit}
          onClose={handleFormClose}
        />
      )}

      {bookReview.isReviewOpen && (
        <div className="popup-overlay" onClick={bookReview.closeReview}>
          <div className="popup" onClick={(e) => e.stopPropagation()}>
            <Review
              open={bookReview.isReviewOpen}
              bookTitle={bookReview.selectedBook?.title}
              initialStars={bookReview.selectedBook?.rating?.stars ?? 0}
              initialReview={bookReview.selectedBook?.rating?.review ?? ""}
              onClose={bookReview.closeReview}
              onSave={() => { }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
