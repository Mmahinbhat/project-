import { useMemo } from 'react';
import { useData } from './useData';
import { 
  Shield, Users, Settings, ShoppingCart, Package, Truck, FileText, 
  UserCircle, Wallet, BarChart3, Tag, Store, Clock, Star, Receipt, 
  CreditCard, Building2, Video, Brain, Sparkles
} from 'lucide-react';

// Icon mapping for categories
const CATEGORY_ICONS = {
  'Super Admin Dashboard': Shield,
  'Dashboard': BarChart3,
  'Inventory': Package,
  'Sales': ShoppingCart,
  'Purchase': Truck,
  'Parties & Ledger': Users,
  'Finance & Accounting': Wallet,
  'Discounts & Offers': Tag,
  'Stores': Store,
  'HR Management': UserCircle,
  'Connect & Training': Video,
  'Marketing & AI': Brain,
  'AI Agents': Brain,
  'Settings': Settings,
  'Extra Features': Sparkles
};

// Color mapping for categories
const CATEGORY_COLORS = {
  'Super Admin Dashboard': 'bg-red-600',
  'Dashboard': 'bg-blue-500',
  'Inventory': 'bg-emerald-500',
  'Sales': 'bg-amber-500',
  'Purchase': 'bg-purple-500',
  'Parties & Ledger': 'bg-cyan-500',
  'Finance & Accounting': 'bg-green-600',
  'Discounts & Offers': 'bg-pink-500',
  'Stores': 'bg-sky-500',
  'HR Management': 'bg-indigo-500',
  'Connect & Training': 'bg-teal-500',
  'Marketing & AI': 'bg-violet-500',
  'AI Agents': 'bg-orange-500',
  'Settings': 'bg-gray-500',
  'Extra Features': 'bg-rose-500'
};

// Hook to fetch and transform permission modules from API
export function usePermissionModules(token) {
  const { data, error, isLoading, mutate } = useData('/api/permission-modules', token, {
    revalidateOnFocus: false,
    dedupingInterval: 60000, // Cache for 1 minute
  });

  // Transform API response into the format used by RBAC components
  const modules = useMemo(() => {
    if (!data?.modules) return null;
    
    // Group modules by category
    const grouped = {};
    
    data.modules.forEach(module => {
      const category = module.category;
      if (!grouped[category]) {
        grouped[category] = {
          label: category,
          icon: CATEGORY_ICONS[category] || Settings,
          color: CATEGORY_COLORS[category] || 'bg-gray-500',
          permissions: []
        };
      }
      grouped[category].permissions.push({
        key: module.key,
        label: module.label,
        description: `Access ${module.label}`
      });
    });
    
    // Convert to format with category keys
    const categoryKeyMap = {
      'Super Admin Dashboard': 'superadmin',
      'Dashboard': 'core',
      'Inventory': 'inventory',
      'Sales': 'sales',
      'Purchase': 'purchase',
      'Parties & Ledger': 'parties',
      'Finance & Accounting': 'finance',
      'Discounts & Offers': 'discounts',
      'Stores': 'stores',
      'HR Management': 'hr',
      'Connect & Training': 'connect_training',
      'Marketing & AI': 'marketing_ai',
      'AI Agents': 'ai_agents',
      'Settings': 'settings',
      'Extra Features': 'extra_features'
    };
    
    const result = {};
    Object.entries(grouped).forEach(([category, data]) => {
      const key = categoryKeyMap[category] || category.toLowerCase().replace(/[^a-z0-9]/g, '_');
      result[key] = data;
    });
    
    return result;
  }, [data]);

  // Get all permission keys as a flat array
  const allPermissionKeys = useMemo(() => {
    if (!modules) return [];
    const keys = [];
    Object.values(modules).forEach(category => {
      category.permissions.forEach(perm => {
        keys.push(perm.key);
      });
    });
    return keys;
  }, [modules]);

  // Get available roles
  const roles = useMemo(() => {
    return data?.roles || ['admin', 'manager', 'store_manager', 'staff', 'cashier', 'viewer'];
  }, [data]);

  // Get default permissions for roles
  const defaultPermissions = useMemo(() => {
    return data?.default_permissions || {};
  }, [data]);

  return {
    modules,
    allPermissionKeys,
    roles,
    defaultPermissions,
    isLoading,
    error,
    refresh: mutate
  };
}

// Default fallback modules (used while API is loading)
export const FALLBACK_PERMISSION_MODULES = {
  core: {
    label: 'Main Dashboard',
    icon: BarChart3,
    color: 'bg-blue-500',
    permissions: [
      { key: 'dashboard', label: 'Dashboard', description: 'View main dashboard' },
      { key: 'analytics', label: 'Analytics', description: 'View analytics & reports' },
      { key: 'pos', label: 'Point of Sale', description: 'Access POS billing' },
    ]
  },
  inventory: {
    label: 'Inventory',
    icon: Package,
    color: 'bg-emerald-500',
    permissions: [
      { key: 'items', label: 'Items', description: 'Manage products & items' },
      { key: 'inventory', label: 'Inventory', description: 'View & manage stock levels' },
    ]
  },
  sales: {
    label: 'Sales',
    icon: ShoppingCart,
    color: 'bg-amber-500',
    permissions: [
      { key: 'sales_dashboard', label: 'Sales Dashboard', description: 'View sales overview' },
      { key: 'sales_history', label: 'Sales History', description: 'View sales history' },
    ]
  },
  settings: {
    label: 'Settings',
    icon: Settings,
    color: 'bg-gray-500',
    permissions: [
      { key: 'settings', label: 'App Settings', description: 'General app preferences' },
    ]
  }
};

export default usePermissionModules;
