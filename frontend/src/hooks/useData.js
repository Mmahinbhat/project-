import useSWR from 'swr';

// Default fetcher for SWR
const fetcher = async (url, token) => {
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  
  if (!response.ok) {
    const error = new Error('An error occurred while fetching the data.');
    error.status = response.status;
    throw error;
  }
  
  return response.json();
};

// Create a fetcher that includes auth token
export const createAuthFetcher = (token) => (url) => fetcher(url, token);

// Hook for fetching data with automatic revalidation
export function useData(endpoint, token, options = {}) {
  const API_URL = process.env.REACT_APP_BACKEND_URL || '';
  const url = endpoint ? `${API_URL}${endpoint}` : null;
  
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    token ? [url, token] : null,
    ([url, token]) => fetcher(url, token),
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 2000, // Dedupe requests within 2 seconds
      ...options
    }
  );

  return {
    data,
    error,
    isLoading,
    isValidating,
    mutate,
    refresh: () => mutate()
  };
}

// Hook for items with automatic refresh
export function useItems(token) {
  return useData('/api/items', token, {
    revalidateOnFocus: true
  });
}

// Hook for variants with automatic refresh
export function useVariants(token) {
  return useData('/api/variants', token, {
    revalidateOnFocus: true
  });
}

// Hook for customers
export function useCustomers(token) {
  return useData('/api/customers', token);
}

// Hook for suppliers
export function useSuppiers(token) {
  return useData('/api/suppliers', token);
}

// Hook for stores
export function useStores(token) {
  return useData('/api/stores', token);
}

// Hook for RBAC permission modules - Single source of truth
export function usePermissionModules(token) {
  return useData('/api/permission-modules', token, {
    revalidateOnFocus: false, // Modules don't change often
    dedupingInterval: 60000, // Cache for 1 minute
  });
}

// Hook for categories
export function useCategories(token) {
  return useData('/api/categories', token);
}

// Hook for employees
export function useEmployees(token, storeId = '') {
  const endpoint = storeId ? `/api/employees?store_id=${storeId}` : '/api/employees';
  return useData(endpoint, token);
}

// Hook for sales
export function useSales(token, options = {}) {
  const params = new URLSearchParams();
  if (options.storeId) params.append('store_id', options.storeId);
  if (options.startDate) params.append('start_date', options.startDate);
  if (options.endDate) params.append('end_date', options.endDate);
  
  const endpoint = `/api/sales${params.toString() ? `?${params}` : ''}`;
  return useData(endpoint, token);
}

// Hook for inventory
export function useInventory(token, options = {}) {
  const params = new URLSearchParams();
  if (options.storeId) params.append('store_id', options.storeId);
  if (options.variantId) params.append('variant_id', options.variantId);
  
  const endpoint = `/api/inventory/central/stock${params.toString() ? `?${params}` : ''}`;
  return useData(endpoint, token);
}

// Utility to mutate multiple related caches
export async function invalidateRelatedCaches(mutate, endpoints) {
  const promises = endpoints.map(endpoint => mutate(
    key => typeof key === 'string' && key.includes(endpoint),
    undefined,
    { revalidate: true }
  ));
  await Promise.all(promises);
}

export default useData;
