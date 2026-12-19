import { gql } from '@apollo/client';

export const SET_ASSIGNMENTS = gql`
    mutation setAssignments($userId: ID!, $niyaaz: Niyaaz!, $sabeel: Sabeel!) {
        setAssignments(userId: $userId, niyaaz: $niyaaz, sabeel: $sabeel) {
            niyaaz
            sabeel
        }
    }
`;
