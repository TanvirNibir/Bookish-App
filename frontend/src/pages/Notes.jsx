import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import "../styles/note.css";

// Constants
const API_ENDPOINTS = {
  NOTES: "/api/bookshelfs/notes",
  IMAGES: "/api/bookshelfs/images",
  BOOKSHELF: "/api/bookshelfs",
  BOOKSHELF_ALT: "/api/bookshelf",
  BOOK: "/api/book"
};

const CONFIG = {
  MAX_UPLOAD_BYTES: 200000 * 1024, // 200MB
  NOTE_PREVIEW_LENGTH: 240,
  BOOK_ENDPOINTS: [API_ENDPOINTS.BOOKSHELF, API_ENDPOINTS.BOOKSHELF_ALT, API_ENDPOINTS.BOOK]
};

// Utility functions
const getAuthToken = () => {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  return user?.token || null;
};

const makeApiRequest = async (method, url, body = null) => {
  const token = getAuthToken();

  const response = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();

  if (!response.ok) {
    throw new Error(text || `${response.status} ${response.statusText}`);
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const readFileAsDataURL = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

// API service layer
const notesApi = {
  get: (bookId) => makeApiRequest("GET", `${API_ENDPOINTS.NOTES}/${bookId}`),
  create: (bookId, data) => makeApiRequest("POST", `${API_ENDPOINTS.NOTES}/${bookId}`, data),
  update: (bookId, id, data) => makeApiRequest("PUT", `${API_ENDPOINTS.NOTES}/${bookId}/${id}`, data),
  remove: (bookId, id) => makeApiRequest("DELETE", `${API_ENDPOINTS.NOTES}/${bookId}/${id}`),
};

const imagesApi = {
  get: (bookId) => makeApiRequest("GET", `${API_ENDPOINTS.IMAGES}/${bookId}`),
  create: (bookId, data) => makeApiRequest("POST", `${API_ENDPOINTS.IMAGES}/${bookId}`, data),
  update: (bookId, id, data) => makeApiRequest("PUT", `${API_ENDPOINTS.IMAGES}/${bookId}/${id}`, data),
  remove: (bookId, id) => makeApiRequest("DELETE", `${API_ENDPOINTS.IMAGES}/${bookId}/${id}`),
};

// Custom hooks
const useBook = (bookId) => {
  const [book, setBook] = useState({ _id: bookId, title: "This Book" });

  useEffect(() => {
    const fetchBook = async () => {
      const token = getAuthToken();
      if (!token) {
        return;
      }

      for (const endpoint of CONFIG.BOOK_ENDPOINTS) {
        try {
          const response = await fetch(`${endpoint}/${bookId}`, {
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`,
            },
          });

          if (response.ok) {
            const bookData = await response.json();
            if (bookData?.title) {
              setBook(bookData);
              break;
            }
          }
        } catch (error) {
          console.warn(`Failed to fetch book from ${endpoint}:`, error);
        }
      }
    };

    fetchBook();
  }, [bookId]);

  return book;
};

const useNotes = (bookId) => {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotes = useCallback(async () => {
    try {
      setLoading(true);
      const notesData = await notesApi.get(bookId);
      setNotes(Array.isArray(notesData) ? notesData : []);
    } catch (error) {
      console.error("Failed to fetch notes:", error);
      setNotes([]);
    } finally {
      setLoading(false);
    }
  }, [bookId]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const addNote = useCallback((newNote) => {
    setNotes(prev => Array.isArray(newNote) ? newNote : [newNote, ...prev]);
  }, []);

  const updateNote = useCallback((noteId, updatedNote) => {
    setNotes(prev => prev.map(note =>
      note._id === noteId ? { ...note, ...updatedNote } : note
    ));
  }, []);

  const removeNote = useCallback((noteId) => {
    setNotes(prev => prev.filter(note => note._id !== noteId));
  }, []);

  return { notes, loading, addNote, updateNote, removeNote, refetch: fetchNotes };
};

const useImages = (bookId) => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editNames, setEditNames] = useState({});
  const [renameBusy, setRenameBusy] = useState(new Set());
  const [editingIds, setEditingIds] = useState(new Set());

  const initializeEditNames = useCallback((imageList) => {
    const editNamesMap = {};
    imageList?.forEach(img => {
      editNamesMap[img._id || img.id] = img.name || "";
    });
    setEditNames(editNamesMap);
  }, []);

  const fetchImages = useCallback(async () => {
    try {
      setLoading(true);
      const imagesData = await imagesApi.get(bookId);
      const imageList = Array.isArray(imagesData) ? imagesData : [];
      setImages(imageList);
      initializeEditNames(imageList);
    } catch (error) {
      console.error("Failed to fetch images:", error);
      setImages([]);
      setEditNames({});
    } finally {
      setLoading(false);
    }
  }, [bookId, initializeEditNames]);

  useEffect(() => {
    fetchImages();
  }, [fetchImages]);

  const updateImages = useCallback((newImages) => {
    const imageList = Array.isArray(newImages) ? newImages : [];
    setImages(imageList);
    initializeEditNames(imageList);
  }, [initializeEditNames]);

  const updateEditName = useCallback((imageId, name) => {
    setEditNames(prev => ({ ...prev, [imageId]: name }));
  }, []);

  const setEditing = useCallback((imageId, isEditing) => {
    setEditingIds(prev => {
      const next = new Set(prev);
      if (isEditing) next.add(imageId); else next.delete(imageId);
      return next;
    });
  }, []);

  const setRenameBusyState = useCallback((imageId, isBusy) => {
    setRenameBusy(prev => {
      const newSet = new Set(prev);
      if (isBusy) {
        newSet.add(imageId);
      } else {
        newSet.delete(imageId);
      }
      return newSet;
    });
  }, []);

  return {
    images,
    loading,
    editNames,
    renameBusy,
    editingIds,
    updateImages,
    updateEditName,
    setRenameBusyState,
    setEditing,
    refetch: fetchImages
  };
};

const useNoteForm = () => {
  const [editingNote, setEditingNote] = useState(null);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [date, setDate] = useState("");
  const [page, setPage] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openNewNote = useCallback(() => {
    setEditingNote(null);
    setNoteTitle("");
    setNoteContent("");
    setDate("");
    setPage("");
    setIsModalOpen(true);
  }, []);

  const openEditNote = useCallback((note) => {
    setEditingNote(note);
    setNoteTitle(note.title || "");
    setNoteContent(note.text ?? note.preview ?? "");
    setDate(note.date ? String(note.date).slice(0, 10) : "");
    setPage(note.page || "");
    setIsModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setEditingNote(null);
    setNoteTitle("");
    setNoteContent("");
    setDate("");
    setPage("");
  }, []);

  const isFormValid = useMemo(() => {
    return noteTitle.trim() && noteContent.trim();
  }, [noteTitle, noteContent]);

  return {
    editingNote,
    noteTitle,
    noteContent,
    date,
    page,
    isModalOpen,
    isFormValid,
    setNoteTitle,
    setNoteContent,
    setDate,
    setPage,
    openNewNote,
    openEditNote,
    closeModal
  };
};

export default function Notes() {
  const { bookId } = useParams();
  const book = useBook(bookId);
  const { notes, loading: loadingNotes, addNote, updateNote, removeNote } = useNotes(bookId);
  const { images, loading: loadingImages, editNames, renameBusy, editingIds, updateImages, updateEditName, setRenameBusyState, setEditing } = useImages(bookId);
  const noteForm = useNoteForm();

  // Component state
  const [noteSearch, setNoteSearch] = useState("");
  const [showImageModal, setShowImageModal] = useState(false);
  const [viewImage, setViewImage] = useState(null);

  // Business logic functions
  const handleSaveNote = useCallback(async () => {
    if (!noteForm.isFormValid) {
      return;
    }

    const payload = {
      title: noteForm.noteTitle.trim(),
      text: noteForm.noteContent.trim(),
      date: noteForm.date || new Date().toISOString().slice(0, 10),
      ...(noteForm.page ? { page: Number(noteForm.page) } : {}),
    };

    try {
      if (noteForm.editingNote?._id) {
        const updated = await notesApi.update(bookId, noteForm.editingNote._id, payload);
        updateNote(noteForm.editingNote._id, updated);
      } else {
        const updatedArr = await notesApi.create(bookId, payload);
        addNote(updatedArr);
      }
      noteForm.closeModal();
    } catch (error) {
      console.error("Failed to save note:", error);
      alert(error.message || "Note action failed");
    }
  }, [bookId, noteForm, updateNote, addNote]);

  const handleDeleteNote = useCallback(async (noteId) => {
    try {
      await notesApi.remove(bookId, noteId);
      removeNote(noteId);
    } catch (error) {
      console.error("Failed to delete note:", error);
      alert(error.message || "Failed to delete note");
    }
  }, [bookId, removeNote]);

  // Image handling functions
  const uploadImage = useCallback(async (file) => {
    if (file.size > CONFIG.MAX_UPLOAD_BYTES) {
      alert(`Image too large (${Math.round(file.size / 1024)} KB).`);
      return null;
    }

    try {
      const src = await readFileAsDataURL(file);
      const payload = {
        src,
        name: file.name,
        date: new Date().toISOString()
      };
      return await imagesApi.create(bookId, payload);
    } catch (error) {
      console.error("Failed to upload image:", error);
      throw error;
    }
  }, [bookId]);

  const handleImageUpload = useCallback(async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      const updatedImages = await uploadImage(file);
      if (updatedImages) {
        updateImages(updatedImages);
        setShowImageModal(false);
      }
    } catch (error) {
      alert(error.message || "Upload failed");
    }
  }, [uploadImage, updateImages]);

  const handleImageDrop = useCallback(async (event) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (!file) {
      return;
    }

    try {
      const updatedImages = await uploadImage(file);
      if (updatedImages) {
        updateImages(updatedImages);
        setShowImageModal(false);
      }
    } catch (error) {
      alert(error.message || "Upload failed");
    }
  }, [uploadImage, updateImages]);

  const handleImageRename = useCallback(async (imageId) => {
    const id = String(imageId);
    const image = images.find(img => String(img._id || img.id) === id);
    if (!image) {
      console.error("Image not found for rename:", imageId);
      return;
    }

    const newName = (editNames[id] ?? "").trim();
    if (newName === (image.name || "").trim()) {
      return;
    }

    if (!newName) {
      alert("Please enter a name for the image");
      updateEditName(id, image.name || "");
      return;
    }

    setRenameBusyState(id, true);

    try {
      const payload = {
        src: image.src,
        name: newName,
        date: new Date().toISOString()
      };

      const result = await imagesApi.update(bookId, imageId, payload);

      if (result?.name) {
        updateEditName(id, result.name);
        // Refresh the images list to ensure consistency
        const freshImages = await imagesApi.get(bookId);
        updateImages(freshImages);
      }
    } catch (error) {
      console.error("Failed to rename image:", error);
      alert(`Failed to rename image: ${error.message || "Unknown error"}`);
      updateEditName(id, image.name || "");
    } finally {
      setRenameBusyState(id, false);
    }
  }, [bookId, images, editNames, updateEditName, setRenameBusyState, updateImages]);

  const handleImageDelete = useCallback(async (imageId) => {
    try {
      await imagesApi.remove(bookId, imageId);
      const freshImages = await imagesApi.get(bookId);
      updateImages(freshImages);
    } catch (error) {
      console.error("Failed to delete image:", error);
      alert(error.message || "Delete failed");
    }
  }, [bookId, updateImages]);

  // Memoized filtered notes
  const filteredNotes = useMemo(() => {
    const query = noteSearch.toLowerCase().trim();
    if (!query) {
      return notes;
    }

    return notes.filter(note => {
      const title = (note.title || "").toLowerCase();
      const content = (note.text || note.preview || "").toLowerCase();
      return title.includes(query) || content.includes(query);
    });
  }, [notes, noteSearch]);

  // Memoized UI Components to prevent re-renders
  const NotesSection = useMemo(() => (
    <div className="notes-left">
      <h2>Book: {book?.title || "This Book"}</h2>
      <input
        className="note-search"
        placeholder="Search notes..."
        value={noteSearch}
        onChange={(e) => setNoteSearch(e.target.value)}
      />

      {loadingNotes ? (
        <p>Loading notes…</p>
      ) : filteredNotes.length ? (
        filteredNotes.map((note) => (
          <div key={note._id} className="note-card">
            <h4>{note.title}</h4>
            <p>{(note.text ?? note.preview ?? "").slice(0, CONFIG.NOTE_PREVIEW_LENGTH)}</p>
            <div className="note-actions">
              <button onClick={() => noteForm.openEditNote(note)}>✏️ Edit</button>
              <button className="delete-btn" onClick={() => handleDeleteNote(note._id)}>
                🗑️ Delete
              </button>
            </div>
          </div>
        ))
      ) : (
        <p className="no-results">No matching notes found</p>
      )}

      <button className="add-btn" onClick={noteForm.openNewNote}>
        ➕ Add Note
      </button>
    </div>
  ), [book?.title, noteSearch, loadingNotes, filteredNotes, noteForm, handleDeleteNote]);

  const ImagesSection = useMemo(() => (
    <div className="notes-right">
      <h2>Pictures:</h2>
      <div className="images">
        {images.map((image) => (
          <div key={image._id || image.id} className="image-card">
            <img
              src={image.src}
              alt={image.name || "image"}
              title="Click to view"
              onClick={() => setViewImage(image)}
            />
            {editingIds.has(image._id || image.id) ? (
              <div className="image-rename-row">
                <input
                  className="image-name"
                  value={editNames[image._id || image.id] ?? image.name ?? ""}
                  disabled={renameBusy.has(image._id || image.id)}
                  autoFocus
                  onChange={(e) => updateEditName(image._id || image.id, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleImageRename(image._id || image.id);
                      setEditing(image._id || image.id, false);
                    }
                    if (e.key === "Escape") {
                      updateEditName(image._id || image.id, image.name || "");
                      setEditing(image._id || image.id, false);
                    }
                  }}
                  placeholder={image.name ? "Rename image" : "Enter image name"}
                />
                <div className="image-rename-actions">
                  <button
                    type="button"
                    className="save-btn"
                    disabled={renameBusy.has(image._id || image.id)}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleImageRename(image._id || image.id);
                      setEditing(image._id || image.id, false);
                    }}
                  >Save</button>
                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      updateEditName(image._id || image.id, image.name || "");
                      setEditing(image._id || image.id, false);
                    }}
                  >Cancel</button>
                </div>
              </div>
            ) : (
              <div className="image-name-row">
                <span className="image-name-label" title={image.name || "Image"}>{image.name || "Untitled image"}</span>
                <button
                  type="button"
                  className="rename-btn"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setEditing(image._id || image.id, true);
                  }}
                >
                  Rename
                </button>
              </div>
            )}
            <div className="image-actions">
              <button type="button" onClick={() => setViewImage(image)}>View</button>
              <button
                type="button"
                className="delete-btn"
                onClick={() => handleImageDelete(image._id || image.id)}
                disabled={renameBusy.has(image._id || image.id)}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
      <button className="upload-btn" onClick={() => setShowImageModal(true)}>
        Add picture
      </button>
    </div>
  ), [images, editNames, renameBusy, updateEditName, handleImageRename, handleImageDelete, setViewImage, setShowImageModal, editingIds, setEditing]);

  return (
    <div className="notes-page">
      {NotesSection}
      {ImagesSection}
      {/* Modal Components */}
      {noteForm.isModalOpen && (
        <div className="modal-overlay" onClick={noteForm.closeModal}>
          <div className="modal note-editor" onClick={(e) => e.stopPropagation()}>
            <input
              placeholder="Note title"
              value={noteForm.noteTitle}
              onChange={(e) => noteForm.setNoteTitle(e.target.value)}
            />
            <textarea
              placeholder="Write your note..."
              value={noteForm.noteContent}
              onChange={(e) => noteForm.setNoteContent(e.target.value)}
            />
            <input
              type="date"
              value={noteForm.date}
              onChange={(e) => noteForm.setDate(e.target.value)}
            />
            <input
              type="number"
              min="1"
              placeholder="Page (optional)"
              value={noteForm.page}
              onChange={(e) => noteForm.setPage(e.target.value)}
            />
            <div className="modal-actions">
              <button onClick={noteForm.closeModal}>Cancel</button>
              <button
                onClick={handleSaveNote}
                disabled={!noteForm.isFormValid}
              >
                {noteForm.editingNote ? "Update" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
      {showImageModal && (
        <div className="modal-overlay" onClick={() => setShowImageModal(false)}>
          <div className="modal image-upload-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="close-btn"
              onClick={() => setShowImageModal(false)}
            >
              ✖
            </button>
            <h3>Choose from the device</h3>
            <input
              type="file"
              accept="image/*"
              id="fileInput"
              style={{ display: "none" }}
              onChange={handleImageUpload}
            />
            <label htmlFor="fileInput" className="choose-btn">
              ＋
            </label>
            <div
              className="drag-drop"
              onDrop={handleImageDrop}
              onDragOver={(e) => e.preventDefault()}
            >
              Or drag and drop a file here
            </div>
          </div>
        </div>
      )}
      {viewImage && (
        <div className="modal-overlay" onClick={() => setViewImage(null)}>
          <div className="modal image-viewer" onClick={(e) => e.stopPropagation()}>
            <button
              className="close-btn"
              onClick={() => setViewImage(null)}
            >
              ✖
            </button>
            <h3>{viewImage.name || "Image"}</h3>
            <img
              src={viewImage.src}
              alt={viewImage.name || "image"}
              className="view-img"
            />
          </div>
        </div>
      )}
    </div>
  );
}
