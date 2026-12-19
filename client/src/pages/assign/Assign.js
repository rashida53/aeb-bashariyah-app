import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import Nav from '../../components/Nav';
import { NIYAAZ_OPTIONS, niyaazLabel } from '../../utils/niyaaz';
import { GET_ASSIGN_USERS, GET_USER_NIYAAZ } from './gql/queries';
import { SET_NIYAAZ } from './gql/mutations';
import './Assign.css';

const MAX_RESULTS = 50;

const Assign = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedUser, setSelectedUser] = useState(null);
    const [showDropdown, setShowDropdown] = useState(false);
    const [niyaaz, setNiyaaz] = useState('na');
    const [savedMessage, setSavedMessage] = useState('');
    const [saveError, setSaveError] = useState('');

    const { data: usersData, loading: usersLoading, error: usersError } = useQuery(GET_ASSIGN_USERS);
    const users = usersData?.assignUsers || [];

    const { data: niyaazData, loading: niyaazLoading } = useQuery(GET_USER_NIYAAZ, {
        variables: { userId: selectedUser?.userId || '' },
        skip: !selectedUser,
        fetchPolicy: 'network-only',
    });
    const currentNiyaaz = niyaazData?.userNiyaaz;

    const [saveNiyaaz, { loading: saving }] = useMutation(SET_NIYAAZ);

    useEffect(() => {
        if (currentNiyaaz) setNiyaaz(currentNiyaaz);
    }, [currentNiyaaz]);

    const term = searchTerm.trim().toLowerCase();
    const filteredUsers = term
        ? users
              .filter((u) => u.fullName.toLowerCase().includes(term) || u.hofIts.includes(term))
              .slice(0, MAX_RESULTS)
        : [];

    const handleInputChange = (e) => {
        setSearchTerm(e.target.value);
        setSelectedUser(null);
        setShowDropdown(true);
        setSavedMessage('');
        setSaveError('');
    };

    const handleSelectUser = (user) => {
        setSelectedUser(user);
        setSearchTerm(user.fullName);
        setShowDropdown(false);
        setSavedMessage('');
        setSaveError('');
    };

    const handleBlur = () => {
        setTimeout(() => setShowDropdown(false), 200);
    };

    const handleSave = async () => {
        setSavedMessage('');
        setSaveError('');
        try {
            const { data } = await saveNiyaaz({
                variables: { userId: selectedUser.userId, niyaaz },
                refetchQueries: [{ query: GET_USER_NIYAAZ, variables: { userId: selectedUser.userId } }],
            });
            setSavedMessage(`Saved: ${selectedUser.fullName} is now Niyaaz ${niyaazLabel(data.setNiyaaz)}.`);
        } catch (err) {
            setSaveError(err.message.replace('GraphQL error: ', '') || 'Could not save. Please try again.');
        }
    };

    const isUnchanged = !!currentNiyaaz && niyaaz === currentNiyaaz;

    return (
        <>
            <Nav />
            <div className="pageContainer">
                <h1>Assign</h1>

                <div className="card assignCard">
                    <div className="assignSearch">
                        <label htmlFor="assignUserSearch">HOF Name</label>
                        <div className="assignTypeahead">
                            <input
                                id="assignUserSearch"
                                type="text"
                                value={searchTerm}
                                onChange={handleInputChange}
                                onFocus={() => searchTerm && setShowDropdown(true)}
                                onBlur={handleBlur}
                                placeholder={usersLoading ? 'Loading members…' : 'Type a name or HOF ITS…'}
                                className="assignSearchInput"
                                autoComplete="off"
                                role="combobox"
                                aria-expanded={showDropdown && !!searchTerm}
                                aria-controls="assignUserOptions"
                            />
                            {showDropdown && searchTerm && (
                                <div className="assignDropdown" id="assignUserOptions" role="listbox">
                                    {filteredUsers.length > 0 ? (
                                        filteredUsers.map((u) => (
                                            <div
                                                key={u.userId}
                                                className="assignDropdownOption"
                                                role="option"
                                                aria-selected={selectedUser?.userId === u.userId}
                                                onMouseDown={() => handleSelectUser(u)}
                                            >
                                                <span className="assignOptionName">{u.fullName}</span>
                                                <span className="assignOptionMeta">
                                                    {u.zone ? `Mohalla ${u.zone}` : ''}
                                                    {!u.isActive && <span className="assignInactiveTag">Inactive account</span>}
                                                </span>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="assignDropdownEmpty">No members found</div>
                                    )}
                                </div>
                            )}
                        </div>
                        {usersError && <span className="formError">{usersError.message.replace('GraphQL error: ', '')}</span>}
                    </div>

                    {selectedUser && (
                        <div className="assignEditor">
                            <div className="assignSelected">
                                <h3>{selectedUser.fullName}</h3>
                                <span className="assignSelectedMeta">
                                    HOF ITS {selectedUser.hofIts}
                                    {selectedUser.zone ? ` · Mohalla ${selectedUser.zone}` : ''}
                                </span>
                            </div>

                            <fieldset className="assignOptions" disabled={niyaazLoading || saving}>
                                <legend>Niyaaz</legend>
                                {NIYAAZ_OPTIONS.map((o) => (
                                    <label key={o.value} className={`assignOption ${niyaaz === o.value ? 'selected' : ''}`}>
                                        <input
                                            type="radio"
                                            name="niyaaz"
                                            value={o.value}
                                            checked={niyaaz === o.value}
                                            onChange={() => {
                                                setNiyaaz(o.value);
                                                setSavedMessage('');
                                            }}
                                        />
                                        <span>{o.label}</span>
                                        {currentNiyaaz === o.value && <span className="assignCurrent">Current</span>}
                                    </label>
                                ))}
                            </fieldset>

                            {saveError && <div className="formSubmitError">{saveError}</div>}
                            {savedMessage && <div className="assignSaved" role="status">{savedMessage}</div>}

                            <button
                                type="button"
                                className="btnPrimary"
                                onClick={handleSave}
                                disabled={niyaazLoading || saving || isUnchanged}
                            >
                                {saving ? 'Saving…' : 'Save'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default Assign;
