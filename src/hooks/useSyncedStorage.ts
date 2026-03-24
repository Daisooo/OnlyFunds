'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export function useSyncedStorage<T>(key: string, initialValue: T): [T, (value: T | ((val: T) => T)) => void, boolean] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === 'undefined') {
      return initialValue;
    }
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.warn(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  const [isSynced, setIsSynced] = useState(false);
  const isRemoteUpdate = useRef(false);

  // Collect all local data
  const collectAllLocalData = useCallback(() => {
    const keys = [
      'ipon-customers',
      'ipon-loans', 
      'ipon-payments',
      'ipon-savings',
      'ipon-goals',
      'ipon-pin-enabled',
      'ipon-pin',
    ];

    const data: any = {};
    keys.forEach(k => {
      const item = localStorage.getItem(k);
      if (item) {
        data[k.replace('ipon-', '')] = JSON.parse(item);
      }
    });

    return {
      customers: data.customers || [],
      loans: data.loans || [],
      payments: data.payments || [],
      savingsEntries: data.savings || [],
      savingsGoals: data.goals || [],
      settings: {
        pinEnabled: data['pin-enabled'] ?? true,
        pin: data.pin || '000000',
      },
    };
  }, []);

  // Broadcast changes to server
  const broadcastToServer = useCallback(async () => {
    try {
      const allData = collectAllLocalData();
      if ((window as any).__uploadToServer) {
        await (window as any).__uploadToServer(allData);
      }
    } catch (error) {
      console.warn('Failed to sync with server:', error);
    }
  }, [collectAllLocalData]);

  // Save to localStorage
  const setValue = useCallback((value: T | ((val: T) => T)) => {
    try {
      setStoredValue(prevValue => {
        const valueToStore = value instanceof Function ? value(prevValue) : value;
        
        // Save to local storage
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(key, JSON.stringify(valueToStore));
          
          // Dispatch event for other components/tabs
          if (!isRemoteUpdate.current) {
            window.dispatchEvent(new StorageEvent('storage', {
              key,
              newValue: JSON.stringify(valueToStore),
            }));
            
            // Broadcast to other devices via server
            broadcastToServer();
          }
        }
        
        return valueToStore;
      });
    } catch (error) {
      console.warn(`Error setting localStorage key "${key}":`, error);
    }
  }, [key, broadcastToServer]);

  // Listen for server data updates
  useEffect(() => {
    const handleServerData = (e: CustomEvent) => {
      const serverData = e.detail;
      
      // Map server data keys to local storage keys
      const keyMapping: Record<string, string> = {
        customers: 'ipon-customers',
        loans: 'ipon-loans',
        payments: 'ipon-payments',
        savingsEntries: 'ipon-savings',
        savingsGoals: 'ipon-goals',
      };

      const dataKey = keyMapping[key];
      if (dataKey && serverData[key]) {
        isRemoteUpdate.current = true;
        setStoredValue(serverData[key]);
        localStorage.setItem(dataKey, JSON.stringify(serverData[key]));
        setTimeout(() => {
          isRemoteUpdate.current = false;
        }, 100);
      }

      // Handle settings separately
      if (serverData.settings) {
        localStorage.setItem('ipon-pin-enabled', JSON.stringify(serverData.settings.pinEnabled));
        localStorage.setItem('ipon-pin', JSON.stringify(serverData.settings.pin));
      }

      setIsSynced(true);
    };

    window.addEventListener('server:data', handleServerData as EventListener);
    return () => window.removeEventListener('server:data', handleServerData as EventListener);
  }, [key]);

  // Listen for storage events from other tabs
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === `ipon-${key}` && e.newValue) {
        try {
          isRemoteUpdate.current = true;
          setStoredValue(JSON.parse(e.newValue));
          setTimeout(() => {
            isRemoteUpdate.current = false;
          }, 100);
        } catch (error) {
          console.warn('Failed to parse storage event:', error);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [key]);

  // Sync with server on mount
  useEffect(() => {
    const syncOnMount = async () => {
      try {
        const response = await fetch('/api/sync');
        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data) {
            window.dispatchEvent(new CustomEvent('server:data', { 
              detail: result.data 
            }));
          }
        }
      } catch (error) {
        console.warn('Initial sync failed:', error);
      }
    };

    // Small delay to let the app mount first
    const timer = setTimeout(syncOnMount, 500);
    return () => clearTimeout(timer);
  }, []);

  return [storedValue, setValue, isSynced];
}
