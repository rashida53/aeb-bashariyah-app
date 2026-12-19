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
    query mohallaMembers {
        mohallaMembers {
            userId
            fullName
        }
    }
`;

export const GET_MY_MIQAAT_RSVPS = gql`
    query myMiqaatRsvps {
        myMiqaatRsvps {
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
