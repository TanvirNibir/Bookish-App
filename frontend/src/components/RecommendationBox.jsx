import React from 'react';

// Utility functions for text and color handling
const clamp = (s = "", n = 240) => {
  const str = String(s || "");
  return str.length > n ? str.slice(0, n).trim() + "…" : str;
};

const safeHex = (hex) => {
  if (!hex) return "#8b8b8b";
  const v = String(hex).trim();
  return v.startsWith("#") ? v : `#${v}`;
};

// Genre color mapping for better visual distinction
const getGenreColor = (genre) => {
  const genreColors = {
    'fantasy': '#e91e63',
    'sci-fi': '#2196f3',
    'mystery': '#9c27b0',
    'romance': '#f44336',
    'thriller': '#ff9800',
    'horror': '#795548',
    'non-fiction': '#4caf50',
    'biography': '#607d8b',
    'history': '#3f51b5',
    'literature': '#673ab7',
    'poetry': '#ff5722',
    'drama': '#ffeb3b',
    'comedy': '#00bcd4',
    'adventure': '#8bc34a',
    'classic': '#9e9e9e'
  };

  const normalizedGenre = genre?.toLowerCase()?.replace(/\s+/g, '-');
  return genreColors[normalizedGenre] || '#667eea';
};

// Enhanced RecommendationBox with modern styling and animations
const RecommendationBox = ({
  title,
  author,
  genre,
  description,
  booktheme,
  published,
  onAdd,
  adding,
  added,
}) => {
  const chipColor = safeHex(booktheme);
  const genreColor = getGenreColor(genre);

  return (
    <div className="rec-item" role="article" aria-label={`Book recommendation: ${title} by ${author}`}>
      <div className="rec-item-content">
        <div className="rec-item-header">
          <h3 className="rec-item-title" title={title}>
            {title}
          </h3>
          <span
            className="rec-theme-dot"
            title={`Theme color: ${chipColor}`}
            style={{ background: chipColor }}
            aria-label={`Theme color ${chipColor}`}
          />
        </div>

        {author && (
          <p className="rec-item-author" title={author}>
            {author}
          </p>
        )}

        <div className="rec-item-meta">
          {genre && (
            <span
              className="rec-meta-tag rec-genre-tag"
              style={{
                background: `linear-gradient(135deg, ${genreColor}20, ${genreColor}40)`,
                borderColor: genreColor,
                color: genreColor
              }}
              title={`Genre: ${genre}`}
            >
              {genre}
            </span>
          )}
          {published != null && (
            <span className="rec-meta-tag rec-published-tag" title={`Published in ${published}`}>
              📅 {published}
            </span>
          )}
        </div>

        {description && (
          <p className="rec-item-desc" title={description}>
            {clamp(description, 280)}
          </p>
        )}

        <button
          type="button"
          className="rec-add-btn"
          onClick={onAdd}
          disabled={adding || added}
          aria-label={added ? "Already added to shelf" : adding ? "Adding to shelf..." : "Add to shelf"}
          title={added ? "Already in your shelf" : adding ? "Adding to shelf..." : "Add to shelf"}
        >
          {added ? (
            <>
              <span>✅</span> Added to Shelf
            </>
          ) : adding ? (
            <>
              <span>⏳</span> Adding...
            </>
          ) : (
            <>
              <span>📚</span> Add to Shelf
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default RecommendationBox;
