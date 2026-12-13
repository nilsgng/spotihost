import type { UsePlayerReturn } from "./usePlayerDetails";

interface UseLastActiveReturn {
  value: string;
  title: string;
  loading: boolean;
  error: string | null;
}

const formatAgo = (seconds: number): string => {
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
};

const useLastActive = (
  mostRecentTimestamp: Date | null | undefined,
  playerData: UsePlayerReturn,
): UseLastActiveReturn => {
  if (playerData.isLoading) {
    return { value: "", title: "Last Active", loading: true, error: null };
  }

  if (playerData.isPlaying) {
    return { value: "Active Now", title: "", loading: false, error: null };
  }

  if (!mostRecentTimestamp || isNaN(mostRecentTimestamp.getTime())) {
    return { value: "-", title: "Last active", loading: false, error: null };
  }

  const diffInSeconds = Math.floor(
    (new Date().getTime() - mostRecentTimestamp.getTime()) / 1000,
  );

  if (diffInSeconds < 300) {
    return { value: "Active now", title: "", loading: false, error: null };
  }

  return {
    value: formatAgo(diffInSeconds),
    title: "Last active",
    loading: false,
    error: null,
  };
};

export default useLastActive;
