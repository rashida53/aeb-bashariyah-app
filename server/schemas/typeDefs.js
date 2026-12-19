const { gql } = require('apollo-server-express');

const typeDefs = gql`

type Auth {
    token: ID!
    me: LoggedInUser
}

type LoggedInUser {
    userId: ID
    userFullName: String!
    userZone: String!
    memberId: ID
    memberFullName: String!
    memberEmail: String!
    memberIts: String!
    memberHof: String!
    roles: [String]
}

type Member {
    _id: ID
    fullName: String!
    email: String!
    its: String!
    hofIts: String!
}

type Query {
    me: LoggedInUser
}

type Mutation {
    login(email: String!, password: String!): Auth
    resetPassword(password: String!, its: String!, hofIts: String!): Member
}
`;

module.exports = typeDefs;
