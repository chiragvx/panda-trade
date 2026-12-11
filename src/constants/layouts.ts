import { IJsonModel } from 'flexlayout-react';

const GLOBAL_CONFIG = {
    tabSetEnableTabStrip: true,
    tabSetEnableMaximize: true,
    tabSetEnableClose: false,
    tabEnableClose: true,
    tabEnableRename: false,
};

// Default layout for new users
export const CASUAL_LAYOUT: IJsonModel = {
  global: GLOBAL_CONFIG,
  layout: {
    type: "row",
    children: [
      {
        type: "tabset",
        weight: 22,
        minWidth: 250,
        children: [{ type: "tab", name: "Watchlist", component: "watchlist" }]
      },
      {
        type: "column",
        weight: 78,
        children: [
          {
            type: "tabset",
            weight: 64,
            selected: 0,
            children: [
              { type: "tab", name: "Chart", component: "chart" },
              { type: "tab", name: "Nifty 100 Atlas", component: "nifty-atlas" }
            ]
          },
          {
            type: "tabset",
            weight: 36,
            selected: 0,
            children: [
              { type: "tab", name: "Orders", component: "orders" },
              { type: "tab", name: "Positions", component: "positions" },
              { type: "tab", name: "Holdings", component: "holdings" }
            ]
          }
        ]
      }
    ]
  }
};

// Phones: a single panel, one tab at a time
export const PHONE_LAYOUT: IJsonModel = {
  global: { ...GLOBAL_CONFIG, tabSetEnableMaximize: false },
  layout: {
    type: "row",
    children: [
      {
        type: "tabset",
        weight: 100,
        selected: 0,
        children: [
          { type: "tab", name: "Watchlist", component: "watchlist" },
          { type: "tab", name: "Chart", component: "chart" },
          { type: "tab", name: "Nifty 100 Atlas", component: "nifty-atlas" },
          { type: "tab", name: "Holdings", component: "holdings" },
          { type: "tab", name: "Positions", component: "positions" },
          { type: "tab", name: "Orders", component: "orders" }
        ]
      }
    ]
  }
};

export const EXECUTION_LAYOUT: IJsonModel = CASUAL_LAYOUT;
