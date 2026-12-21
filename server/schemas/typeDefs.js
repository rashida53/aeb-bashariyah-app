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
    student
}

enum Sabeel {
    full
    partial
    na
    student
}

type Assignments {
    niyaaz: Niyaaz!
    sabeel: Sabeel!
}

type AssignUser {
    userId: ID!
    fullName: String!
    hofIts: String!
    zone: String
    isActive: Boolean
}

type FmbStatus {
    active: Boolean!
    smallOnly: Boolean!
}

type ProfileUser {
    userId: ID!
    fullName: String!
    spouseName: String
    hofIts: String!
    zone: String
    fmbActive: Boolean!
}

type MiqaatRsvp {
    miqaatId: ID!
    title: String
    date: String
    hijriDate: String
    rsvp: Boolean!
}

type MohallaMember {
    userId: ID!
    fullName: String!
}

type Query {
    me: LoggedInUser
    mohallaMembers(userId: ID): [MohallaMember]
    myMiqaatRsvps(userId: ID): [MiqaatRsvp]
    myAssignments: Assignments!
    assignUsers: [AssignUser]
    userAssignments(userId: ID!): Assignments!
    userFmbStatus(userId: ID!): FmbStatus!
    userProfile(userId: ID!): ProfileUser!
}

type Mutation {
    login(email: String!, password: String!): Auth
    resetPassword(password: String!, its: String!, hofIts: String!): Member
    recordDownload: Boolean
    setAssignments(userId: ID!, niyaaz: Niyaaz!, sabeel: Sabeel!): Assignments!
    setFmbStatus(userId: ID!, active: Boolean!, smallOnly: Boolean!): FmbStatus!
}
`;

module.exports = typeDefs;
