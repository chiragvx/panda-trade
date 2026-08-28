import React from 'react';
import { Checkbox } from 'react95';
import { COLOR, TYPE, LAYOUT, SPACE } from '../../ds/tokens';
import { Toolbar } from '../../ds/components/Toolbar';
import { SegmentedControl } from '../../ds/components/SegmentedControl';
import { Divider } from '../../ds/components/Divider';

interface VolSurfaceControlsProps {
  symbolName: string;
  lastSync: Date | null;
  optionSide: 'CE' | 'PE' | 'BOTH';
  setOptionSide: (v: 'CE' | 'PE' | 'BOTH') => void;
  isWireframe: boolean;
  setIsWireframe: (v: boolean) => void;
  isSmooth: boolean;
  setIsSmooth: (v: boolean) => void;
  searchElement?: React.ReactNode;
}

const OPTION_SIDES = [
  { label: 'CE', value: 'CE' },
  { label: 'PE', value: 'PE' },
  { label: 'BOTH', value: 'BOTH' },
];

export const VolSurfaceControls: React.FC<VolSurfaceControlsProps> = ({
  symbolName,
  lastSync,
  optionSide,
  setOptionSide,
  isWireframe,
  setIsWireframe,
  isSmooth,
  setIsSmooth,
  searchElement,
}) => {
  return (
    <Toolbar stretch>
      <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2], padding: `0 ${LAYOUT.cellPadH}`, height: '100%' }}>
        <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.black, color: COLOR.text.primary, letterSpacing: TYPE.letterSpacing.caps }}>
          {symbolName}
        </span>
        <span style={{ fontSize: TYPE.size.xs, color: COLOR.text.muted, fontWeight: TYPE.weight.bold, letterSpacing: TYPE.letterSpacing.tight }}>
          VOL_SURFACE_3D
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'stretch', height: '100%' }}>
        {lastSync && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', padding: `0 ${LAYOUT.cellPadH}` }}>
              <span style={{ fontSize: TYPE.size.xs, color: COLOR.text.muted, fontVariantNumeric: 'tabular-nums', fontWeight: TYPE.weight.black, fontFamily: TYPE.family.mono }}>
                {lastSync.toLocaleTimeString()}
              </span>
            </div>
            <Divider orientation="vertical" />
          </>
        )}

        <SegmentedControl
          options={OPTION_SIDES}
          value={optionSide}
          onChange={(v) => setOptionSide(v as 'CE' | 'PE' | 'BOTH')}
          style={{ border: 'none', background: 'transparent' }}
        />

        <Divider orientation="vertical" />

        <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[3], padding: `0 ${LAYOUT.cellPadH}` }}>
          <Checkbox
            label="WIRE"
            checked={isWireframe}
            onChange={(e) => setIsWireframe(e.target.checked)}
            style={{ margin: 0 }}
          />
          <Checkbox
            label="SMOOTH"
            checked={isSmooth}
            onChange={(e) => setIsSmooth(e.target.checked)}
            style={{ margin: 0 }}
          />
        </div>

        {searchElement && (
          <>
            <Divider orientation="vertical" />
            <div style={{ width: '200px', display: 'flex', alignItems: 'center', padding: `0 ${LAYOUT.cellPadH}` }}>
              {searchElement}
            </div>
          </>
        )}
      </div>
    </Toolbar>
  );
};
