import {
  ExtensionTwoTone,
  GroupsTwoTone,
  Analytics,
  Settings,
  Dns
} from '@mui/icons-material';

import { ROUTES } from '@/constants/routes';

import type { ReactNode } from 'react';

export enum ItemTags {
  HideItem,
  Internal
}

export interface MenuItem {
  tag?: string | number[] | number;
  link?: string;
  icon?: ReactNode;
  badge?: string;
  badgeTooltip?: string;
  disabled?: boolean;
  /** default open state */
  open?: true;

  items?: MenuItem[];
  name: string;
  displayLabel?: ReactNode;
}

export interface MenuItems {
  items: MenuItem[];
  heading: string;
  id?: string | number[] | number;
}

export enum SideBarItems {
  DORA_METRICS = 'DORAメトリクス',
  MANAGE_TEAMS = 'チーム管理',
  MANAGE_INTEGRATIONS = '連携管理',
  SERVER_ADMIN = 'サーバー管理'
}

const menuItems = (): MenuItems[] => [
  {
    heading: '',
    items: [
      {
        name: 'DORAメトリクス',
        icon: Analytics,
        link: ROUTES.DORA_METRICS.PATH
      },
      {
        name: 'チーム管理',
        icon: GroupsTwoTone,
        link: ROUTES.TEAMS.ROUTE.PATH
      },
      {
        name: '連携管理',
        icon: ExtensionTwoTone,
        link: ROUTES.INTEGRATIONS.PATH
      },
      {
        name: '設定',
        icon: Settings,
        link: ROUTES.SETTINGS.PATH
      },
      {
        name: 'システムログ',
        icon: Dns,
        link: ROUTES.SYSTEM_LOGS.PATH
      }
    ]
  }
];

export default menuItems;
