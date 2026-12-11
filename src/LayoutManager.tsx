import React, { useRef, useEffect, useState } from 'react';
import { WidgetDropdown } from './components/WidgetDropdown/WidgetDropdown';
import { Layout, Model, TabNode, TabSetNode, Action, Actions, BorderNode, ITabSetRenderValues, DockLocation } from 'flexlayout-react';
import { AnimatePresence, motion } from 'framer-motion';
import autoAnimate from '@formkit/auto-animate';
import { VARIANTS } from './animations/config';
import { useMotionVariants } from './animations/useMotion';
import { COLOR, TYPE } from './ds/tokens';
import { Frame } from 'react95';
import 'flexlayout-react/style/light.css';
import * as Icons from 'lucide-react';

import { WatchlistWidget } from './widgets/Watchlist/WatchlistWidget';
import { ChartWidget } from './widgets/Chart/ChartWidget';
import { NewsWidget } from './widgets/News/NewsWidget';
import { OrderEntryWidget } from './widgets/OrderEntry/OrderEntryWidget';
import { 
  TrendingWidget, 
  PositionsWidget, 
  OrdersWidget, 
  PortfolioWidget 
} from './widgets/Other/Widgets';
import UpstoxHoldings from './widgets/upstox/UpstoxHoldings';
import { GTTOrdersWidget } from './widgets/upstox/GTTOrdersWidget';
import ActivityWidget from './widgets/upstox/ActivityWidget';
import DetailsWidget from './widgets/upstox/DetailsWidget';
import { IndicesWidget } from './widgets/Other/IndicesWidget';
import { OIGraphWidget } from './widgets/Other/OIGraphWidget';
import { MarketBreadthWidget } from './widgets/Other/MarketBreadthWidget';
import { TechnicalsWidget } from './widgets/Other/TechnicalsWidget';
import { ETFScanner } from './widgets/Other/ETFScanner';
import { HeatmapStub } from './widgets/Other/Stubs';
import { EconomicCalendar } from './widgets/News/MacroNews';
import { MacroNews } from './widgets/News/MacroNews';
import { Plus, Lock, Unlock, Settings2, RotateCcw, ChevronDown, Maximize2, Minimize2, MoreVertical, X } from 'lucide-react';
import { OptionChainWidget } from './widgets/OptionChain/OptionChainWidget';

import ShippingTraffic from './widgets/shipping-traffic/ShippingTraffic';
import AirTraffic from './widgets/air-traffic/AirTraffic';
import FireMap from './widgets/fire-map/FireMap';
// Intelligence Widgets Removed Scrapers

import { SnakeGame } from './widgets/Games/Snake';
import { Minesweeper } from './widgets/Games/Minesweeper';
import { WordleGame } from './widgets/Games/Wordle';
import { HeatmapWidget } from './widgets/Heatmap/HeatmapWidget';
import { FundamentalsWidget } from './widgets/Other/FundamentalsWidget';
import WorldBankExplorer from './widgets/worldbank/WorldBankExplorer';

import { useLayoutStore } from './store/useStore';
import { WidgetStateWrapper } from './components/WidgetStateWrapper';
import { WIDGET_REGISTRY } from './widgets/registry';
import { resolveWidgetPresentation } from './widgets/presentation';
import { KeyBadge, PanelShell, WidgetPresentationProvider } from './ds';

const VolSurface3DWidget = React.lazy(() => import('./widgets/vol-surface/VolSurface3DWidget').then(m => ({ default: m.VolSurface3DWidget })));
const AtlasWidget = React.lazy(() => import('./widgets/atlas/AtlasWidget'));

interface LayoutManagerProps {
  model: Model;
}

const renderWidget = (id: string, node: TabNode) => {
    switch (id) {
        case 'watchlist': return <WatchlistWidget />;
        case 'chart': return <ChartWidget />;
        case 'holdings': return <UpstoxHoldings />;
        case 'activity': return <ActivityWidget />;
        case 'details': return <DetailsWidget />;
        case 'orderEntry': return <OrderEntryWidget node={node} />;
        case 'trending': return <TrendingWidget />;
        case 'positions': return <PositionsWidget />;
        case 'orders': return <OrdersWidget />;
        case 'gttOrders': return <GTTOrdersWidget />;
        case 'portfolio': return <PortfolioWidget />;
        case 'indices': return <IndicesWidget />;
        case 'etf-scanner': return <ETFScanner />;
        case 'holdings-heatmap': return <HeatmapWidget />;
        case 'oi-graph': return <OIGraphWidget />;
        case 'marketBreadth': return <MarketBreadthWidget />;
        case 'technicals': return <TechnicalsWidget />;
        case 'options-chain': return <OptionChainWidget />;
        case 'fundamentals': return <FundamentalsWidget />;
        case 'economic-calendar': return <EconomicCalendar />;
        case 'world-bank-explorer': return <WorldBankExplorer />;
        case 'nifty-atlas': return (
            <React.Suspense fallback={null}>
                <AtlasWidget />
            </React.Suspense>
        );
        case 'vol-surface-3d': return (
            <React.Suspense fallback={<div className="h-full w-full bg-black flex items-center justify-center text-[10px] text-muted-foreground">LOADING 3D ENGINE...</div>}>
                <VolSurface3DWidget />
            </React.Suspense>
        );
        
        // Intelligence Widgets
        case 'shipping-traffic':
        case 'marine-map': return null;
        case 'air-traffic': 
        case 'flight-map': return <AirTraffic />;
        case 'fire-map': return <FireMap />;

        case 'snake': return <SnakeGame />;
        case 'minesweeper': return <Minesweeper />;
        case 'wordle': return <WordleGame />;
        default: return (
            <div className="h-full w-full flex items-center justify-center p-8">
                <Frame variant="field" style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '16px 24px' }}>
                    <Icons.ShieldAlert size={16} color={COLOR.semantic.down} />
                    <span style={{ color: COLOR.semantic.down, fontWeight: TYPE.weight.bold, fontSize: TYPE.size.sm }}>
                        Widget not found: {id}
                    </span>
                </Frame>
            </div>
        );
    }
};

export const LayoutManager: React.FC<LayoutManagerProps> = ({ model }) => {
  const { pinnedTabsets, togglePin } = useLayoutStore();
  const [dropdownAnchor, setDropdownAnchor] = useState<HTMLElement | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const variants = useMotionVariants(VARIANTS);
  const layoutContainerRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (layoutContainerRef.current) {
        autoAnimate(layoutContainerRef.current, {
            duration: 220,
            easing: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
        });
    }
  }, []);


  useEffect(() => {
    const toDisplayName = (id: string) => {
      if (!id) return '';
      // Step 1: Handle camelCase by inserting a space before capitals
      let formatted = id.replace(/([A-Z])/g, ' $1');
      // Step 2: Replace separators and capitalize
      return formatted.replace(/[_-]/g, ' ')
        .trim()
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
    };

    // Exposed so code outside the FlexLayout tree (e.g. the Command Palette's "Save Layout"
    // command) can serialize the current layout without needing the model threaded through props.
    (window as any).flexLayoutModel = model;

    (window as any).addNodeToLayout = (componentId: string, nodeName?: string) => {
      let targetId = (window as any).activeTabsetId || undefined;
      model.doAction(Actions.addNode(
        { 
          type: "tab", 
          name: nodeName || toDisplayName(componentId), 
          component: componentId 
        },
        targetId,
        DockLocation.CENTER,
        -1,
        true // Select
      ));
    };

    (window as any).replaceTab = (componentId: string, nodeName?: string) => {
      const activeId = (window as any).activeTabId;
      if (activeId) {
        model.doAction(Actions.updateNodeAttributes(activeId, { 
          component: componentId, 
          name: nodeName || toDisplayName(componentId)
        }));
      } else {
        (window as any).addNodeToLayout(componentId, nodeName);
      }
    };

    // Smart Targeting: Find existing widget or add new
    (window as any).targetWidget = (componentId: string, nodeName?: string) => {
        let foundNodeId: string | null = null;
        
        // Search through the model for the first occurrence of this component
        model.visitNodes((node) => {
            if (node.getType() === 'tab' && (node as TabNode).getComponent() === componentId) {
                foundNodeId = node.getId();
            }
        });

        if (foundNodeId) {
            // Focus existing
            model.doAction(Actions.selectTab(foundNodeId));
        } else {
            // Add new
            (window as any).addNodeToLayout(componentId, nodeName);
        }
    };
  }, [model]);


  const factory = (node: TabNode) => {
    const widgetId = node.getComponent()!;
    const instanceKey = node.getId();
    const widgetConfig = WIDGET_REGISTRY[widgetId] ?? {
      id: widgetId,
      displayName: node.getName() || widgetId,
      icon: 'Box',
      shortcut: '',
      singleton: false,
      category: 'Tools' as const,
      presentation: {
        archetype: 'table',
        density: 'default',
        header: { mode: 'stacked', icon: 'show', logo: 'hide', subtitle: 'auto', actions: 'standard' },
        branding: { tone: 'neutral' as const },
        emptyState: 'standard' as const,
      },
    };
    const rawConfig = ((node as any).getConfig?.() ?? {}) as any;
    const instanceOverride = (rawConfig.presentation ?? rawConfig) || undefined;
    const resolvedPresentation = resolveWidgetPresentation(widgetConfig.presentation, instanceOverride);
    const Icon = (Icons as any)[widgetConfig.icon] || Icons.Box;
    const showIcon = resolvedPresentation.header.icon !== 'hide';
    const subtitle =
      resolvedPresentation.header.subtitle === 'hide'
        ? undefined
        : widgetConfig.category;
    const meta = null;

    return (
      <WidgetPresentationProvider
        value={{
          widgetId,
          config: widgetConfig,
          instanceOverride,
          resolved: resolvedPresentation,
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={instanceKey}
            {...variants.tabContent}
            style={{
              width: '100%',
              height: '100%',
              willChange: 'transform, opacity, filter',
            }}
          >
            <PanelShell
              title={widgetConfig.displayName}
              subtitle={subtitle}
              icon={showIcon ? <Icon size={12} /> : undefined}
              tone={resolvedPresentation.branding.tone || 'neutral'}
              headerMode="hidden"
              meta={meta}
            >
              <WidgetStateWrapper id={widgetId}>
                {renderWidget(widgetId, node)}
              </WidgetStateWrapper>
            </PanelShell>
          </motion.div>
        </AnimatePresence>
      </WidgetPresentationProvider>
    );
  };

  const onAction = (action: any) => {
    if (action.type === Actions.SELECT_TAB) {
      (window as any).activeTabId = action.data.tabNode;
    }
    if (action.type === Actions.MOVE_NODE) {
      const fromNodeId = action.data.fromNode;
      const toNodeId = action.data.toNode;
      const fromNode = model.getNodeById(fromNodeId);
      const toNode = model.getNodeById(toNodeId);
      const fromTabset = fromNode?.getParent();
      const toTabset = toNode?.getType() === 'tabset' ? toNode : toNode?.getParent();

      if (fromTabset && pinnedTabsets[fromTabset.getId()]) return undefined;
      if (toTabset && pinnedTabsets[toTabset.getId()]) return undefined;
    }
    return action;
  };

  const onRenderTab = (node: TabNode, renderValues: any) => {
     const rawName = node.getName();
     // Force clean title case even if model is messy (all caps, hyphens, or underscores)
     // Step 1: Detect camelCase transitions (lower to upper) and insert spaces
     let cleanName = rawName.replace(/([a-z])([A-Z])/g, '$1 $2');
     
     // Step 2: Clean separators and capitalize
     cleanName = cleanName.replace(/[_-]/g, ' ')
        .trim()
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
     
     if (cleanName !== rawName) {
         renderValues.content = cleanName;
     }

     // SPECIFIC OVERRIDES
     const componentId = node.getComponent();
     if (componentId === 'air-traffic' || componentId === 'flight-map') {
         renderValues.content = 'Air Traffic';
     }
     if (componentId === 'shipping-traffic' || componentId === 'marine-map') {
         renderValues.content = 'Shipping Traffic';
     }
  };

  const onRenderTabSet = (node: TabSetNode | BorderNode, renderValues: ITabSetRenderValues) => {
    if (node instanceof TabSetNode) {
        const id = node.getId();
        const isPinned = pinnedTabsets[id];
        
        renderValues.buttons.push(
            <div 
                key="add-widget-btn"
                className="flexlayout__tabset_header_button"
                onClick={(e) => {
                    e.stopPropagation();
                    (window as any).activeTabsetId = id;
                    setDropdownAnchor(e.currentTarget as HTMLElement);
                    setDropdownOpen(true);
                }}
                title="Add Module"
            >
                <Plus size={16} strokeWidth={3} />
            </div>
        );

        renderValues.buttons.push(
            <div 
                key="pin-button"
                className="flexlayout__tabset_header_button"
                style={{
                  // Sits on the tabset header (--bg-tabbar, i.e. theme.material) — not guaranteed
                  // dark, so text.inverse (white) isn't safe here; text.primary always contrasts
                  // against material since it's react95's own canvasText.
                  color: isPinned ? COLOR.semantic.warning : COLOR.text.primary,
                }}
                onClick={(e) => {
                    e.stopPropagation();
                    togglePin(id);
                }}
                title={isPinned ? 'Unlock Tabset' : 'Lock Tabset'}
            >
                {isPinned ? <Lock size={14} /> : <Unlock size={14} />}
            </div>
        );
    }
  };

  return (
    <div 
        ref={layoutContainerRef}
        className="w-full h-full relative bg-bg-border overflow-hidden"
    >
      <Layout 
        model={model} 
        factory={factory}
        onAction={onAction}
        onRenderTab={onRenderTab}
        onRenderTabSet={onRenderTabSet}
        icons={{
          maximize: <Maximize2 size={14} />,
          restore: <Minimize2 size={14} />,
          more: <MoreVertical size={14} />,
          close: <X size={14} />
        }}
        onModelChange={() => {
            const activeId = model.getActiveTabset()?.getId();
            if (activeId) (window as any).activeTabsetId = activeId;
            localStorage.setItem('opentrader_layout', JSON.stringify(model.toJson()));
        }}
      />
      <WidgetDropdown 
        isOpen={dropdownOpen}
        onOpenChange={setDropdownOpen}
        anchorEl={dropdownAnchor}
      />
    </div>
  );
};
