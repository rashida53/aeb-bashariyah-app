import React, { useState } from 'react';
import { useQuery } from '@apollo/client';
import Nav from '../../components/Nav';
import UserLookup from '../../components/UserLookup';
import '../assign/Assign.css';
import {
    GET_ME,
    GET_MOHALLA,
    GET_MY_ASSIGNMENTS,
    GET_MY_MIQAAT_RSVPS,
    GET_USER_PROFILE,
} from '../user/gql/queries';
import { GET_USER_ASSIGNMENTS } from '../assign/gql/queries';
import { ASSIGNMENT_FIELDS, assignmentBadge } from '../../utils/assignments';
import './Profile.css';

const formatMiqaatDate = (iso) =>
    iso
        ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
        : '';

const Profile = () => {
    const [viewedUser, setViewedUser] = useState(null);
    const viewedId = viewedUser?.userId;
    const { data, loading: meLoading } = useQuery(GET_ME);
    const me = data?.me;
    const isHrAdmin = !!me?.roles?.includes('HR_ADMIN');
    const lookupVars = viewedId ? { userId: viewedId } : {};

    const { data: viewedData, loading: viewedLoading } = useQuery(GET_USER_PROFILE, {
        variables: { userId: viewedId },
        skip: !viewedId,
        fetchPolicy: 'cache-and-network',
    });
    const viewed = viewedId ? viewedData?.userProfile : null;
    const loading = viewedId ? viewedLoading && !viewed : meLoading;

    const { data: mohallaData, loading: mohallaLoading, error: mohallaError } = useQuery(GET_MOHALLA, {
        variables: lookupVars,
    });
    const {
        data: rsvpData,
        loading: rsvpLoading,
        error: rsvpError,
    } = useQuery(GET_MY_MIQAAT_RSVPS, { variables: lookupVars, fetchPolicy: 'cache-and-network' });
    const miqaatRsvps = rsvpData?.myMiqaatRsvps || [];
    const { data: myAssignmentsData } = useQuery(GET_MY_ASSIGNMENTS, {
        skip: !!viewedId,
        fetchPolicy: 'cache-and-network',
    });
    const { data: viewedAssignmentsData } = useQuery(GET_USER_ASSIGNMENTS, {
        variables: { userId: viewedId },
        skip: !viewedId,
        fetchPolicy: 'cache-and-network',
    });
    const assignments = viewedId ? viewedAssignmentsData?.userAssignments : myAssignmentsData?.myAssignments;

    const households = mohallaData?.mohallaMembers || [];
    const profileUserId = viewedId || me?.userId;

    const sameName = (a, b) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
    const isHof = !!me && me.memberIts === me.memberHof;
    const ownSpouseName = isHof
        ? me?.userSpouseName
        : sameName(me?.memberFullName, me?.userSpouseName)
            ? me?.userFullName
            : null;
    const spouseName = viewedId ? viewed?.spouseName : ownSpouseName;
    const displayName = viewedId ? viewed?.fullName : me?.memberFullName;
    const displayHofIts = viewedId ? viewed?.hofIts : me?.memberHof;
    const displayZone = viewedId ? viewed?.zone : me?.userZone;
    const isFmbActive = viewedId ? !!viewed?.fmbActive : (me?.roles || []).includes('FMB_USER');

    return (
        <>
            <Nav />
            <div className="pageContainer">
                <h1>Profile</h1>

                {isHrAdmin && (
                    <div className="card userLookup">
                        <UserLookup onSelect={setViewedUser} onClear={() => setViewedUser(null)} />
                    </div>
                )}

                <div className="card profileCard">
                    {loading ? (
                        <p>Loading...</p>
                    ) : (
                        <>
                            <div className="profileHeader">
                                <div>
                                    <h3 className="profileName">{displayName}</h3>
                                    {displayHofIts && <span className="profileHofIts">HOF ITS {displayHofIts}</span>}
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
                                    <span className="detailValue">{displayZone}</span>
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
                        <h4>{viewedId ? 'RSVP for Last 10 Miqaats' : 'Your RSVP for Last 10 Miqaats'}</h4>
                    </div>

                    {rsvpLoading && !rsvpData && <p>Loading...</p>}
                    {rsvpError && <p className="formError">Could not load recent miqaats. Refresh to try again.</p>}
                    {!rsvpLoading && !rsvpError && miqaatRsvps.length === 0 && (
                        <p className="mohallaEmpty">No miqaats yet.</p>
                    )}

                    {miqaatRsvps.length > 0 && (
                        <table className="miqaatTable">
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
                                const isMine = h.userId === profileUserId;
                                return (
                                    <li key={h.userId} className={isMine ? 'mine' : ''}>
                                        <span className="mohallaName">{h.fullName}</span>
                                        {isMine && <span className="mohallaYou">{viewedId ? 'Selected' : 'You'}</span>}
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
