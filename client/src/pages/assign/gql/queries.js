import { gql } from '@apollo/client';

export const GET_ASSIGN_USERS = gql`
    query assignUsers {
        assignUsers {
            userId
            fullName
            hofIts
            zone
        }
    }
`;

export const GET_USER_ASSIGNMENTS = gql`
    query userAssignments($userId: ID!) {
        userAssignments(userId: $userId) {
            niyaaz
            sabeel
        }
    }
`;
