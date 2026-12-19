const { Member, User } = require('../models');
const { signToken } = require('../utils/auth');
const { AuthenticationError } = require('apollo-server-express');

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

        mohallaMembers: async (parent, args, context) => {
            if (!context.user) {
                throw new AuthenticationError('You must be logged in');
            }

            const user = await User.findOne({ _id: context.user.userId });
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
    },

    Mutation: {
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
