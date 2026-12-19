const { fmbDb } = require('../config/connection');
const { Schema } = require('mongoose');

const rsvpSchema = new Schema(
    {
        user: {
            type: Schema.Types.ObjectId,
        },
        miqaat: {
            type: Schema.Types.ObjectId,
        },
        adults: {
            type: Number,
        },
        children: {
            type: Number,
        },
    },
    {
        collection: 'rsvps',
    }
);

const Rsvp = fmbDb.model('Rsvp', rsvpSchema);

module.exports = Rsvp;
