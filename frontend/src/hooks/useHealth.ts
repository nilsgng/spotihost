import { createContext, useContext, type ReactNode } from "react";
import type { HealthCheck } from "./health";

export interface HealthContextType {
  health: HealthCheck | null;
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  isHealthy: boolean;
  isDatabaseHealthy: boolean;
  isBackendHealthy: boolean;
  isBackendReachable: boolean;
  networkError: Error | null;
  statusComponent: ReactNode | null;
}

export const HealthContext = createContext<HealthContextType | undefined>(
  undefined,
);

export const useHealth = (): HealthContextType => {
  const context = useContext(HealthContext);
  if (context === undefined) {
    throw new Error("useHealth must be used within a HealthProvider");
  }
  return context;
};
