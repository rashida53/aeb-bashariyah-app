import React from 'react';
import { useQuery } from '@apollo/client';
import Nav from '../../components/Nav';
import { GET_ME, GET_MOHALLA, GET_MY_ASSIGNMENTS, GET_MY_MIQAAT_RSVPS } from '../user/gql/queries';
import { ASSIGNMENT_FIELDS, assignmentBadge } from '../../utils/assignments';
import './Profile.css';

const formatMiqaatDate = (iso) =>
    iso
        ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
        : '';

const Profile = () => {
    const { data, loading } = useQuery(GET_ME);
    const { data: mohallaData, loading: mohallaLoading, error: mohallaError } = useQuery(GET_MOHALLA);
    const {
        data: rsvpData,
        loading: rsvpLoading,
        error: rsvpError,
    } = useQuery(GET_MY_MIQAAT_RSVPS, { fetchPolicy: 'cache-and-network' });
    const miqaatRsvps = rsvpData?.myMiqaatRsvps || [];
    const { data: assignmentsData } = useQuery(GET_MY_ASSIGNMENTS, { fetchPolicy: 'cache-and-network' });
    const assignments = assignmentsData?.myAssignments;

    const me = data?.me;
    const households = mohallaData?.mohallaMembers || [];

    const sameName = (a, b) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
    const isHof = !!me && me.memberIts === me.memberHof;
    const spouseName = isHof
        ? me?.userSpouseName
        : sameName(me?.memberFullName, me?.userSpouseName)
            ? me?.userFullName
            : null;
    const isFmbActive = (me?.roles || []).includes('FMB_USER');

    return (
        <>
            <Nav />
            <div className="pageContainer">
                <h1>Profile</h1>

                <div className="card profileCard">
                    {loading ? (
                        <p>Loading...</p>
                    ) : (
                        <>
                            <div className="profileHeader">
                                <div>
                                    <h3 className="profileName">{me?.memberFullName}</h3>
                                    {me?.memberHof && <span className="profileHofIts">HOF ITS {me.memberHof}</span>}
                                </div>
                            </div>

                            <div className="profileDetails">
                                {spouseName && (
                                    <div className="detailRow">
                                        <label>Spouse</label>
                                        <span className="detailValue">{spouseName}</span>
                                    </div>
                                )}
                                <div className="detailRow">
                                    <label>Mohalla</label>
                                    <span className="detailValue">{me?.userZone}</span>
                                </div>
                                <div className="detailRow">
                                    <label>Faiz ul Mawaid al Burhaniyah</label>
                                    <span className={`statusBadge ${isFmbActive ? 'active' : 'inactive'}`}>
                                        {isFmbActive ? 'Active' : 'Inactive'}
                                    </span>
                                </div>
                                {ASSIGNMENT_FIELDS.map((field) => {
                                    const value = assignments?.[field.key];
                                    return (
                                        <div className="detailRow" key={field.key}>
                                            <label>{field.title}</label>
                                            {value ? (
                                                <span className={`statusBadge ${value === 'na' ? 'inactive' : 'active'}`}>
                                                    {assignmentBadge(field.key, value)}
                                                </span>
                                            ) : (
                                                <span className="detailValue">Loading...</span>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </div>

                <div className="card">
                    <div className="mohallaHeader">
                        <h4>Miqaats</h4>
                    </div>

                    {rsvpLoading && !rsvpData && <p>Loading...</p>}
                    {rsvpError && <p className="formError">Could not load recent miqaats. Refresh to try again.</p>}
                    {!rsvpLoading && !rsvpError && miqaatRsvps.length === 0 && (
                        <p className="mohallaEmpty">No miqaats yet.</p>
                    )}

                    {miqaatRsvps.length > 0 && (
                        <table className="miqaatTable">
                            <thead>
                                <tr>
                                    <th scope="col">Miqaat</th>
                                    <th scope="col">RSVP</th>
                                </tr>
                            </thead>
                            <tbody>
                                {miqaatRsvps.map((m) => (
                                    <tr key={m.miqaatId}>
                                        <td>
                                            <span className="miqaatTitle">{m.title}</span>
                                            {m.date && <span className="miqaatDate">{formatMiqaatDate(m.date)}</span>}
                                        </td>
                                        <td>
                                            <span className={`statusBadge ${m.rsvp ? 'active' : 'inactive'}`}>
                                                {m.rsvp ? 'Yes' : 'No'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                <div className="card">
                    <div className="mohallaHeader">
                        <h4>Mohalla</h4>
                        {!mohallaLoading && !mohallaError && (
                            <span className="mohallaCount">
                                {households.length} {households.length === 1 ? 'household' : 'households'}
                            </span>
                        )}
                    </div>

                    {mohallaLoading && <p>Loading...</p>}
                    {mohallaError && <p className="formError">Could not load your mohalla. Refresh to try again.</p>}
                    {!mohallaLoading && !mohallaError && households.length === 0 && (
                        <p className="mohallaEmpty">No other households are listed in your mohalla yet.</p>
                    )}

                    {households.length > 0 && (
                        <ul className="mohallaList">
                            {households.map((h) => {
                                const isMine = h.userId === me?.userId;
                                return (
                                    <li key={h.userId} className={isMine ? 'mine' : ''}>
                                        <span className="mohallaName">{h.fullName}</span>
                                        {isMine && <span className="mohallaYou">You</span>}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>
        </>
    );
};

export default Profile;
