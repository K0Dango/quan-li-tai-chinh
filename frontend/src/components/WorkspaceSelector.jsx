import { useState } from "react";
import { useWorkspace } from "../context/WorkspaceContext";
import { workspaceApi } from "../api/workspaceApi";

export default function WorkspaceSelector() {
    const {
        workspaces,
        activeWorkspaceId,
        selectWorkspace,
        loadWorkspaces,
        loading,
        error,
        setError,
    } = useWorkspace();

    const [name, setName] = useState('');
    const [type, setType] = useState('PERSONAL');
    const [creating, setCreating] = useState(false);

    function upFirstChar(str) {
        return str
            .trim()
            .toLowerCase()
            .split(/\s+/) 
            .filter(Boolean)
            .map((word) => word.charAt(0).toLocaleUpperCase() + word.slice(1))
            .join(" ");
    }

    const handleCreate = async (e) => {
        e.preventDefault();
        const clearName = upFirstChar(name);
        setName(clearName);
        if (!name) {
            setError('Vui lòng nhập tên không gian');
            return;
        }

        setCreating(true);
        try {
            const created = await workspaceApi.create({
                name: name,
                type,
                userId: 1,
            });

            setName('');
            await loadWorkspaces(1);

            const newId = created?.id || created?.workspace?.id;
            if(newId) {
                selectWorkspace(newId);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setCreating(false)
        }
    };
    return (
        <div className="p-4 border rounded-lg bg-white space-y-4">
            <div className="flex flex-wrap items-center gap-3">
                <label className="font-medium">Workspace hiện tại:</label>
                <select
                    value={activeWorkspaceId || ''}
                    onChange={(e) => selectWorkspace(e.target.value)}
                    disabled={loading || workspaces.length === 0}
                    className="border rounded px-3 py-1.5"
                >
                    {workspaces.length === 0 && (
                        <option value="">Chưa có workspace</option>
                    )}
                    {workspaces.map((ws) => (
                        <option key={ws.id} value={ws.id}>
                            {ws.name} ({ws.type})
                        </option>
                    ))}
                </select>
            </div>

            <form onSubmit={handleCreate} className="flex flex-wrap items-center gap-2">
                <input
                    type="text"
                    placeholder="Tên workspace mới..."
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="border rounded px-3 py-1.5"
                />

                <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="border rounded px-3 py-1.5"
                >
                    <option value="PERSONAL">Cá nhân (PERSONAL)</option>
                    <option value="BUSINESS">Công việc / Nhóm (BUSINESS)</option>
                </select>

                <button
                    type="submit"
                    disabled={creating}
                    className="px-4 py-1.5 rounded bg-blue-600 text-white disabled:opacity-50"
                >
                    {creating ? 'Đang tạo...' : 'Tạo Workspace'}
                </button>
            </form>

            {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
    );
}
