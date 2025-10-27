import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import '../styles/global.css';

export const NavBar = ({ isAuthenticated, setIsAuthenticated }) => {
    const [menuOpen, setMenuOpen] = useState(false);
    const [user, setUser] = useState(null);

    // Get user info from localStorage
    React.useEffect(() => {
        const readUser = () => {
            const userData = localStorage.getItem("user");
            if (userData) {
                try { setUser(JSON.parse(userData)); } catch { /* noop */ }
            } else {
                setUser(null);
            }
        };

        const maybeHydrateFromApi = async () => {
            try {
                const stored = JSON.parse(localStorage.getItem("user") || "null");
                const token = stored?.token;
                if (!token) return;
                // If we don't have profile fields, fetch them
                if (!stored?.profilePic || !stored?.name || !stored?.email) {
                    const res = await fetch('/api/users/me', { headers: { Authorization: `Bearer ${token}` } });
                    if (res.ok) {
                        const profile = await res.json();
                        const merged = { ...stored, ...profile };
                        localStorage.setItem('user', JSON.stringify(merged));
                        setUser(merged);
                    }
                }
            } catch { /* noop */ }
        };

        readUser();
        maybeHydrateFromApi();

        const onStorage = (e) => { if (e.key === 'user') readUser(); };
        const onFocus = () => { readUser(); };
        const onUserUpdated = () => { readUser(); };
        window.addEventListener('storage', onStorage);
        window.addEventListener('focus', onFocus);
        window.addEventListener('user-updated', onUserUpdated);
        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener('focus', onFocus);
            window.removeEventListener('user-updated', onUserUpdated);
        };
    }, [isAuthenticated]);

    const handleClick = (e) => {
        setIsAuthenticated(false);
        localStorage.removeItem("user");
        setUser(null);
    }

    return (
        <nav className="navbar">


            <div className="nav_menu" onClick={() => setMenuOpen(!menuOpen)}>
                <span></span>
                <span></span>
                <span></span>
            </div>
            <ul className={!menuOpen ? "" : "open"}>
                {!isAuthenticated ? (
                    <>
                        <div className="nav_logo-title">
                            <Link to="/" className="nav_bookish-title">
                                <span className="nav_bookish-title">Bookish</span>
                            </Link>
                        </div>
                        <div className="nav_nav-center">

                            <li>
                                <NavLink to="/" className={({ isActive }) => (isActive ? "nav_active" : "")}>
                                    Home
                                </NavLink>
                            </li>
                            <span></span>
                            <li>
                                <NavLink to="/about-us" className={({ isActive }) => (isActive ? "nav_active" : "")}>
                                    About us
                                </NavLink>
                            </li>
                            <li>
                                <NavLink to="/contact-us" className={({ isActive }) => (isActive ? "nav_active" : "")}>
                                    Contact us
                                </NavLink>
                            </li>

                        </div>

                        <div className="nav_nav-right">
                            <li>
                                <NavLink to="/login" className={({ isActive }) => (isActive ? "nav_active" : "")}>
                                    Sign in
                                </NavLink>
                            </li>
                            <li>
                                <NavLink to="/signup" className={({ isActive }) => (isActive ? "nav_active" : "")}>
                                    Get Started
                                </NavLink>
                            </li>
                        </div>
                    </>
                ) : (
                    <>
                        <div className="nav_logo-title">
                            <Link to="/mainPage" className="nav_bookish-title">
                                <span className="nav_bookish-title">Bookish</span>
                            </Link>
                        </div>
                        <div className="nav_nav-center">
                            <li>
                                <NavLink to="/mainPage" className={({ isActive }) => (isActive ? "nav_active" : "")}>
                                    My Library
                                </NavLink>
                            </li>
                            <span></span>
                            <li>
                                <NavLink to="/recommendations" className={({ isActive }) => (isActive ? "nav_active" : "")}>
                                    Recommendations
                                </NavLink>
                            </li>
                            <span></span>
                            <li>
                                <NavLink to="/location" className={({ isActive }) => (isActive ? "nav_active" : "")}>
                                    Location
                                </NavLink>
                            </li>
                            <span></span>
                            <li>
                                <NavLink to="/about-us" className={({ isActive }) => (isActive ? "nav_active" : "")}>
                                    About us
                                </NavLink>
                            </li>
                            <li>
                                <NavLink to="/contact-us" className={({ isActive }) => (isActive ? "nav_active" : "")}>
                                    Contact us
                                </NavLink>
                            </li>
                        </div>
                        <div className="nav_nav-right">
                            {user && (
                                <li className="nav_username">
                                    {user.profilePic ? (
                                        <img src={user.profilePic} alt={user.name || user.username || 'User'} className="nav_avatar" />
                                    ) : (
                                        <div className="nav_avatar nav_avatar-fallback">{(user.name || user.username || 'U').charAt(0).toUpperCase()}</div>
                                    )}
                                    <span>{user.name || user.username || 'User'}</span>
                                </li>
                            )}
                            <li>
                                <NavLink to="/profile" className={({ isActive }) => (isActive ? "nav_active" : "")}>
                                    Profile
                                </NavLink>
                            </li>
                            <li>
                                <NavLink onClick={handleClick}>
                                    Log out
                                </NavLink>
                            </li>
                        </div>
                    </>
                )}

            </ul>
        </nav>
    );
};

export default NavBar;