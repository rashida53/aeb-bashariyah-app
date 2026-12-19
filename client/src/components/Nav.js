import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@apollo/client';
import Auth from '../utils/auth';
import { GET_ME } from '../pages/user/gql/queries';
import Hamburger from './Hamburger';

export default function Nav() {
    const [menuOpen, setMenuOpen] = useState(false);
    const { data, error } = useQuery(GET_ME, { skip: !Auth.loggedIn() });

    if (error?.graphQLErrors?.some(e => e.extensions?.code === 'UNAUTHENTICATED')) {
        Auth.logout();
        return null;
    }

    const isHrAdmin = !!data?.me?.roles?.includes('HR_ADMIN');

    const toggleMenu = () => setMenuOpen(!menuOpen);
    const closeMenu = () => setMenuOpen(false);

    const handleLogout = () => {
        Auth.logout();
    };

    return (
        <nav className="nav">
            <Link to="/profile" className="navBrand" onClick={closeMenu}>
                AeB Mawarid Bashariyah
            </Link>

            {Auth.loggedIn() && (
                <>
                    <ul className="navLinks">
                        <li>
                            <Link to="/profile" onClick={closeMenu}>Profile</Link>
                        </li>
                        <li>
                            <Link to="/photo" onClick={closeMenu}>Photo</Link>
                        </li>
                        {isHrAdmin && (
                            <li>
                                <Link to="/assign" onClick={closeMenu}>Assign</Link>
                            </li>
                        )}
                        <li>
                            <button onClick={handleLogout}>Sign Out</button>
                        </li>
                    </ul>

                    <Hamburger isOpen={menuOpen} onClick={toggleMenu} />

                    <div className={`navMobileMenu ${menuOpen ? 'open' : ''}`}>
                        <Link to="/profile" onClick={closeMenu}>Profile</Link>
                        <Link to="/photo" onClick={closeMenu}>Photo</Link>
                        {isHrAdmin && (
                            <Link to="/assign" onClick={closeMenu}>Assign</Link>
                        )}
                        <button onClick={() => { handleLogout(); closeMenu(); }}>
                            Sign Out
                        </button>
                    </div>
                </>
            )}
        </nav>
    );
}
