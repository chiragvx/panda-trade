import React from 'react';
import { SelectNative } from 'react95';

type SelectSize = 'sm' | 'md' | 'lg';

// react95's SelectNative renders a real native <select> inside a fixed ~36px sunken-field
// wrapper. These heights are applied via `style` on that wrapper only — layout, not chrome.
const HEIGHT: Record<SelectSize, string> = {
  sm: '2rem',
  md: '2.25rem',
  lg: '2.5rem',
};

interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  selectSize?: SelectSize;
  style?: React.CSSProperties;
}

type ParsedOption = { label: string; value: string };

// Adapter: react95's Select/SelectNative take an `options: {label,value}[]` prop, not
// `<option>` children. Every call site in this app still renders `<Select><option .../></Select>`
// (a native-select-shaped API other files depend on and are not being touched in this pass), so
// we parse `children` into react95's shape internally rather than changing the external API.
function optionsFromChildren(children: React.ReactNode): ParsedOption[] {
  return React.Children.toArray(children).reduce<ParsedOption[]>((acc, child) => {
    if (!React.isValidElement<React.OptionHTMLAttributes<HTMLOptionElement>>(child)) return acc;
    const { value, children: optionChildren } = child.props;
    const label =
      typeof optionChildren === 'string' || typeof optionChildren === 'number'
        ? String(optionChildren)
        : value !== undefined
          ? String(value)
          : '';
    acc.push({ label, value: value !== undefined ? String(value) : label });
    return acc;
  }, []);
}

/**
 * Select — Global standardized dropdown, composing react95's SelectNative (a real native
 * <select> under react95's own dropdown-button chrome).
 *
 * External API is unchanged (native-select-shaped: `<option>` children, a DOM `onChange` event,
 * string `value`) — dozens of call sites use it that way and are not part of this migration
 * pass. Internally: children are parsed into react95's `options` prop, and react95's
 * `onChange(selectedOption, meta)` is re-wrapped into a `{ target: { value } }`-shaped event so
 * existing `onChange={e => setX(e.target.value)}` call sites keep working unchanged.
 */
export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ selectSize = 'md', style, children, value, defaultValue, onChange, name, disabled, className, ...rest }, ref) => {
    const options = React.useMemo(() => optionsFromChildren(children), [children]);

    const handleChange = React.useCallback(
      (selectedOption: { value: string; label?: string }) => {
        onChange?.({ target: { value: selectedOption.value, name } } as unknown as React.ChangeEvent<HTMLSelectElement>);
      },
      [onChange, name]
    );

    return (
      <SelectNative
        ref={ref}
        options={options}
        value={value !== undefined ? String(value) : undefined}
        defaultValue={defaultValue !== undefined ? String(defaultValue) : undefined}
        onChange={handleChange}
        name={name}
        disabled={disabled}
        className={className}
        width="100%"
        variant="default"
        style={{ height: HEIGHT[selectSize], minHeight: HEIGHT[selectSize], ...style }}
        {...rest}
      />
    );
  }
);

Select.displayName = 'Select';
