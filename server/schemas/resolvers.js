const mongoose = require('mongoose');
const { Member, User, Download, Profile, Miqaat, Rsvp } = require('../models');
const { signToken } = require('../utils/auth');
const { AuthenticationError, ForbiddenError, UserInputError } = require('apollo-server-express');

const buildLoggedInUser = (member, user) => ({
    userId: user._id,
    userFullName: user.fullName,
    userZone: user.zone,
    userSpouseName: user.spouseName || null,
    memberId: member._id,
    memberFullName: member.fullName,
    memberEmail: member.email,
    memberIts: member.its,
    memberHof: member.hofIts,
    roles: [].concat(member.roles).concat(user.roles),
});

const requireRole = async (context, role) => {
    if (!context.user) {
        throw new AuthenticationError('You must be logged in');
    }

    const [user, member] = await Promise.all([
        User.findOne({ _id: context.user.userId }).select('roles isActive').lean(),
        Member.findOne({ its: context.user.memberIts }).select('roles').lean(),
    ]);

    if (!user || !member || user.isActive === false) {
        throw new AuthenticationError('User not found');
    }

    const roles = [].concat(member.roles || []).concat(user.roles || []);
    if (!roles.includes(role)) {
        throw new ForbiddenError('You do not have access to this');
    }
};

const toObjectId = (id) => {
    if (!mongoose.isValidObjectId(id)) {
        throw new UserInputError('Invalid user id');
    }
    return new mongoose.Types.ObjectId(id);
};

const STUDENT_ZONE = '9';
const RECENT_MIQAAT_COUNT = 10;

const STUDENT_ASSIGNMENTS = { niyaaz: 'student', sabeel: 'student' };

const assignmentsFor = async (userId) => {
    const user = await User.findById(userId).select('zone').lean();
    if (user && String(user.zone) === STUDENT_ZONE) {
        return STUDENT_ASSIGNMENTS;
    }
    const profile = await Profile.findOne({ user: userId }).select('niyaaz sabeel').lean();
    return {
        niyaaz: profile?.niyaaz || 'na',
        sabeel: profile?.sabeel || 'na',
    };
};

const FMB_ROLE = 'FMB_USER';
const LIMITED_ROLE = 'LIMITED';

const fmbStatusFor = (roles) => ({
    active: roles.includes(FMB_ROLE),
    smallOnly: roles.includes(FMB_ROLE) && roles.includes(LIMITED_ROLE),
});

const targetUserId = async (context, userId) => {
    if (!context.user) {
        throw new AuthenticationError('You must be logged in');
    }
    if (!userId || String(userId) === String(context.user.userId)) {
        return toObjectId(context.user.userId);
    }
    await requireRole(context, 'HR_ADMIN');
    return toObjectId(userId);
};

const resolvers = {
    Query: {
        me: async (parent, args, context) => {
            if (!context.user) {
                throw new AuthenticationError('You must be logged in');
            }

            const user = await User.findOne({ _id: context.user.userId });
            const member = await Member.findOne({ its: context.user.memberIts });

            if (!user || !member) {
                throw new AuthenticationError('User not found');
            }

            if (user.isActive === false) {
                throw new AuthenticationError('This account is not active');
            }

            return buildLoggedInUser(member, user);
        },

        mohallaMembers: async (parent, { userId }, context) => {
            const id = await targetUserId(context, userId);

            const user = await User.findOne({ _id: id });
            if (!user) {
                throw new AuthenticationError('User not found');
            }

            const neighbours = await User.find({ zone: user.zone, isActive: { $ne: false } })
                .select('fullName')
                .collation({ locale: 'en', strength: 2 })
                .sort({ fullName: 1 })
                .lean();

            return neighbours.map((n) => ({ userId: n._id, fullName: n.fullName }));
        },

        myMiqaatRsvps: async (parent, { userId: requestedUserId }, context) => {
            const userId = await targetUserId(context, requestedUserId);
            const miqaats = await Miqaat.find({ date: { $lte: new Date() } })
                .select('title date hijriDate')
                .sort({ date: -1 })
                .limit(RECENT_MIQAAT_COUNT)
                .lean();

            const rsvps = await Rsvp.find({ user: userId, miqaat: { $in: miqaats.map((m) => m._id) } })
                .select('miqaat adults children')
                .lean();
            const attending = new Set(
                rsvps
                    .filter((r) => (Number(r.adults) || 0) + (Number(r.children) || 0) > 0)
                    .map((r) => String(r.miqaat))
            );

            return miqaats.map((m) => ({
                miqaatId: m._id,
                title: m.title,
                date: m.date ? m.date.toISOString() : null,
                hijriDate: m.hijriDate || null,
                rsvp: attending.has(String(m._id)),
            }));
        },

        myAssignments: async (parent, args, context) => {
            if (!context.user) {
                throw new AuthenticationError('You must be logged in');
            }
            return assignmentsFor(toObjectId(context.user.userId));
        },

        assignUsers: async (parent, args, context) => {
            await requireRole(context, 'HR_ADMIN');

            const users = await User.find({ isActive: { $ne: false }, zone: { $ne: STUDENT_ZONE } })
                .select('fullName hofIts zone isActive')
                .collation({ locale: 'en', strength: 2 })
                .sort({ fullName: 1 })
                .lean();

            return users.map((u) => ({
                userId: u._id,
                fullName: u.fullName,
                hofIts: u.hofIts,
                zone: u.zone,
                isActive: u.isActive !== false,
            }));
        },

        userAssignments: async (parent, { userId }, context) => {
            await requireRole(context, 'HR_ADMIN');
            return assignmentsFor(toObjectId(userId));
        },

        userFmbStatus: async (parent, { userId }, context) => {
            await requireRole(context, 'HR_ADMIN');
            const user = await User.findById(toObjectId(userId)).select('roles').lean();
            if (!user) {
                throw new UserInputError('That user does not exist');
            }
            return fmbStatusFor(user.roles || []);
        },

        userProfile: async (parent, { userId }, context) => {
            await requireRole(context, 'HR_ADMIN');
            const user = await User.findById(toObjectId(userId))
                .select('fullName spouseName hofIts zone roles')
                .lean();
            if (!user) {
                throw new UserInputError('That user does not exist');
            }
            return {
                userId: user._id,
                fullName: user.fullName,
                spouseName: user.spouseName || null,
                hofIts: user.hofIts,
                zone: user.zone,
                fmbActive: (user.roles || []).includes(FMB_ROLE),
            };
        },
    },

    Mutation: {
        recordDownload: async (parent, args, context) => {
            if (!context.user) {
                throw new AuthenticationError('You must be logged in');
            }

            await Download.create({ user: context.user.userId });
            return true;
        },

        setAssignments: async (parent, { userId, niyaaz, sabeel }, context) => {
            await requireRole(context, 'HR_ADMIN');

            const id = toObjectId(userId);
            const user = await User.findById(id).select('zone').lean();
            if (!user) {
                throw new UserInputError('That user does not exist');
            }
            if (String(user.zone) === STUDENT_ZONE) {
                throw new UserInputError('Mohalla 9 members are always Student');
            }
            if (niyaaz === 'student' || sabeel === 'student') {
                throw new UserInputError('Student is only for Mohalla 9 members');
            }

            const profile = await Profile.findOneAndUpdate(
                { user: id },
                { $set: { niyaaz, sabeel } },
                { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
            ).lean();

            return { niyaaz: profile.niyaaz, sabeel: profile.sabeel };
        },

        setFmbStatus: async (parent, { userId, active, smallOnly }, context) => {
            await requireRole(context, 'HR_ADMIN');

            const id = toObjectId(userId);
            const user = await User.findById(id).select('_id').lean();
            if (!user) {
                throw new UserInputError('That user does not exist');
            }

            let updated;
            if (!active) {
                updated = await User.findByIdAndUpdate(
                    id,
                    { $pull: { roles: { $in: [FMB_ROLE, LIMITED_ROLE] } } },
                    { new: true }
                );
            } else if (smallOnly) {
                updated = await User.findByIdAndUpdate(
                    id,
                    { $addToSet: { roles: { $each: [FMB_ROLE, LIMITED_ROLE] } } },
                    { new: true }
                );
            } else {
                await User.updateOne({ _id: id }, { $addToSet: { roles: FMB_ROLE } });
                updated = await User.findByIdAndUpdate(id, { $pull: { roles: LIMITED_ROLE } }, { new: true });
            }
            return fmbStatusFor(updated.roles || []);
        },

        login: async (parent, { email, password }) => {
            const member = await Member.findOne({ email: email.toLowerCase() });
            if (!member) {
                throw new AuthenticationError('Incorrect credentials');
            }

            const correctPw = await member.isCorrectPassword(password);
            if (!correctPw) {
                throw new AuthenticationError('Incorrect credentials');
            }

            const user = await User.findOne({ hofIts: member.hofIts });
            if (!user) {
                throw new AuthenticationError('No community profile found for this account');
            }

            if (user.isActive === false) {
                throw new AuthenticationError('This account is not active');
            }

            const loggedInUser = buildLoggedInUser(member, user);
            const token = signToken(loggedInUser);
            return { token, me: loggedInUser };
        },

        resetPassword: async (parent, { its, hofIts, password }) => {
            const member = await Member.findOne({ its });
            if (!member) {
                throw new Error('No account found with that ITS');
            }

            if (member.hofIts !== hofIts) {
                throw new Error('HOF ITS does not match');
            }

            if (password.length < 8) {
                throw new Error('Password must be at least 8 characters');
            }

            member.password = password;
            await member.save();

            return member;
        },
    },
};

module.exports = resolvers;
