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
    userSpouseName: String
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

enum Niyaaz {
    calendar
    contribution
    na
}

type AssignUser {
    userId: ID!
    fullName: String!
    hofIts: String!
    zone: String
    isActive: Boolean
}

type MohallaMember {
    userId: ID!
    fullName: String!
}

type Query {
    me: LoggedInUser
    mohallaMembers: [MohallaMember]
    myNiyaaz: Niyaaz!
    assignUsers: [AssignUser]
    userNiyaaz(userId: ID!): Niyaaz!
}

type Mutation {
    login(email: String!, password: String!): Auth
    resetPassword(password: String!, its: String!, hofIts: String!): Member
    recordDownload: Boolean
    setNiyaaz(userId: ID!, niyaaz: Niyaaz!): Niyaaz!
}
`;

module.exports = typeDefs;
