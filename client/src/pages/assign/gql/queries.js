import { gql } from '@apollo/client';

export const GET_ASSIGN_USERS = gql`
    query assignUsers {
        assignUsers {
            userId
            fullName
            hofIts
            zone
            isActive
        }
    }
`;

export const GET_USER_NIYAAZ = gql`
    query userNiyaaz($userId: ID!) {
        userNiyaaz(userId: $userId)
    }
`;
