export const ASSIGNMENT_FIELDS = [
    {
        key: 'niyaaz',
        title: 'Niyaaz',
        options: [
            { value: 'calendar', label: 'Calendar Host', badge: 'Calendar' },
            { value: 'contribution', label: 'Contributor' },
            { value: 'na', label: 'Inactive' },
        ],
    },
    {
        key: 'sabeel',
        title: 'Sabeel',
        options: [
            { value: 'full', label: 'Full' },
            { value: 'partial', label: 'Partial' },
            { value: 'na', label: 'Inactive' },
        ],
    },
];

export const DEFAULT_ASSIGNMENTS = Object.fromEntries(ASSIGNMENT_FIELDS.map((f) => [f.key, 'na']));

export const assignmentLabel = (fieldKey, value) => {
    if (value === 'student') return 'Student';
    const field = ASSIGNMENT_FIELDS.find((f) => f.key === fieldKey);
    const option = field?.options.find((o) => o.value === value);
    return option ? option.label : 'Inactive';
};

export const assignmentBadge = (fieldKey, value) => {
    const field = ASSIGNMENT_FIELDS.find((f) => f.key === fieldKey);
    const option = field?.options.find((o) => o.value === value);
    return option?.badge || assignmentLabel(fieldKey, value);
};
