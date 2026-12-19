const { bashariyahDb } = require('../config/connection');
const { Schema } = require('mongoose');

const downloadSchema = new Schema(
    {
        user: {
            type: Schema.Types.ObjectId,
            required: true,
        },
    },
    {
        versionKey: false,
    }
);

const Download = bashariyahDb.model('Download', downloadSchema, 'downloads');

module.exports = Download;
