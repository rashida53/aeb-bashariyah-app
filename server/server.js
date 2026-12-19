require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
require('dotenv').config();
const express = require('express');
const path = require('path');
const helmet = require('helmet');
const { ApolloServer } = require('apollo-server-express');
const { typeDefs, resolvers } = require('./schemas');
const { authMiddleware } = require('./utils/auth');
const photoRouter = require('./routes/photo');
require('./config/connection');

const app = express();
const PORT = process.env.PORT || 3001;

app.set('trust proxy', 1);

app.use(
    helmet({
        contentSecurityPolicy: process.env.NODE_ENV === 'production' && {
            directives: {
                scriptSrc: ["'self'", "'unsafe-eval'", "'wasm-unsafe-eval'", 'blob:', 'https://cdn.jsdelivr.net', 'https://staticimgly.com'],
                connectSrc: ["'self'", 'blob:', 'data:', 'https://cdn.jsdelivr.net', 'https://storage.googleapis.com', 'https://staticimgly.com'],
                imgSrc: ["'self'", 'data:', 'blob:'],
                mediaSrc: ["'self'", 'blob:'],
                workerSrc: ["'self'", 'blob:'],
                styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
                fontSrc: ["'self'", 'https://fonts.gstatic.com'],
            },
        },
    })
);

const server = new ApolloServer({
    typeDefs,
    resolvers,
    context: authMiddleware,
    introspection: process.env.NODE_ENV !== 'production',
});

if (process.env.NODE_ENV === 'production') {
    app.use((req, res, next) => {
        if (req.headers['x-forwarded-proto'] !== 'https') {
            return res.redirect(301, `https://${req.headers.host}${req.url}`);
        }
        next();
    });
}

app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.get('/healthz', (req, res) => res.json({ ok: true }));

app.use('/api', photoRouter);

const startApolloServer = async () => {
    await server.start();
    server.applyMiddleware({ app });

    if (process.env.NODE_ENV === 'production') {
        app.use(express.static(path.join(__dirname, '../client/build')));

        app.get('*', (req, res) => {
            res.sendFile(path.join(__dirname, '../client/build/index.html'));
        });
    }

    app.listen(PORT, () => {
        console.log(`API server running on port ${PORT}!`);
        console.log(`Use GraphQL at http://localhost:${PORT}${server.graphqlPath}`);
    });
};

startApolloServer();
