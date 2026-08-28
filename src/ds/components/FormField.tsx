import React from 'react';
import { SPACE, TYPE, COLOR } from '../tokens';
import { maybeHumanizeNode } from '../textFormat';

interface FormFieldProps {
  label: React.ReactNode;
  hint?: React.ReactNode;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

// Classic Win95 dialog field: a plain label above its control. Labels/hints are
// chrome text, not tabular data, so they inherit ms_sans_serif from <body>
// rather than hardcoding a fontFamily (hard rule: only numeric/tabular data
// keeps the mono face). Intentionally NOT wrapped in a GroupBox — GroupBox is
// for titling a cluster of several fields, not a single one.
export const FormField: React.FC<FormFieldProps> = ({ label, hint, children, style }) => (
  <label style={{ display: 'flex', flexDirection: 'column', gap: SPACE[1], ...style }}>
    <span
      style={{
        fontSize: TYPE.size.xs,
        fontWeight: TYPE.weight.bold,
        color: COLOR.text.primary,
      }}
    >
      {maybeHumanizeNode(label)}
    </span>
    {children}
    {hint ? (
      <span
        style={{
          fontSize: TYPE.size.xs,
          color: COLOR.text.muted,
          lineHeight: TYPE.lineHeight.standard,
        }}
      >
        {maybeHumanizeNode(hint)}
      </span>
    ) : null}
  </label>
);
