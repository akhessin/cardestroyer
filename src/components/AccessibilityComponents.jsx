import React from 'react';

export const AccessibilitySettings = ({ preferences, onUpdate }) => {
  return (
    <div className="space-y-4">
      {/* Placeholder accessibility settings */}
    </div>
  );
};

export const SkipLink = ({ href, children }) => {
  return (
    <a
      href={href}
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-primary-start text-white px-4 py-2 rounded-lg z-50"
    >
      {children}
    </a>
  );
};

export const ScreenReaderOnly = ({ children, ...props }) => {
  return (
    <span className="sr-only" {...props}>
      {children}
    </span>
  );
};