import React from 'react';

export default function SliderToggle({ id, legend, offLabel, onLabel, checked, onChange, disabled }) {
    return (
        <div className="sliderToggle">
            <span className="sliderToggleLegend" id={`${id}Legend`}>{legend}</span>
            <div className="sliderToggleControl">
                <span className={`sliderToggleLabel ${!checked ? 'current' : ''}`}>{offLabel}</span>
                <button
                    type="button"
                    id={id}
                    role="switch"
                    aria-checked={checked}
                    aria-labelledby={`${id}Legend`}
                    className={`sliderToggleTrack ${checked ? 'on' : ''}`}
                    onClick={() => onChange(!checked)}
                    disabled={disabled}
                >
                    <span className="sliderToggleThumb" />
                </button>
                <span className={`sliderToggleLabel ${checked ? 'current' : ''}`}>{onLabel}</span>
            </div>
        </div>
    );
}
