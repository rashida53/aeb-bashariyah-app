import React from 'react';
import { useQuery } from '@apollo/client';
import Nav from '../../components/Nav';
import { GET_ME } from '../user/gql/queries';

const Profile = () => {
    const { data, loading } = useQuery(GET_ME);

    return (
        <>
            <Nav />
            <div className="pageContainer">
                <h1>Profile</h1>
                <div className="card">
                    <div className="detailRow">
                        <label>Full Name</label>
                        <span className="detailValue">
                            {loading ? 'Loading...' : data?.me?.memberFullName}
                        </span>
                    </div>
                </div>
            </div>
        </>
    );
};

export default Profile;
