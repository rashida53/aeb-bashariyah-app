const mongoose = require('mongoose');

const fmbDb = mongoose.createConnection(
    process.env.MONGODB_URI_FMB || 'mongodb://127.0.0.1/aeb-austin-fmb'
);

const __DB_KEY__Db = mongoose.createConnection(
    process.env.MONGODB_URI___DB_UPPER__ || 'mongodb://127.0.0.1/__APP_SLUG__'
);

fmbDb.on('error', (err) => console.error('fmbDb connection error:', err));
__DB_KEY__Db.on('error', (err) => console.error('__DB_KEY__Db connection error:', err));

module.exports = { fmbDb, __DB_KEY__Db };
