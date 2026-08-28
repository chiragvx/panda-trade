import React from 'react';
import { TextInput } from 'react95';
import { COLOR, SPACE, TYPE } from '../tokens';

type InputVariant = 'ghost' | 'solid';
type InputSize    = 'sm' | 'md' | 'lg';

// react95's TextInput has no size tiers of its own (its sunken field is a fixed ~36px). These
// heights are applied via `style`, which TextInput forwards to the sunken-field WRAPPER (never
// to its own border/background) — pure layout, its bevel chrome is untouched.
const HEIGHT: Record<InputSize, string> = {
  sm: '2rem',
  md: '2.25rem',
  lg: '2.5rem',
};

interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  variant?:  InputVariant;
  inputSize?: InputSize;
  rightEl?:  React.ReactNode;
  style?:    React.CSSProperties;
}

/**
 * Input — standardized text/number input, composing react95's TextInput.
 * Replaces 5+ different inline input style objects across the app.
 * Heights: sm=32px | md=36px | lg=40px.
 *
 * variant 'solid' -> TextInput variant="default" (sunken field, authentic Win95 well)
 * variant 'ghost'  -> TextInput variant="flat" (react95's flatter, lower-emphasis field chrome)
 *
 * Numeric/tabular fields (qty, price, SL, target, …) are the dominant use of this atom in a
 * trading terminal, so it keeps TYPE.family.mono by default per the design-system contract —
 * TextInput's inner input has `font-family: inherit`, so this reaches it through the wrapper's
 * `style` without touching react95's own stylesheet. Its font-size (1rem, fixed by react95, NOT
 * `inherit`) cannot be overridden this way — see risks in the migration report.
 */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ variant = 'solid', inputSize = 'md', rightEl, style, ...rest }, ref) => {

    const field = (
      <TextInput
        ref={ref as React.Ref<HTMLInputElement | HTMLTextAreaElement>}
        variant={variant === 'ghost' ? 'flat' : 'default'}
        style={{
          width: '100%',
          height: HEIGHT[inputSize],
          minHeight: HEIGHT[inputSize],
          fontFamily: TYPE.family.mono,
          caretColor: COLOR.semantic.info,
          ...style,
        }}
        {...rest}
      />
    );

    if (rightEl) {
      return (
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          {field}
          <div style={{ position: 'absolute', right: SPACE[3], pointerEvents: 'none', color: COLOR.text.muted, display: 'flex', alignItems: 'center' }}>
            {rightEl}
          </div>
        </div>
      );
    }

    return field;
  }
);

Input.displayName = 'Input';
