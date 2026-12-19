const { bashariyahDb } = require('../config/connection');
const { Schema } = require('mongoose');

const NIYAAZ_VALUES = ['calendar', 'contribution', 'na'];
const SABEEL_VALUES = ['full', 'partial', 'na'];

const profileSchema = new Schema(
    {
        user: {
            type: Schema.Types.ObjectId,
            required: true,
            unique: true,
        },
        niyaaz: {
            type: String,
            enum: NIYAAZ_VALUES,
            required: true,
            default: 'na',
        },
        sabeel: {
            type: String,
            enum: SABEEL_VALUES,
            required: true,
            default: 'na',
        },
    },
    {
        versionKey: false,
    }
);

const Profile = bashariyahDb.model('Profile', profileSchema, 'profile');

module.exports = Profile;
module.exports.NIYAAZ_VALUES = NIYAAZ_VALUES;
module.exports.SABEEL_VALUES = SABEEL_VALUES;
