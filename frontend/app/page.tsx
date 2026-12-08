"use client";

import { useCallback, useEffect, useState } from "react";
import DashboardContent from "@/components/dashboard/DashboardContents";
import { useAppShell } from "@/components/layouts/AppShellContent";
import { useAuth } from "./lib/authContext";
import { DashboardResponse } from "./lib/types";
import { getDashboard } from "./lib/doc";
import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import { getErrorMessage } from "./lib/error";

export default function Home() {
    const {searchQuery} = useAppShell();
    const { token } = useAuth();

    const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const refreshDashboard = useCallback(async (): Promise<boolean> => {
        if (!token) return false;

        try {
            const result = await getDashboard(token);
            setDashboard(result);
            setError(null);
            return true;
        } catch (err) {
            setError(getErrorMessage(err, "Failed to refresh dashboard."));
            return false;
        }
    }, [token]);

    useEffect(() => {
        if (!token) return;

        let cancelled = false;

        async function fetchDashboard() {
            setIsLoading(true);
            setError(null);

            try {
                const result = await getDashboard(token!);

                if (!cancelled) {
                    setDashboard(result);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(getErrorMessage(err, "Failed to load dashboard."));
                }
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        }

        fetchDashboard();

        return () => {
            cancelled = true;
        };
    }, [token]);

    if (!token) return null;

    if (isLoading) {
        return <LoadingState message="Loading dashboard..." />;
    }

    if (error && !dashboard) {
        return (
            <ErrorState
                message={error}
                onRetry={async () => {
                    setIsLoading(true);
                    await refreshDashboard();
                    setIsLoading(false);
                }}
            />
        );
    }

    if (!dashboard) return null;
  
    return (
        <DashboardContent
            documents={dashboard.myDocuments}
            searchQuery={searchQuery}
            recentDocuments={dashboard.recentDocuments}
            sharedDocuments={dashboard.sharedDocuments}
            pendingInvites={dashboard.pendingInvites}
            refreshDashboard={refreshDashboard}
        />
  );
}
