import { gql } from '@apollo/client';

export const GET_ME = gql`
    query me {
        me {
            userId
            userFullName
            userZone
            userSpouseName
            memberId
            memberFullName
            memberEmail
            memberIts
            memberHof
            roles
        }
    }
`;

export const GET_MOHALLA = gql`
    query mohallaMembers($userId: ID) {
        mohallaMembers(userId: $userId) {
            userId
            fullName
        }
    }
`;

export const GET_MY_MIQAAT_RSVPS = gql`
    query myMiqaatRsvps($userId: ID) {
        myMiqaatRsvps(userId: $userId) {
            miqaatId
            title
            date
            hijriDate
            rsvp
        }
    }
`;

export const GET_MY_ASSIGNMENTS = gql`
    query myAssignments {
        myAssignments {
            niyaaz
            sabeel
        }
    }
`;

export const GET_USER_PROFILE = gql`
    query userProfile($userId: ID!) {
        userProfile(userId: $userId) {
            userId
            fullName
            spouseName
            hofIts
            zone
            fmbActive
        }
    }
`;
