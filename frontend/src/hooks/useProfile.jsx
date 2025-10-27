import { useState, useEffect } from 'react';

const useProfile = () => {
  const storedUser = (() => { try { return JSON.parse(localStorage.getItem("user") || "null"); } catch { return null; } })();
  const [user, setUser] = useState(storedUser);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    username: '',
    address: '',
    areaCode: '',
    profilePic: storedUser?.profilePic || ''
  });
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const userFromStorage = JSON.parse(localStorage.getItem("user"));
  const token = userFromStorage ? userFromStorage.token : null;

  useEffect(() => {
    fetchUserProfile();
    const onFocus = () => fetchUserProfile();
    const onUserUpdated = () => fetchUserProfile();
    window.addEventListener('focus', onFocus);
    window.addEventListener('user-updated', onUserUpdated);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('user-updated', onUserUpdated);
    };
  }, []);

  const fetchUserProfile = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/users/me', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch user profile');
      }

      const userData = await response.json();
      setUser(userData);
      setFormData({
        name: userData.name || '',
        email: userData.email || '',
        username: userData.username || '',
        address: userData.address || '',
        areaCode: userData.areaCode || '',
        profilePic: userData.profilePic || ''
      });

      // Persist latest profile to localStorage for immediate reuse across pages
      try {
        const stored = JSON.parse(localStorage.getItem('user') || 'null') || {};
        const merged = { ...stored, ...userData };
        localStorage.setItem('user', JSON.stringify(merged));
        window.dispatchEvent(new Event('user-updated'));
      } catch { /* noop */ }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear messages when user starts typing
    setMessage('');
    setError('');
  };

  const setFormField = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    setMessage('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUpdating(true);
    setMessage('');
    setError('');

    try {
      const response = await fetch('/api/users/me', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update profile');
      }

      const updatedUser = await response.json();
      setUser(updatedUser);
      setMessage('Profile updated successfully!');

      // Keep localStorage in sync for pages that read from it (e.g., Location)
      const updatedUserStorage = {
        ...userFromStorage,
        name: formData.name,
        email: formData.email,
        username: formData.username,
        address: formData.address,
        areaCode: formData.areaCode,
        profilePic: formData.profilePic,
      };
      localStorage.setItem("user", JSON.stringify(updatedUserStorage));
      // Notify other parts of the app (e.g., Navbar) to refresh user cache
      try { window.dispatchEvent(new Event('user-updated')); } catch { }

    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const clearMessages = () => {
    setMessage('');
    setError('');
  };

  return {
    user,
    formData,
    loading,
    updating,
    message,
    error,
    handleChange,
    setFormField,
    handleSubmit,
    clearMessages,
    fetchUserProfile
  };
};

export default useProfile;
