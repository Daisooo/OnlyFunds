'use client';

import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

interface SyncContextType {
  isConnected: boolean;
  lastSync: Date | null;
  syncWithServer: () => Promise<void>;
  broadcastChange: (type: string, data: any) => void;
  pendingSync: boolean;
}

const SyncContext = createContext<SyncContextType>({
  isConnected: false,
  lastSync: null,
  syncWithServer: async () => {},
  broadcastChange: () => {},
  pendingSync: false,
});

export function useSync() {
  return useContext(SyncContext);
}

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const [isConnected, setIsConnected] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [pendingSync, setPendingSync] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  // Initialize WebSocket connection
  useEffect(() => {
    const initSocket = async () => {
      try {
        // Connect to WebSocket server through gateway
        const socket = io('/?XTransformPort=3003', {
          transports: ['websocket', 'polling'],
          reconnection: true,
          reconnectionAttempts: 10,
          reconnectionDelay: 1000,
        });

        socketRef.current = socket;

        socket.on('connect', () => {
          console.log('WebSocket connected');
          setIsConnected(true);
        });

        socket.on('disconnect', () => {
          console.log('WebSocket disconnected');
          setIsConnected(false);
        });

        socket.on('connected', (data) => {
          console.log('Socket ID:', data.id);
        });

        socket.on('data:update', (data) => {
          console.log('Received data update:', data.type);
          // Trigger a sync when another device made changes
          handleIncomingSync();
        });

        socket.on('sync:needed', () => {
          console.log('Sync needed from another device');
          handleIncomingSync();
        });

        socket.on('full:sync:needed', () => {
          console.log('Full sync requested');
          syncWithServer();
        });

        socket.on('connect_error', (error) => {
          console.log('WebSocket connection error:', error.message);
        });

      } catch (error) {
        console.error('Failed to initialize WebSocket:', error);
      }
    };

    initSocket();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  // Handle incoming sync requests
  const handleIncomingSync = useCallback(async () => {
    // Dispatch custom event for the app to handle
    window.dispatchEvent(new CustomEvent('server:sync:needed'));
  }, []);

  // Sync local data with server
  const syncWithServer = useCallback(async () => {
    if (pendingSync) return;
    
    setPendingSync(true);
    try {
      // First, try to get server data
      const response = await fetch('/api/sync');
      if (response.ok) {
        const result = await response.json();
        if (result.success && result.data) {
          // Dispatch event with server data
          window.dispatchEvent(new CustomEvent('server:data', { 
            detail: result.data 
          }));
          setLastSync(new Date());
        }
      }
    } catch (error) {
      console.error('Sync failed:', error);
    } finally {
      setPendingSync(false);
    }
  }, [pendingSync]);

  // Upload local data to server
  const uploadToServer = useCallback(async (data: any) => {
    try {
      const response = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return response.ok;
    } catch (error) {
      console.error('Upload failed:', error);
      return false;
    }
  }, []);

  // Broadcast changes to other devices
  const broadcastChange = useCallback((type: string, data: any) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('data:changed', { type, data, timestamp: Date.now() });
    }
  }, [isConnected]);

  // Initial sync on mount
  useEffect(() => {
    if (isConnected) {
      syncWithServer();
    }
  }, [isConnected, syncWithServer]);

  // Listen for storage events (other tabs)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key?.startsWith('ipon-')) {
        broadcastChange('storage', { key: e.key });
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [broadcastChange]);

  // Expose upload function globally
  useEffect(() => {
    (window as any).__uploadToServer = uploadToServer;
    return () => {
      delete (window as any).__uploadToServer;
    };
  }, [uploadToServer]);

  return (
    <SyncContext.Provider value={{
      isConnected,
      lastSync,
      syncWithServer,
      broadcastChange,
      pendingSync,
    }}>
      {children}
    </SyncContext.Provider>
  );
}
