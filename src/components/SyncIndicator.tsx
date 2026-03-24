'use client';

import { useSync } from '@/contexts/SyncContext';
import { Cloud, CloudOff, RefreshCw } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export function SyncIndicator() {
  const { isConnected, lastSync, pendingSync, syncWithServer } = useSync();

  const formatLastSync = () => {
    if (!lastSync) return 'Never';
    const now = new Date();
    const diff = now.getTime() - lastSync.getTime();
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return lastSync.toLocaleDateString();
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => !pendingSync && syncWithServer()}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium transition-all ${
              isConnected 
                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
                : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
            } ${pendingSync ? 'opacity-60' : 'hover:opacity-80 cursor-pointer'}`}
          >
            {pendingSync ? (
              <RefreshCw className="h-3 w-3 animate-spin" />
            ) : isConnected ? (
              <Cloud className="h-3 w-3" />
            ) : (
              <CloudOff className="h-3 w-3" />
            )}
            <span className="hidden sm:inline">
              {pendingSync ? 'Syncing...' : isConnected ? 'Synced' : 'Offline'}
            </span>
          </button>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-sm">
            {isConnected 
              ? `Connected • Last sync: ${formatLastSync()}` 
              : 'Not connected to sync server'}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Click to force sync
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
