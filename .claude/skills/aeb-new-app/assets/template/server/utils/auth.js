const jwt = require('jsonwebtoken');

const expiration = '30d';
const algorithm = 'HS256';
const minProductionSecretLength = 32;
const developmentSecret = '__DB_NAME__-dev-secret';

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

module.exports = {
    authMiddleware: function ({ req }) {
        let token = req.body.token || req.query.token || req.headers.authorization;

        if (req.headers.authorization) {
            token = token.split(' ').pop().trim();
        }

        if (!token) {
            return req;
        }

        try {
            const { data } = jwt.verify(token, secret, { algorithms: [algorithm], maxAge: expiration });
            req.user = data;
        } catch {
            console.log('Invalid token');
        }

        return req;
    },
    signToken: function (loggedInUser) {
        return jwt.sign({ data: loggedInUser }, secret, { algorithm, expiresIn: expiration });
    },
};
