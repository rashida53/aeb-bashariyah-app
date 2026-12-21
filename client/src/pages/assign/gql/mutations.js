import { gql } from '@apollo/client';

export const SET_ASSIGNMENTS = gql`
    mutation setAssignments($userId: ID!, $niyaaz: Niyaaz!, $sabeel: Sabeel!) {
        setAssignments(userId: $userId, niyaaz: $niyaaz, sabeel: $sabeel) {
            niyaaz
            sabeel
        }
    }
`;

export const SET_FMB_STATUS = gql`
    mutation setFmbStatus($userId: ID!, $active: Boolean!, $smallOnly: Boolean!) {
        setFmbStatus(userId: $userId, active: $active, smallOnly: $smallOnly) {
            active
            smallOnly
        }
    }
`;
