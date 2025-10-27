import React, { useContext, useMemo } from 'react';
import useProfile from '../hooks/useProfile';
import '../styles/profile.css';
import { BookContext } from '../components/BookContext';
import { exportBookshelfPdf } from '../utils/exportBookshelfPdf';

const Profile = () => {
  const {
    user,
    formData,
    loading,
    updating,
    message,
    error,
    handleChange,
    setFormField,
    handleSubmit
  } = useProfile();
  const { books } = useContext(BookContext);

  const exportDisabled = useMemo(() => !Array.isArray(books) || books.length === 0, [books]);
  const handleExport = () => {
    try {
      exportBookshelfPdf({ books, user, filename: `${user?.username || 'bookshelf'}.pdf` });
    } catch (e) {
      alert('Failed to generate PDF');
      // eslint-disable-next-line no-console
      console.error('PDF export failed', e);
    }
  };

  const handleImportClick = () => {
    const input = document.getElementById('bookshelfImportFile');
    if (input) input.click();
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);

      if (!Array.isArray(json)) {
        alert('Invalid file: expected an array of books');
        return;
      }

      const cleaned = json.map((b) => ({
        title: String(b?.title || '').trim(),
        author: String(b?.author || 'Unknown').trim(),
        description: String(b?.description || ''),
        booktheme: String(b?.booktheme || ''),
        genre: String(b?.genre || ''),
        published: b?.published != null && !Number.isNaN(Number(b.published)) ? Number(b.published) : undefined,
        status: String(b?.status || 'TBR').toUpperCase(),
        notes: Array.isArray(b?.notes) ? b.notes : [],
        images: Array.isArray(b?.images) ? b.images : [],
      })).filter((b) => b.title);

      if (!cleaned.length) {
        alert('No valid books found in file');
        return;
      }

      const token = (() => { try { return JSON.parse(localStorage.getItem('user') || 'null')?.token || null; } catch { return null; } })();
      if (!token) {
        alert('Please log in to import');
        return;
      }

      const res = await fetch('/api/bookshelfs/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ books: cleaned })
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || 'Import failed');
      }

      alert('Import completed');
      try { window.location.reload(); } catch { }
    } catch (err) {
      alert(err?.message || 'Failed to import');
    } finally {
      try { e.target.value = ''; } catch { }
    }
  };

  if (loading) {
    return (
      <div className="profile-container">
        <div className="profile-loading">
          <div className="loading-spinner"></div>
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-container">
      <div className="profile-wrapper">
        <div className="profile-header">
          <h1>Profile Settings</h1>
          <p>Manage your account information and preferences</p>
        </div>

        <div className="profile-content">
          <div className="profile-actions">
            <button
              type="button"
              className="export-button"
              onClick={handleExport}
              disabled={exportDisabled}
              title={exportDisabled ? 'No books to export' : 'Export your bookshelf as PDF'}
            >
              {exportDisabled ? 'No Books to Export' : 'Export Bookshelf (PDF)'}
            </button>
            <input id="bookshelfImportFile" type="file" accept="application/json" style={{ display: 'none' }} onChange={handleImportFile} />
            <button
              type="button"
              className="export-button"
              style={{ marginLeft: '0.5rem' }}
              onClick={handleImportClick}
              title={'Import books from JSON file'}
            >
              Import Bookshelf (JSON)
            </button>
          </div>
          <div className="profile-info">
            <div className="profile-avatar">
              <input
                id="profilePicFile"
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => setFormField('profilePic', String(reader.result || ''));
                  reader.readAsDataURL(file);
                }}
              />
              <label htmlFor="profilePicFile" className="avatar-click">
                {formData.profilePic || user?.profilePic ? (
                  <img src={formData.profilePic || user?.profilePic} alt={user?.name || 'User'} className="avatar-img" />
                ) : (
                  <div className="avatar-placeholder">
                    {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <span className="avatar-edit-hint">Change</span>
              </label>
            </div>
            <div className="profile-details">
              <h2>{user?.name}</h2>
              <p>@{user?.username}</p>
              <p>{user?.email}</p>
            </div>
          </div>

          <form className="profile-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="username">Username</label>
              <input
                type="text"
                id="username"
                name="username"
                value={formData.username}
                onChange={handleChange}
                required
              />
            </div>

            {/* Removed separate profilePic field; use avatar click to upload */}

            <div className="form-group">
              <label htmlFor="address">Address</label>
              <input
                type="text"
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Enter your address"
              />
            </div>

            <div className="form-group">
              <label htmlFor="areaCode">Area Code</label>
              <input
                type="number"
                id="areaCode"
                name="areaCode"
                value={formData.areaCode}
                onChange={handleChange}
                placeholder="Enter your area code"
              />
            </div>

            {message && (
              <div className="success-message">
                {message}
              </div>
            )}

            {error && (
              <div className="error-message">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="update-button"
              disabled={updating}
            >
              {updating ? 'Updating...' : 'Update Profile'}
            </button>
          </form>
        </div>

        <div className="profile-stats">
          <div className="stat-item">
            <h3>Member Since</h3>
            <p>{user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}</p>
          </div>
          <div className="stat-item">
            <h3>Last Updated</h3>
            <p>{user?.updatedAt ? new Date(user.updatedAt).toLocaleDateString() : 'N/A'}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
