import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { workspaceApi } from "../api/workspaceApi";

const WorkspaceContext = createContext(null);
const STORAGE_KEY = 'active_workspace_id';

export function WorkspaceProvider({ children }) {
    const [workspaces, setWorkspaces] = useState([]);
    const [activeWorkspaceId, setActiveWorkspaceId] = useState(() => {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? Number(saved) : null;
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const loadWorkspaces = useCallback(async (userId = 1) => {
        setLoading(true);
        setError(null);
        try {
            const data = await workspaceApi.getAll(userId);
            const list = Array.isArray(data) ? data : data.workspaces || data.data || [];
            setWorkspaces(list);

            if (list.length > 0) {
                const exists = list.some((w) => w.id === activeWorkspaceId);
                const nextId = exists ? activeWorkspaceId : list[0].id;
                setActiveWorkspaceId(nextId);
                localStorage.setItem(STORAGE_KEY, String(nextId));
            } else {
                setActiveWorkspaceId(null);
                localStorage.removeItem(STORAGE_KEY);
            }
        } catch (error) {
            setError(error.message || "Không thể tải workspace");
        } finally {
            setLoading(false);
        }
    }, [activeWorkspaceId]);

    useEffect(() => {
        loadWorkspaces();
    }, [loadWorkspaces]);

    const selectWorkspace = (id) => {
        const numericId = Number(id);
        setActiveWorkspaceId(numericId);
        localStorage.setItem(STORAGE_KEY, String(numericId));
    };

    return (
        <WorkspaceContext.Provider
            value={{
                workspaces,
                activeWorkspaceId,
                selectWorkspace,
                loadWorkspaces,
                loading,
                error,
                setError,
            }}
        >
            {children}
        </WorkspaceContext.Provider>
    );
}
export function useWorkspace() {
    const context = useContext(WorkspaceContext);

    if (!context) {
        throw new Error(
            "useWorkspace phải được dùng bên trong WorkspaceProvider"
        );
    }

    return context;
}