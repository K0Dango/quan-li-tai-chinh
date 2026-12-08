import { useState, useCallback, useEffect } from "react";
import { useWorkspace } from '../context/WorkspaceContext';
import { categoryApi } from "../api/categoryApi";

export default function CategoryManager({ onCategoryChange }) {
    const { activeWorkspaceId } = useWorkspace();

    const [categories, setCategories] = useState([]);
    const [name, setName] = useState('');
    const [type, setType] = useState('EXPENSE');
    const [parentId, setParentId] = useState('');
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const fetchCategories = useCallback(async () => {
        if (!activeWorkspaceId) {
            setCategories([]);
            return;
        }

        setLoading(true);
        setError('');
        try {
            const data = await categoryApi.getCategory(activeWorkspaceId);
            const list = Array.isArray(data) ? data : data.categories || data.data || [];
            setCategories(list)
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false)
        }
    }, [activeWorkspaceId]);

    useEffect(() => {
        fetchCategories();
    }, [fetchCategories]);

    useEffect(() => {
        setParentId('');
    }, [type, activeWorkspaceId]);

    const parentCandidates = categories.filter(
        (cat) => { cat.type === type && !cat.parentId }
    );

    const handleCreate = async (e) => {
        e.preventDefault();
        setError('');

        const trimmedName = name.trim();
        if (!activeWorkspaceId) {
            setError('Vui lòng chọn workspace trước!');
            return;
        }
        if (!trimmedName) {
            setError('Tên danh mục không được để trống!');
            return;
        }

        setSubmitting(true);
        try {
            await categoryApi.create({
                workspaceId: activeWorkspaceId,
                name: trimmedName,
                type,
                parentId: parentId ? Number(parentId) : null,
            });

            setName('');
            setParentId('');
            await fetchCategories();
            if (onCategoryChange) {
                onCategoryChange();
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }
    if (!activeWorkspaceId) {
        return null;
    }

    return (
        <div className="p-4 border rounded-lg bg-white space-y-4">
            <h2 className="text-lg font-semibold">Quản lý danh mục</h2>

            <form
                onSubmit={handleCreate}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
            >
                <div className="sm:col-span-2">
                    <label className="block text-sm font-medium mb-1">
                        Tên danh mục <span className="text-red-600">*</span>
                    </label>
                    <input
                        type="text"
                        placeholder="Ví dụ: Cà phê sáng, Lương tháng..."
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full border rounded px-3 py-1.5"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Loại</label>
                    <select
                        value={type}
                        onChange={(e) => setType(e.target.value)}
                        className="w-full border rounded px-3 py-1.5"
                    >
                        <option value="EXPENSE">Chi tiêu (EXPENSE)</option>
                        <option value="INCOME">Thu nhập (INCOME)</option>
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">
                        Danh mục cha (tùy chọn)
                    </label>
                    <select
                        value={parentId}
                        onChange={(e) => setParentId(e.target.value)}
                        className="w-full border rounded px-3 py-1.5"
                    >
                        <option value="">-- Không có --</option>
                        {parentCandidates.map((parent) => (
                            <option key={parent.id} value={parent.id}>
                                {parent.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="sm:col-span-4">
                    {error && <p className="text-sm text-red-600 mb-2">{error}</p>}
                    <button
                        type="submit"
                        disabled={submitting}
                        className="px-4 py-2 rounded bg-emerald-600 text-white disabled:opacity-50"
                    >
                        {submitting ? 'Đang thêm...' : 'Thêm danh mục'}
                    </button>
                </div>
            </form>

            {loading ? (
                <p className="text-sm text-gray-500">Đang tải danh mục...</p>
            ) : categories.length === 0 ? (
                <p className="text-sm text-gray-500">
                    Chưa có danh mục nào cho workspace này.
                </p>
            ) : (
                <div className="flex flex-wrap gap-2 pt-1">
                    {categories.map((cat) => {
                        const isChild = Boolean(cat.parentId || cat.parent);
                        return (
                            <span
                                key={cat.id}
                                className={`px-3 py-1 rounded-full text-xs font-medium border ${cat.type === 'INCOME'
                                    ? 'bg-green-50 text-green-700 border-green-200'
                                    : 'bg-red-50 text-red-700 border-red-200'
                                    } ${isChild ? 'ring-1 ring-inset ring-black/10' : ''}`}
                            >
                                {isChild ? `↳ ${cat.parent?.name || 'Danh mục cha'} / ${cat.name}` : cat.name}
                            </span>
                        );
                    })}
                </div>
            )}
        </div>
    );

}