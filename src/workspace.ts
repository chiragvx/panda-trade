import { Actions, DockLocation, Model, TabNode, TabSetNode } from 'flexlayout-react';
import { WIDGET_REGISTRY } from './widgets/registry';
import { CASUAL_LAYOUT, PHONE_LAYOUT } from './constants/layouts';

// A phone gets one panel of tabs, remembered separately from the desktop arrangement.
const PHONE = window.innerWidth < 768;
export const LAYOUT_KEY = PHONE ? 'opentrader_layout_phone' : 'opentrader_layout';
const DEFAULT_LAYOUT = PHONE ? PHONE_LAYOUT : CASUAL_LAYOUT;

/** The saved layout, or the default one when there's none or it can't be read. */
export const loadSavedModel = (): Model => {
  try {
    const saved = localStorage.getItem(LAYOUT_KEY);
    if (saved) return Model.fromJson(JSON.parse(saved));
  } catch (err) {
    console.warn('Saved layout could not be read, using the default one:', err);
    localStorage.removeItem(LAYOUT_KEY);
  }
  return Model.fromJson(DEFAULT_LAYOUT);
};

const tabsets = (model: Model): TabSetNode[] => {
  const out: TabSetNode[] = [];
  model.visitNodes((n) => { if (n.getType() === 'tabset') out.push(n as TabSetNode); });
  return out;
};
const area = (t: TabSetNode) => { const r = t.getRect(); return r.width * r.height; };
/** The roomiest panel: the chart area, unless someone has rearranged things. */
const mainTabset = (model: Model) =>
  tabsets(model).sort((a, b) => area(b) - area(a) || b.getWeight() - a.getWeight())[0];

const SIDE_PANELS = new Set(['orderEntry', 'details']);

/** Opens a widget. `tabsetId` is the panel whose + was clicked. */
export const openWidget = (model: Model, id: string, tabsetId?: string) => {
  const config = WIDGET_REGISTRY[id];
  const name = config?.displayName || id;

  let existing: string | null = null;
  model.visitNodes((n) => {
    if (n.getType() === 'tab' && (n as TabNode).getComponent() === id) existing = n.getId();
  });
  if (existing && (!tabsetId || config?.singleton)) {
    model.doAction(Actions.selectTab(existing));
    return;
  }

  const json = { type: 'tab', name, component: id };
  const asked = tabsetId ? model.getNodeById(tabsetId) : undefined;
  if (asked) {
    model.doAction(Actions.addNode(json, asked.getId(), DockLocation.CENTER, -1, true));
    return;
  }

  // On a phone everything shares one panel; on a wide screen the order ticket and
  // details sit beside the chart instead of covering it.
  const side = SIDE_PANELS.has(id) && window.innerWidth >= 900;
  if (side) {
    const partner = tabsets(model).find((t) =>
      t.getChildren().some((c) => SIDE_PANELS.has((c as TabNode).getComponent() || '')));
    if (partner) {
      model.doAction(Actions.addNode(json, partner.getId(), DockLocation.CENTER, -1, true));
      return;
    }
  }
  const main = mainTabset(model);
  if (!main) {
    model.doAction(Actions.addNode(json, model.getRoot().getId(), DockLocation.CENTER, -1, true));
    return;
  }
  const added = model.doAction(
    Actions.addNode(json, main.getId(), side ? DockLocation.RIGHT : DockLocation.CENTER, -1, true)
  ) as TabNode | undefined;
  if (side && added) {
    const total = main.getWeight() + ((added.getParent() as TabSetNode | undefined)?.getWeight() ?? 0);
    const panel = added.getParent() as TabSetNode | undefined;
    if (panel && panel !== main) {
      model.doAction(Actions.updateNodeAttributes(panel.getId(), { weight: total * 0.32 }));
      model.doAction(Actions.updateNodeAttributes(main.getId(), { weight: total * 0.68 }));
    }
  }
};
