const mongoose = require('mongoose');

const fmbDb = mongoose.createConnection(
    process.env.MONGODB_URI_FMB || 'mongodb://127.0.0.1/aeb-austin-fmb'
);

const bashariyahDb = mongoose.createConnection(
    process.env.MONGODB_URI_BASHARIYAH || 'mongodb://127.0.0.1/aeb-bashariyah-app'
);

fmbDb.on('error', (err) => console.error('fmbDb connection error:', err));
bashariyahDb.on('error', (err) => console.error('bashariyahDb connection error:', err));

module.exports = { fmbDb, bashariyahDb };
