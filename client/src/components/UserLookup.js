import React, { useState } from 'react';
import { useQuery } from '@apollo/client';
import { GET_ASSIGN_USERS } from '../pages/assign/gql/queries';

const MAX_RESULTS = 50;

export default function UserLookup({ onSelect, onClear }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [showDropdown, setShowDropdown] = useState(false);
    const { data, loading, error } = useQuery(GET_ASSIGN_USERS);
    const users = data?.assignUsers || [];

    const term = searchTerm.trim().toLowerCase();
    const filteredUsers = term
        ? users.filter((u) => u.fullName.toLowerCase().includes(term) || u.hofIts.includes(term)).slice(0, MAX_RESULTS)
        : [];

    const handleChange = (e) => {
        setSearchTerm(e.target.value);
        setShowDropdown(true);
        onClear();
    };

    const handleSelect = (user) => {
        setSearchTerm(user.fullName);
        setShowDropdown(false);
        onSelect(user);
    };

    return (
        <div className="assignSearch">
            <label htmlFor="profileUserSearch">Search</label>
            <div className="assignTypeahead">
                <input
                    id="profileUserSearch"
                    type="text"
                    value={searchTerm}
                    onChange={handleChange}
                    onFocus={() => searchTerm && setShowDropdown(true)}
                    onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
                    placeholder={loading ? 'Loading members…' : 'Type a name or HOF ITS…'}
                    className="assignSearchInput"
                    autoComplete="off"
                    role="combobox"
                    aria-expanded={showDropdown && !!searchTerm}
                    aria-controls="profileUserOptions"
                />
                {showDropdown && searchTerm && (
                    <div className="assignDropdown" id="profileUserOptions" role="listbox">
                        {filteredUsers.length > 0 ? (
                            filteredUsers.map((u) => (
                                <div
                                    key={u.userId}
                                    className="assignDropdownOption"
                                    role="option"
                                    aria-selected={false}
                                    onMouseDown={() => handleSelect(u)}
                                >
                                    <span className="assignOptionName">{u.fullName}</span>
                                    <span className="assignOptionMeta">{u.zone ? `Mohalla ${u.zone}` : ''}</span>
                                </div>
                            ))
                        ) : (
                            <div className="assignDropdownEmpty">No members found</div>
                        )}
                    </div>
                )}
            </div>
            {error && <span className="formError">{error.message.replace('GraphQL error: ', '')}</span>}
        </div>
    );
}
