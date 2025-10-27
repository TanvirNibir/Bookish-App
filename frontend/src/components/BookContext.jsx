import { createContext, useContext, useEffect, useState, useCallback } from "react";

// Constants
const API_ENDPOINTS = {
  BOOKSHELF: "/api/bookshelfs"
};

const DEFAULT_CONTEXT_VALUE = {
  books: [],
  setBooks: () => { },
  loading: false,
  error: null,
  refreshBooks: async () => { },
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

const makeApiRequest = async (token) => {
  const response = await fetch(API_ENDPOINTS.BOOKSHELF, {
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new Error(`Failed to fetch bookshelf: ${errorText}`);
  }

  const data = await response.json().catch(() => []);
  return Array.isArray(data) ? data : [];
};

// Context
export const BookContext = createContext(DEFAULT_CONTEXT_VALUE);

export function BookProvider({ children }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshBooks = useCallback(async () => {
    const token = getAuthToken();

    if (!token) {
      setError("No authentication token found");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await makeApiRequest(token);
      setBooks(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to load books";
      setError(errorMessage);
      setBooks([]);
      console.error("Failed to refresh books:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBooks();
  }, [refreshBooks]);

  const contextValue = {
    books,
    setBooks,
    loading,
    error,
    refreshBooks
  };

  return (
    <BookContext.Provider value={contextValue}>
      {children}
    </BookContext.Provider>
  );
}

export const useBooks = () => {
  const context = useContext(BookContext);

  if (context === undefined) {
    throw new Error('useBooks must be used within a BookProvider');
  }

  return context;
};
