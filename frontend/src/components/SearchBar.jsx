// src/components/SearchBar.jsx
import { useState, useMemo, useEffect } from "react";
import "../styles/mainPage.css";

const norm = (s) => String(s || "").trim().toLowerCase();

function SearchBar({
  search, setSearch,
  filters, setFilters,
  applyFilters, clearFilters,
  loading, error, results,
  onAddToShelf, addingId,
  onOpenBook,
  shelfBooks = [],
}) {
  const [open, setOpen] = useState(false);       // filters panel
  const [listOpen, setListOpen] = useState(true); // search results dropdown

  const canApply = useMemo(() => {
    const { genre, yearPublished, pageAmount } = filters || {};
    return Boolean(genre && yearPublished && pageAmount);
  }, [filters]);

  const isInShelf = (book) => {
    const t = norm(book.title);
    const a = norm(book.author);
    return shelfBooks.some((s) => norm(s.title) === t && norm(s.author) === a);
  };

  // 🔍 Shelf matches (live)
  const shelfMatches = useMemo(() => {
    const q = norm(search);
    if (!q) return [];
    return (shelfBooks || []).filter((b) => {
      const t = norm(b.title);
      const a = norm(b.author);
      const g = norm(b.genre);
      return t.includes(q) || a.includes(q) || g.includes(q);
    });
  }, [search, shelfBooks]);

  // 🔍 External results - only show backend results, don't filter by search
  const filteredResults = useMemo(() => {
    // Only show backend results when filters have been applied
    return Array.isArray(results) ? results : [];
  }, [results]);

  // Show results only when there's a search term OR backend results exist
  const hasAnyResults = useMemo(() => {
    const hasSearchTerm = Boolean(search);
    const hasBackendResults = Array.isArray(results) && results.length > 0;
    return hasSearchTerm || hasBackendResults;
  }, [search, results]);

  // Re-open the dropdown when new search/results appear
  useEffect(() => {
    if (hasAnyResults) setListOpen(true);
  }, [hasAnyResults]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleApply = async () => { await applyFilters(); setOpen(false); };
  const handleClear = async () => { await clearFilters(); setOpen(false); };

  return (
    <div
      className="search-bar"
      style={{ position: "fixed", display: "flex", gap: 8, alignItems: "center" }}
    >
      <input
        type="text"
        placeholder="Search books..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onFocus={() => setListOpen(true)}
        aria-label="Search books"
      />
      {search && (
        <button type="button" onClick={() => setSearch("")} aria-label="Clear search" title="Clear">
          ✕
        </button>
      )}

      <button
        type="button"
        className="filter-button"
        onClick={() => setOpen((s) => !s)}
        aria-expanded={open}
        aria-controls="search-filter-panel"
      >
        Filters
      </button>

      <style>
        {`
          /* Original Filter Panel Design */
          #search-filter-panel {
            position: relative;
            border-radius: 12px;
            overflow: hidden;
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.2);
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
          }
          
          #search-filter-panel::before {
            content: "";
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 3px;
            background: linear-gradient(90deg, #667eea, #764ba2, #667eea);
            background-size: 200% 100%;
            animation: shimmer 2s ease-in-out infinite;
          }
          
          @keyframes shimmer {
            0%, 100% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
          }
          
          #search-filter-panel > * {
            position: relative;
            z-index: 2;
          }
          
          .filter-fieldss, .filter-fieldsssss, .filter-fieldwsssss {
            display: flex;
            flex-direction: column;
            gap: 8px;
          }
          
          .filter-fieldss label, .filter-fieldsssss label, .filter-fieldwsssss label {
            font-weight: 600;
            color: #2d3748;
            font-size: 14px;
          }
          
          .filter-fieldss input, .filter-fieldsssss input, .filter-fieldwsssss input {
            padding: 12px 16px;
            border: 2px solid #e2e8f0;
            border-radius: 8px;
            font-size: 14px;
            transition: all 0.2s ease;
            background: #ffffff;
          }
          
          .filter-fieldss input:focus, .filter-fieldsssss input:focus, .filter-fieldwsssss input:focus {
            outline: none;
            border-color: #667eea;
            box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
            transform: translateY(-1px);
          }
          
          .filter-actionsw {
            display: flex;
            gap: 12px;
            margin-top: 8px;
          }
          
          .filter-actionsw button {
            flex: 1;
            padding: 12px 20px;
            border: none;
            border-radius: 8px;
            font-weight: 600;
            font-size: 14px;
            cursor: pointer;
            transition: all 0.2s ease;
          }
          
          .filter-actionsw button:first-child {
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
          }
          
          .filter-actionsw button:first-child:hover:not(:disabled) {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
          }
          
          .filter-actionsw button:last-child {
            background: #f7fafc;
            color: #4a5568;
            border: 1px solid #e2e8f0;
          }
          
          .filter-actionsw button:last-child:hover:not(:disabled) {
            background: #edf2f7;
            transform: translateY(-1px);
          }
          
          .filter-actionsw button:disabled {
            opacity: 0.6;
            cursor: not-allowed;
            transform: none;
          }
          
          .filter-errorrrs {
            background: #fed7d7;
            color: #c53030;
            padding: 12px;
            border-radius: 8px;
            font-size: 14px;
            font-weight: 500;
            border-left: 4px solid #fc8181;
          }

          /* Close button (filters) — class 'clo' */
          #search-filter-panel .clo {
            all: unset;
            position: absolute;
            top: 12px;
            right: 12px;
            width: 28px;
            height: 28px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            background: rgba(0, 0, 0, 0.05);
            color: #4a5568;
            font-size: 18px;
            line-height: 1;
            border-radius: 50%;
            z-index: 3;
            transition: all 0.2s ease;
          }
          #search-filter-panel .clo:hover { 
            background: rgba(0, 0, 0, 0.1); 
            transform: scale(1.1);
          }
          #search-filter-panel .clo:focus-visible {
            outline: 2px solid #667eea;
            outline-offset: 2px;
          }

          /* Results Dropdown */
          .dropdown-box {
            position: absolute;
            top: 110%;
            right: 0;
            max-height: 400px;
            max-width: 900px;
            overflow: auto;
            border: 1px solid rgba(0, 0, 0, 0.1);
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            border-radius: 12px;
            z-index: 999;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
            min-width: 380px;
          }
          
          .section-header {
            position: sticky;
            top: 0;
            background: linear-gradient(135deg, #f7fafc, #edf2f7);
            padding: 12px 16px;
            font-weight: 700;
            font-size: 14px;
            color: #2d3748;
            border-bottom: 1px solid rgba(0, 0, 0, 0.1);
          }
          
          .search-result-itemss {
            padding: 12px 16px;
            border-bottom: 1px solid rgba(0, 0, 0, 0.05);
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            transition: background-color 0.2s ease;
          }
          
          .search-result-itemss:hover {
            background-color: rgba(102, 126, 234, 0.05);
          }
          
          .search-result-itemss > div {
            flex: 1;
            min-width: 0;
          }
          
          .search-result-itemss > div > div:first-child {
            font-variant: small-caps;
            font-size: 14px;
            font-weight: 700;
            color: #2d3748;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            margin-bottom: 4px;
          }
          
          .search-result-itemss > div > div:last-child {
            font-size: 12px;
            color: #718096;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          
          .search-result-itemss > span {
            font-size: 11px;
            font-weight: 700;
            padding: 6px 12px;
            border-radius: 20px;
            background: linear-gradient(135deg, #48bb78, #38a169);
            color: white;
            white-space: nowrap;
            box-shadow: 0 2px 4px rgba(72, 187, 120, 0.3);
          }
          
          .result-add-btns {
            padding: 8px 16px;
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            border: none;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s ease;
          }
          
          .result-add-btns:hover:not(:disabled) {
            transform: translateY(-1px);
            box-shadow: 0 4px 8px rgba(102, 126, 234, 0.3);
          }
          
          .result-add-btns:disabled {
            background: #cbd5e0;
            cursor: not-allowed;
            transform: none;
          }

          /* Close button for search results dropdown */
          .dropdown-box .clo {
            position: absolute;
            top: 8px;
            right: 8px;
            background: rgba(0, 0, 0, 0.05);
            border: none;
            border-radius: 50%;
            width: 24px;
            height: 24px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            font-size: 14px;
            color: #4a5568;
            z-index: 1001;
            transition: all 0.2s ease;
          }
          
          .dropdown-box .clo:hover {
            background: rgba(0, 0, 0, 0.1);
            transform: scale(1.1);
          }
        `}
      </style>

      {open && (
        <div
          id="search-filter-panel"
          className="filter-panell"
          role="region"
          aria-label="Search filters"
          style={{
            position: "absolute",
            top: "110%",
            left: 0,
            padding: "1.5rem",
            paddingTop: "2.25rem", // space for the close button
            zIndex: 1000,
            display: "grid",
            gap: 8,
            minWidth: 300,
          }}
          tabIndex={-1}
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        >


          <button
            type="button"
            className="clo"
            aria-label="Close filters"
            title="Close"
            onClick={() => setOpen(false)}
          >
            ×
          </button>

          <label className="filter-fieldss" style={{ display: "grid", gap: 4 }}>
            <span>Genre</span>
            <input
              name="genre"
              value={filters.genre}
              onChange={handleChange}
              placeholder="e.g., Fantasy"
            />
          </label>

          <label className="filter-fieldsssss" style={{ display: "grid", gap: 4 }}>
            <span>Published Year</span>
            <input
              name="yearPublished"
              value={filters.yearPublished}
              onChange={handleChange}
              placeholder="e.g., 2020"
              inputMode="numeric"
            />
          </label>

          <label className="filter-fieldwsssss" style={{ display: "grid", gap: 4 }}>
            <span>Page Amount</span>
            <input
              name="pageAmount"
              value={filters.pageAmount}
              onChange={handleChange}
              placeholder="e.g., 300"
              inputMode="numeric"
            />
          </label>

          <div className="filter-actionsw" style={{ display: "flex", gap: 8 }}>
            <button type="button" onClick={handleApply} disabled={!canApply || loading}>
              {loading ? "Loading..." : "Apply"}
            </button>
            <button type="button" onClick={handleClear} disabled={loading}>
              Clear
            </button>
          </div>

          {error && (
            <div className="filter-errorrrs" role="alert" style={{ color: "#b00020" }}>
              {error}
            </div>
          )}
        </div>
      )}

      {/* 🔽 Unified dropdown shows BOTH sections at once */}
      {hasAnyResults && listOpen && (
        <div
          className="dropdown-box"
          role="listbox"
          aria-label="Search results"
          onKeyDown={(e) => e.key === "Escape" && setListOpen(false)}
        >
          {/* Close button for the results list */}
          <button
            type="button"
            className="clo"
            onClick={() => setListOpen(false)}
            aria-label="Close search results"
            title="Close"
          >
            ×
          </button>

          {/* --- Your shelf section (always show when searching) --- */}
          <div className="section-header">
            Your shelf • {shelfMatches.length} match{(shelfMatches.length === 1) ? "" : "es"}
          </div>
          {shelfMatches.length > 0 ? (
            shelfMatches.map((book, i) => {
              const key = book._id || book.id || `${book.title}-${book.author}-${i}`;
              return (
                <div key={`shelf-${key}`} className="search-result-itemss" role="option">
                  <div
                    onClick={() => onOpenBook?.(book)}
                    style={{ cursor: "pointer", flex: 1, minWidth: 0 }}
                    title="Open from your shelf"
                  >
                    <div style={{
                      fontVariant: "small-caps",
                      fontSize: 14,
                      fontWeight: 700,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}>
                      {book.title}
                    </div>
                    {(book.author || book.genre) && (
                      <div style={{
                        fontSize: 12,
                        opacity: 0.8,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}>
                        {book.author ?? "Unknown"}{book.genre ? ` • ${book.genre}` : ""}
                      </div>
                    )}
                  </div>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      padding: "4px 8px",
                      borderRadius: 6,
                      background: "#d7f5d7",
                      border: "1px solid #0a8a0a55",
                      whiteSpace: "nowrap",
                    }}
                    title="Already in your shelf"
                  >
                    In shelf ✓
                  </span>
                </div>
              );
            })
          ) : (
            <div className="search-result-itemss" role="option" aria-disabled="true">
              <em>No matches in your shelf</em>
            </div>
          )}

          {/* --- External results (only show when filters have been applied) --- */}
          {filteredResults.length > 0 && (
            <>
              <div className="section-header">Discover</div>
              {filteredResults.map((book, i) => {
                const key =
                  book._id ||
                  book.id ||
                  book.isbn ||
                  `${(book.title || "untitled").trim()}-${(book.author || "na").trim()}-${book.published ?? book.year ?? "y"}-${i}`;

                const inShelf = isInShelf(book);

                return (
                  <div key={`res-${key}`} className="search-result-itemss" role="option">
                    <div
                      onClick={() => onOpenBook?.(book)}
                      style={{ cursor: "pointer", flex: 1, minWidth: 0 }}
                      title="Open details"
                    >
                      <div style={{
                        fontVariant: "small-caps",
                        fontSize: 14,
                        fontWeight: 600,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}>
                        {book.title}
                      </div>
                      {book.author && (
                        <div style={{
                          fontSize: 12,
                          opacity: 0.8,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}>
                          {book.author}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      className="result-add-btns"
                      onClick={() => onAddToShelf(book)}
                      disabled={inShelf || addingId === key}
                      title={inShelf ? "Already in your shelf" : "Add to shelf"}
                    >
                      {inShelf ? "In shelf" : addingId === key ? "Adding..." : "Add"}
                    </button>
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default SearchBar;