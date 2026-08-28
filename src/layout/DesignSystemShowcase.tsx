import React from 'react';
import { Activity, Search, Settings, ShieldCheck, X, Zap } from 'lucide-react';
import {
  Button as R95Button,
  Checkbox,
  GroupBox,
  ProgressBar,
  Radio,
  Separator,
  Window,
  WindowContent,
  WindowHeader,
} from 'react95';
import {
  ActionWrapper,
  BrandLockup,
  Button,
  COLOR,
  CommandSurface,
  FieldWrapper,
  FormField,
  IconWrapper,
  Input,
  KeyBadge,
  MetricWrapper,
  PageShell,
  SectionHeader,
  Select,
  SPACE,
  StatusWrapper,
  Tag,
  Text,
  Toolbar,
} from '../ds';

export const DesignSystemShowcase: React.FC = () => {
  const [orderType, setOrderType] = React.useState<'market' | 'limit'>('market');
  const [confirmBeforeSubmit, setConfirmBeforeSubmit] = React.useState(true);
  const [fillPct, setFillPct] = React.useState(62);

  return (
    <PageShell
      title="DESIGN SYSTEM"
      subtitle="react95-composed ds atoms/shells, plus raw library primitives used unmodified"
      icon={<Zap size={12} />}
      tone="accent"
      actions={
        <div style={{ display: 'flex', gap: SPACE[2] }}>
          <StatusWrapper label="SHOWCASE" tone="accent" />
          <KeyBadge keys="/design-system" />
        </div>
      }
    >
      <div style={{ display: 'grid', gap: SPACE[6] }}>
        <SectionHeader title="WRAPPERS" subtitle="Identity, metrics, actions, and status surfaces." />
        <div style={{ display: 'flex', gap: SPACE[3], flexWrap: 'wrap' }}>
          <BrandLockup icon={<Activity size={12} />} title="Watchlist" subtitle="table archetype" />
          <MetricWrapper label="FUNDS" value="₹12,54,320" tone="accent" />
          <StatusWrapper label="LIVE" tone="up" />
          <ActionWrapper tone="accent">
            <Settings size={14} />
          </ActionWrapper>
        </div>

        <SectionHeader title="ATOMS" subtitle="Shared control scale, financial color semantics, and iconography." />
        <div style={{ display: 'flex', gap: SPACE[3], flexWrap: 'wrap', alignItems: 'center' }}>
          <Button variant="ghost">GHOST</Button>
          <Button variant="accent">ACCENT</Button>
          <Button variant="filled">FILLED</Button>
          <Button variant="buy">BUY</Button>
          <Button variant="sell">SELL</Button>
          <KeyBadge keys="CTRL + K" />
          <IconWrapper icon={<ShieldCheck size={12} />} tone="accent" />
        </div>
        <div style={{ display: 'flex', gap: SPACE[3], flexWrap: 'wrap', alignItems: 'center' }}>
          <Tag label="CONNECTED" variant="up" />
          <Tag label="DISCONNECTED" variant="down" />
          <Tag label="PENDING" variant="warning" />
          <Tag label="INFO" variant="info" />
          <Tag label="NSE" variant="nse" />
          <Tag label="BSE" variant="bse" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: SPACE[4] }}>
          <FormField label="SEARCH">
            <FieldWrapper prefix={<Search size={14} color={COLOR.text.muted} />}>
              <Input value="NIFTY 50" readOnly variant="ghost" inputSize="md" style={{ border: 'none', height: '100%' }} />
            </FieldWrapper>
          </FormField>
          <FormField label="STATUS FILTER">
            <Select defaultValue="CONNECTED">
              <option value="CONNECTED">CONNECTED</option>
              <option value="DISCONNECTED">DISCONNECTED</option>
            </Select>
          </FormField>
        </div>

        <SectionHeader title="SHELLS" subtitle="Toolbar, command surface, and widget-like composition." />
        <div style={{ border: `1px solid ${COLOR.bg.border}`, background: COLOR.bg.surface }}>
          <Toolbar>
            <Toolbar.Left>
              <BrandLockup icon={<Zap size={12} />} title="Chart Widget" subtitle="stacked header" tone="accent" />
            </Toolbar.Left>
            <Toolbar.Right>
              <StatusWrapper label="READY" tone="up" />
            </Toolbar.Right>
          </Toolbar>
          <div style={{ padding: SPACE[4] }}>
            <Text size="sm" color="secondary">
              Shared shell primitives let widgets keep behavior while moving chrome ownership into the design system.
            </Text>
          </div>
        </div>

        <CommandSurface
          width="100%"
          title="Command Surface"
          footer={<div style={{ padding: SPACE[3] }}><StatusWrapper label="TERMINAL_READY" tone="up" /></div>}
        >
          <div style={{ padding: SPACE[4], display: 'grid', gap: SPACE[2] }}>
            <Text weight="bold">NIFTY 50</Text>
            <Text size="xs" color="muted">Registry-driven command rows and keyboard affordances live here.</Text>
          </div>
        </CommandSurface>

        <SectionHeader
          title="REACT95 PRIMITIVES"
          subtitle="Library chrome used directly, unmodified — Window, GroupBox, Checkbox, Radio, ProgressBar."
        />
        <div style={{ display: 'flex', gap: SPACE[4], flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <Window style={{ width: '22rem', flexShrink: 0 }}>
            <WindowHeader active style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Order Ticket — NIFTY 50</span>
              <R95Button square size="sm" aria-label="Close">
                <X size={10} />
              </R95Button>
            </WindowHeader>
            <WindowContent>
              <GroupBox label="ORDER TYPE" style={{ marginBottom: SPACE[3] }}>
                <Radio
                  name="orderType"
                  label="Market"
                  value="market"
                  checked={orderType === 'market'}
                  onChange={() => setOrderType('market')}
                />
                <Radio
                  name="orderType"
                  label="Limit"
                  value="limit"
                  checked={orderType === 'limit'}
                  onChange={() => setOrderType('limit')}
                />
              </GroupBox>

              <Checkbox
                label="Confirm before submit"
                checked={confirmBeforeSubmit}
                onChange={(e) => setConfirmBeforeSubmit(e.target.checked)}
              />

              <Separator style={{ margin: `${SPACE[3]} 0` }} />

              <Text size="xs" color="muted" style={{ display: 'block', marginBottom: SPACE[1] }}>
                FILL PROGRESS
              </Text>
              <ProgressBar value={fillPct} />
            </WindowContent>
          </Window>

          <div style={{ maxWidth: '20rem', display: 'grid', gap: SPACE[3] }}>
            <Text size="sm" color="secondary">
              Window, WindowHeader, WindowContent, GroupBox, Checkbox, Radio, and ProgressBar render here exactly
              as react95 ships them — the library owns every bevel, fill, and border. Only layout props (width,
              margin) are applied from the outside.
            </Text>
            <Button variant="ghost" onClick={() => setFillPct((pct) => (pct >= 100 ? 0 : Math.min(100, pct + 8)))}>
              + FILL 8%
            </Button>
          </div>
        </div>
      </div>
    </PageShell>
  );
};
