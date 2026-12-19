import decode from 'jwt-decode';

class AuthService {
    setReferrer(path) {
        localStorage.setItem('login_referrer', path);
    }

    getReferrer() {
        return localStorage.getItem('login_referrer') || '/profile';
    }

    clearReferrer() {
        localStorage.removeItem('login_referrer');
    }

    loggedIn() {
        const token = this.getToken();
        return !!token && !this.isTokenExpired(token);
    }

    hasRole(role) {
        const token = this.getToken();
        if (!token) return false;
        try {
            return (decode(token).data.roles || []).includes(role);
        } catch (err) {
            return false;
        }
    }

    isTokenExpired(token) {
        try {
            const decoded = decode(token);
            return decoded.exp < Date.now() / 1000;
        } catch (err) {
            return true;
        }
    }

    getToken() {
        return localStorage.getItem('id_token');
    }

    getProfile() {
        return decode(this.getToken());
    }

    login(idToken) {
        localStorage.setItem('id_token', idToken);
        const referrer = this.getReferrer();
        this.clearReferrer();
        window.location.assign(referrer);
    }

    logout() {
        localStorage.removeItem('id_token');
        window.location.assign('/login');
    }
}

const auth = new AuthService();

export default auth;
