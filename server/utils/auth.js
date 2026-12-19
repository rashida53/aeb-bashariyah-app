const jwt = require('jsonwebtoken');

const expiration = '30d';
const algorithm = 'HS256';
const minProductionSecretLength = 32;
const developmentSecret = 'bashariyah-dev-secret';

const loadSecret = () => {
    const configured = process.env.JWT_SECRET;
    const isProduction = process.env.NODE_ENV === 'production';

    if (configured && (!isProduction || configured.length >= minProductionSecretLength)) {
        return configured;
    }
    if (isProduction) {
        throw new Error(`JWT_SECRET must be set to a random value of at least ${minProductionSecretLength} characters in production.`);
    }
    console.warn('[auth] JWT_SECRET is not set; using an insecure development secret.');
    return developmentSecret;
};

const secret = loadSecret();

const verifyToken = (token) => {
    try {
        const { data } = jwt.verify(token, secret, { algorithms: [algorithm], maxAge: expiration });
        return data;
    } catch {
        return null;
    }
};

const extractToken = (req) => {
    const header = req.headers.authorization;
    if (header) {
        return header.split(' ').pop().trim();
    }
    return (req.body && req.body.token) || req.query.token;
};

module.exports = {
    authMiddleware: function ({ req }) {
        const token = extractToken(req);

        if (!token) {
            return req;
        }

        const user = verifyToken(token);
        if (user) {
            req.user = user;
        } else {
            console.log('Invalid token');
        }

        return req;
    },
    requireAuth: function (req, res, next) {
        const token = extractToken(req);
        const user = token && verifyToken(token);

        if (!user) {
            return res.status(401).json({ error: 'Please log in again' });
        }

        req.user = user;
        next();
    },
    signToken: function (loggedInUser) {
        return jwt.sign({ data: loggedInUser }, secret, { algorithm, expiresIn: expiration });
    },
};
