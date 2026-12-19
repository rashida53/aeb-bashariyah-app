import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@apollo/client';
import Auth from '../utils/auth';
import { GET_ME } from '../pages/user/gql/queries';
import Hamburger from './Hamburger';

export default function Nav() {
    const [menuOpen, setMenuOpen] = useState(false);
    const { error } = useQuery(GET_ME, { skip: !Auth.loggedIn() });

    if (error?.graphQLErrors?.some(e => e.extensions?.code === 'UNAUTHENTICATED')) {
        Auth.logout();
        return null;
    }

    const toggleMenu = () => setMenuOpen(!menuOpen);
    const closeMenu = () => setMenuOpen(false);

    const handleLogout = () => {
        Auth.logout();
    };

    return (
        <nav className="nav">
            <Link to="/profile" className="navBrand" onClick={closeMenu}>
                AeB __UMOOR_NAME__
            </Link>

            {Auth.loggedIn() && (
                <>
                    <ul className="navLinks">
                        <li>
                            <Link to="/profile" onClick={closeMenu}>Profile</Link>
                        </li>
__NAV_DESKTOP_LINKS__
                        <li>
                            <button onClick={handleLogout}>Sign Out</button>
                        </li>
                    </ul>

                    <Hamburger isOpen={menuOpen} onClick={toggleMenu} />

                    <div className={`navMobileMenu ${menuOpen ? 'open' : ''}`}>
                        <Link to="/profile" onClick={closeMenu}>Profile</Link>
__NAV_MOBILE_LINKS__
                        <button onClick={() => { handleLogout(); closeMenu(); }}>
                            Sign Out
                        </button>
                    </div>
                </>
            )}
        </nav>
    );
}
