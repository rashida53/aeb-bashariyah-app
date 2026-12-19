import { gql } from '@apollo/client';

export const SET_NIYAAZ = gql`
    mutation setNiyaaz($userId: ID!, $niyaaz: Niyaaz!) {
        setNiyaaz(userId: $userId, niyaaz: $niyaaz)
    }
`;
