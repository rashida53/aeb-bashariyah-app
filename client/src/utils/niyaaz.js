export const NIYAAZ_OPTIONS = [
    { value: 'calendar', label: 'Calendar Host' },
    { value: 'contribution', label: 'Contributor' },
    { value: 'na', label: 'Inactive' },
];

export const niyaazLabel = (value) =>
    (NIYAAZ_OPTIONS.find((o) => o.value === value) || NIYAAZ_OPTIONS[2]).label;
