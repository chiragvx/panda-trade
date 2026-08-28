import React, { useState } from 'react';
import { useUpstoxStore } from '../store/useUpstoxStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { Activity, Anchor, ExternalLink, Eye, EyeOff, Globe, Key, Lock, LogIn, Plane, X, Zap } from 'lucide-react';
import { Window, WindowHeader, WindowContent, Button, TextInput, GroupBox, Frame } from 'react95';
import { COLOR, SPACE, TYPE } from '../ds/tokens';

interface ApiConfigModalProps {
  provider: 'UPSTOX' | 'AISSTREAM' | 'NASA' | 'FLIGHTAWARE' | 'RAPIDAPI';
  onClose: () => void;
}

const fieldLabelStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  fontSize: TYPE.size.xs,
  fontWeight: TYPE.weight.bold,
  color: COLOR.text.secondary,
};

const SecureInput: React.FC<{
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  label: string;
  icon: React.ReactNode;
}> = ({ value, onChange, placeholder, label, icon }) => {
  const [visible, setVisible] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <label style={fieldLabelStyle}>{icon} {label}</label>
      <div style={{ display: 'flex', gap: '4px' }}>
        <TextInput
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          fullWidth
        />
        <Button square size="sm" type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Hide' : 'Show'}>
          {visible ? <EyeOff size={14} /> : <Eye size={14} />}
        </Button>
      </div>
    </div>
  );
};

export const ApiConfigModal: React.FC<ApiConfigModalProps> = ({ provider, onClose }) => {
  const upstox = useUpstoxStore();
  const [upstoxKey, setUpstoxKey] = useState(upstox.apiKey);
  const [upstoxSecret, setUpstoxSecret] = useState(upstox.apiSecret);
  const [redirectUrl] = useState(`${window.location.origin}/callback`);

  const settings = useSettingsStore();
  const [aisKey, setAisKey] = useState(settings.aisStreamApiKey);
  const [nasaKey, setNasaKey] = useState(settings.nasaApiKey);
  const [rapidKey, setRapidKey] = useState(settings.rapidApiKey);
  const [flightAwareKey, setFlightAwareKey] = useState(settings.flightAwareApiKey);

  const [isSaving, setIsSaving] = useState(false);

  const providers = {
    UPSTOX: {
      title: 'Upstox Terminal Bridge',
      icon: <Zap size={16} />,
      image: '/upstox_api_guide.png',
      guide: 'Create a Trading API app in the Upstox Developer Portal and register the redirect URI used by this terminal.',
      link: 'https://account.upstox.com/developer/apps',
      handleSave: () => {
        upstox.setCredentials(upstoxKey, upstoxSecret);
      },
    },
    AISSTREAM: {
      title: 'AISStream Marine Protocol',
      icon: <Anchor size={16} />,
      image: '/aisstream_api_guide.png',
      guide: 'Register for a free API key at AISStream.io to enable live global vessel tracking and maritime intelligence.',
      link: 'https://aisstream.io/authenticate',
      handleSave: () => {
        settings.setAisStreamApiKey(aisKey);
        settings.addConnection('aisstream-01');
      },
    },
    NASA: {
      title: 'NASA FIRMS Protocol',
      icon: <Activity size={16} />,
      image: '/nasa_firms_api_guide.png',
      guide: 'Obtain a NASA FIRMS or Earthdata API key to enable live thermal anomaly monitoring.',
      link: 'https://firms.modaps.eosdis.nasa.gov/api/data_availability/',
      handleSave: () => {
        settings.setNasaApiKey(nasaKey);
        settings.addConnection('nasa-01');
      },
    },
    RAPIDAPI: {
      title: 'RapidAPI Economic Intel',
      icon: <Globe size={16} />,
      image: '/rapidapi_guide.png',
      guide: 'Secure a RapidAPI application key to enable live economic calendar and macro-event synchronization.',
      link: 'https://rapidapi.com/toplistaai/api/ultimate-economic-calendar',
      handleSave: () => {
        settings.setRapidApiKey(rapidKey);
        settings.addConnection('rapidapi-01');
      },
    },
    FLIGHTAWARE: {
      title: 'FlightAware AeroAPI',
      icon: <Plane size={16} />,
      image: '/flightaware_guide.png',
      guide: 'Access professional-grade global flight tracking with a personal AeroAPI x-apikey from the FlightAware portal.',
      link: 'https://flightaware.com/commercial/aeroapi/portal',
      handleSave: () => {
        settings.setFlightAwareApiKey(flightAwareKey);
        settings.addConnection('flightaware-01');
      },
    },
  };

  const config = providers[provider];

  const startUpstoxLogin = () => {
    if (!upstoxKey) return;
    const authUrl = `https://api.upstox.com/v2/login/authorization/dialog?response_type=code&client_id=${upstoxKey}&redirect_uri=${encodeURIComponent(redirectUrl)}`;
    window.location.href = authUrl;
  };

  const onSave = () => {
    setIsSaving(true);
    config.handleSave();
    setTimeout(() => {
      setIsSaving(false);
      if (provider !== 'UPSTOX') onClose();
    }, 800);
  };

  const onLogin = () => {
    if (!upstoxKey || !upstoxSecret) return;
    setIsSaving(true);
    config.handleSave();
    setTimeout(() => {
      setIsSaving(false);
      startUpstoxLogin();
    }, 250);
  };

  return (
    <Window shadow style={{ width: '50rem', maxWidth: '95vw', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
      <WindowHeader active style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {config.icon}
          <span>{config.title}</span>
        </span>
        <Button square size="sm" onClick={onClose} aria-label="Close">
          <X size={12} />
        </Button>
      </WindowHeader>

      <WindowContent style={{ flex: 1, minHeight: 0, overflow: 'auto', display: 'grid', gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 1fr)', gap: SPACE[4], alignContent: 'start' }}>
        <GroupBox label="Setup notes" style={{ display: 'flex', flexDirection: 'column', gap: SPACE[3] }}>
          <Frame variant="field" style={{ position: 'relative', minHeight: '140px', overflow: 'hidden', display: 'flex', alignItems: 'flex-end' }}>
            <img
              src={config.image}
              alt="API guide"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.35 }}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            <div style={{ position: 'relative', padding: SPACE[2], background: 'rgba(198,198,198,0.85)', width: '100%' }}>
              <div style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, color: COLOR.semantic.info }}>Provider guide</div>
              <div style={{ fontWeight: TYPE.weight.bold, color: COLOR.text.primary }}>{config.title}</div>
            </div>
          </Frame>

          <p style={{ margin: 0, fontSize: TYPE.size.sm, color: COLOR.text.secondary, lineHeight: TYPE.lineHeight.standard }}>
            {config.guide}
          </p>

          <a
            href={config.link}
            target="_blank"
            rel="noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: TYPE.size.xs,
              fontWeight: TYPE.weight.bold,
              color: COLOR.semantic.info,
              textDecoration: 'none',
            }}
          >
            Get API key from source <ExternalLink size={12} />
          </a>
        </GroupBox>

        <GroupBox label="Configuration" style={{ display: 'flex', flexDirection: 'column', gap: SPACE[3], overflowY: 'auto' }}>
          {provider === 'UPSTOX' && (
            <>
              <SecureInput label="API key (Client ID)" icon={<Key size={12} />} value={upstoxKey} onChange={setUpstoxKey} placeholder="Enter Upstox API key" />
              <SecureInput label="API secret" icon={<Lock size={12} />} value={upstoxSecret} onChange={setUpstoxSecret} placeholder="••••••••••••••••" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={fieldLabelStyle}><Globe size={12} /> Redirect URI</label>
                <TextInput value={redirectUrl} readOnly fullWidth />
              </div>
            </>
          )}

          {provider === 'AISSTREAM' && (
            <SecureInput label="AISStream API key" icon={<Key size={12} />} value={aisKey} onChange={setAisKey} placeholder="Paste AISStream token" />
          )}

          {provider === 'NASA' && (
            <SecureInput label="NASA FIRMS API key" icon={<Key size={12} />} value={nasaKey} onChange={setNasaKey} placeholder="Paste NASA FIRMS token" />
          )}

          {provider === 'FLIGHTAWARE' && (
            <SecureInput label="FlightAware X-ApiKey" icon={<Key size={12} />} value={flightAwareKey} onChange={setFlightAwareKey} placeholder="Enter AeroAPI key" />
          )}

          {provider === 'RAPIDAPI' && (
            <SecureInput label="RapidAPI key" icon={<Key size={12} />} value={rapidKey} onChange={setRapidKey} placeholder="Paste X-RapidAPI-Key" />
          )}
        </GroupBox>
      </WindowContent>

      <Frame variant="status" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: SPACE[3], padding: '4px 8px', flexShrink: 0 }}>
        <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, color: isSaving ? COLOR.semantic.warning : COLOR.semantic.up }}>
          {isSaving ? 'STORAGE_UPDATING' : 'READY'}
        </span>
        <div style={{ display: 'flex', gap: SPACE[2] }}>
          <Button onClick={onClose}>Cancel</Button>
          {provider === 'UPSTOX' ? (
            <Button primary onClick={onLogin} disabled={isSaving || !upstoxKey || !upstoxSecret}>
              <LogIn size={14} style={{ marginRight: '6px' }} />
              {isSaving ? 'Logging in...' : 'Login'}
            </Button>
          ) : (
            <Button primary onClick={onSave} disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save configuration'}
            </Button>
          )}
        </div>
      </Frame>
    </Window>
  );
};
