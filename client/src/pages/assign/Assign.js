import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import Nav from '../../components/Nav';
import SliderToggle from '../../components/SliderToggle';
import { ASSIGNMENT_FIELDS, DEFAULT_ASSIGNMENTS, assignmentLabel } from '../../utils/assignments';
import { GET_ASSIGN_USERS, GET_USER_ASSIGNMENTS, GET_USER_FMB_STATUS } from './gql/queries';
import { SET_ASSIGNMENTS, SET_FMB_STATUS } from './gql/mutations';
import './Assign.css';

const MAX_RESULTS = 50;

const Assign = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedUser, setSelectedUser] = useState(null);
    const [showDropdown, setShowDropdown] = useState(false);
    const [values, setValues] = useState(DEFAULT_ASSIGNMENTS);
    const [savedMessage, setSavedMessage] = useState('');
    const [saveError, setSaveError] = useState('');

    const { data: usersData, loading: usersLoading, error: usersError } = useQuery(GET_ASSIGN_USERS);
    const users = usersData?.assignUsers || [];

    const { data: assignmentsData, loading: assignmentsLoading } = useQuery(GET_USER_ASSIGNMENTS, {
        variables: { userId: selectedUser?.userId || '' },
        skip: !selectedUser,
        fetchPolicy: 'network-only',
    });
    const current = assignmentsData?.userAssignments;

    const { data: fmbData, loading: fmbLoading } = useQuery(GET_USER_FMB_STATUS, {
        variables: { userId: selectedUser?.userId || '' },
        skip: !selectedUser,
        fetchPolicy: 'network-only',
    });
    const currentFmb = fmbData?.userFmbStatus;
    const [fmb, setFmb] = useState({ active: false, smallOnly: false });

    const [saveAssignments, { loading: savingAssignments }] = useMutation(SET_ASSIGNMENTS);
    const [saveFmb, { loading: savingFmb }] = useMutation(SET_FMB_STATUS);
    const saving = savingAssignments || savingFmb;

    useEffect(() => {
        if (current) {
            setValues(Object.fromEntries(ASSIGNMENT_FIELDS.map((f) => [f.key, current[f.key]])));
        }
    }, [current]);

    useEffect(() => {
        if (currentFmb) {
            setFmb({ active: currentFmb.active, smallOnly: currentFmb.smallOnly });
        }
    }, [currentFmb]);

    const setFieldValue = (key, value) => {
        setValues((prev) => ({ ...prev, [key]: value }));
        setSavedMessage('');
    };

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
            const messages = [];
            if (!assignmentsUnchanged) {
                const { data } = await saveAssignments({
                    variables: { userId: selectedUser.userId, ...values },
                    refetchQueries: [{ query: GET_USER_ASSIGNMENTS, variables: { userId: selectedUser.userId } }],
                });
                messages.push(
                    ASSIGNMENT_FIELDS.map((f) => `${f.title} ${assignmentLabel(f.key, data.setAssignments[f.key])}`).join(
                        ' and '
                    )
                );
            }
            if (!fmbUnchanged) {
                const smallOnly = fmb.active && fmb.smallOnly;
                const { data } = await saveFmb({
                    variables: { userId: selectedUser.userId, active: fmb.active, smallOnly },
                    refetchQueries: [{ query: GET_USER_FMB_STATUS, variables: { userId: selectedUser.userId } }],
                });
                const { active, smallOnly: small } = data.setFmbStatus;
                messages.push(`FMB ${active ? (small ? 'Active (Small Only)' : 'Active') : 'Inactive'}`);
            }
            setSavedMessage(`Saved: ${selectedUser.fullName} is now ${messages.join(' and ')}.`);
        } catch (err) {
            setSaveError(err.message.replace('GraphQL error: ', '') || 'Could not save. Please try again.');
        }
    };

    const assignmentsUnchanged = !!current && ASSIGNMENT_FIELDS.every((f) => values[f.key] === current[f.key]);
    const fmbUnchanged =
        !!currentFmb &&
        fmb.active === currentFmb.active &&
        (!fmb.active || fmb.smallOnly === currentFmb.smallOnly);
    const isUnchanged = assignmentsUnchanged && fmbUnchanged;
    const editorLoading = assignmentsLoading || fmbLoading;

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

                            <SliderToggle
                                id="fmbActive"
                                legend="FMB"
                                offLabel="Inactive"
                                onLabel="Active"
                                checked={fmb.active}
                                onChange={(active) => {
                                    setFmb((prev) => ({ ...prev, active }));
                                    setSavedMessage('');
                                }}
                                disabled={editorLoading || saving}
                            />
                            {fmb.active && (
                                <SliderToggle
                                    id="fmbSmallOnly"
                                    legend="Small Only"
                                    offLabel="No"
                                    onLabel="Yes"
                                    checked={fmb.smallOnly}
                                    onChange={(smallOnly) => {
                                        setFmb((prev) => ({ ...prev, smallOnly }));
                                        setSavedMessage('');
                                    }}
                                    disabled={editorLoading || saving}
                                />
                            )}

                            {ASSIGNMENT_FIELDS.map((field) => (
                                <fieldset key={field.key} className="assignOptions" disabled={editorLoading || saving}>
                                    <legend>{field.title}</legend>
                                    {field.options.map((o) => (
                                        <label
                                            key={o.value}
                                            className={`assignOption ${values[field.key] === o.value ? 'selected' : ''}`}
                                        >
                                            <input
                                                type="radio"
                                                name={field.key}
                                                value={o.value}
                                                checked={values[field.key] === o.value}
                                                onChange={() => setFieldValue(field.key, o.value)}
                                            />
                                            <span>{o.label}</span>
                                            {current?.[field.key] === o.value && <span className="assignCurrent">Current</span>}
                                        </label>
                                    ))}
                                </fieldset>
                            ))}

                            {saveError && <div className="formSubmitError">{saveError}</div>}
                            {savedMessage && <div className="assignSaved" role="status">{savedMessage}</div>}

                            <button
                                type="button"
                                className="btnPrimary"
                                onClick={handleSave}
                                disabled={editorLoading || saving || isUnchanged}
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
