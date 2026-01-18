// ============================================================================
// Feature Selector - Home screen for Figbar Assistant
// ============================================================================

import React from 'react';
import { Feature, FeatureId } from '../../shared/types';

interface FeatureSelectorProps {
  features: Feature[];
  onSelect: (featureId: FeatureId) => void;
}

export function FeatureSelector({ features, onSelect }: FeatureSelectorProps) {
  return (
    <div className="landing-view">
      {/* Header */}
      <div className="landing-header">
        <h1>🧲 Figbar Assistant</h1>
      </div>

      {/* Feature List */}
      <div className="feature-list">
        {features.map((feature) => (
          <button
            key={feature.id}
            className="feature-item"
            onClick={() => feature.enabled && onSelect(feature.id)}
            disabled={!feature.enabled}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 'var(--spacing-3)',
              padding: 'var(--spacing-4)',
              width: '100%',
              border: 'none',
              borderBottom: '1px solid var(--slate-200)',
              background: feature.enabled ? 'var(--white)' : 'var(--slate-50)',
              cursor: feature.enabled ? 'pointer' : 'not-allowed',
              textAlign: 'left',
              transition: 'background 0.15s ease',
            }}
            onMouseEnter={(e) => {
              if (feature.enabled) {
                e.currentTarget.style.background = 'var(--slate-50)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = feature.enabled
                ? 'var(--white)'
                : 'var(--slate-50)';
            }}
          >
            <span
              style={{
                fontSize: '16px',
                opacity: feature.enabled ? 1 : 0.5,
              }}
            >
              {feature.icon}
            </span>
            <div className="landing-feature">
              <span
                className="feature-title"
                style={{
                  opacity: feature.enabled ? 1 : 0.5,
                }}
              >
                {feature.name}
              </span>
              <span
                className="feature-description"
                style={{
                  opacity: feature.enabled ? 1 : 0.5,
                }}
              >
                {feature.description}
              </span>
              {!feature.enabled && (
                <span
                  style={{
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--slate-500)',
                    fontStyle: 'italic',
                    marginTop: 'var(--spacing-1)',
                  }}
                >
                  Coming soon
                </span>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
