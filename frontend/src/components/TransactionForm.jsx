import { useEffect, useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { categoryApi } from '../api/categoryApi';
import { transactionApi } from '../api/transactionApi';

export default function transactionForm({ onCreated }) {
    const { activeWorkspaceId } = useWorkspace();

    const [type, setType] = useState('EXPENSE');
    const [amount, setAmount] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [description, setDescription] = useState('');
    const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

    const [categories, setCategories] = useState([]);
    const [loadingCategories, setLoadingCategories] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        setCategoryId('');

        if (!activeWorkspaceId) {
            setCategories([]);
            return;
        }

        let cancelled = false;

        const fetchCategories = async () => {
            setLoadingCategories(true);
            setError('');
            try {
                const data = await categoryApi.getByWorkspace(activeWorkspaceId, type);
                const list = Array.isArray(data) ? data : data.categories || data.data || [];

                if (!cancelled) {
                    setCategories(list);
                    if (list.length > 0) {
                        setCategoryId(String(list[0].id));
                    }
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message);
                }
            } finally {
                if (!cancelled) {
                    setLoadingCategories(false);
                }
            }
        };
        fetchCategories();

        return () => {
            cancelled = true;
        };
    }, [activeWorkspaceId, type]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        const numericAmount = Number(amount);
        const numericCategoryId = Number(categoryId);

        if (!numericAmount || numericAmount <= 0) {
            setError('Số tiền phải lớn hơn 0!');
            return;
        }
        if (!numericCategoryId) {
            setError('Giao dịch bắt buộc phải chọn danh mục!');
            return;
        }

        setSubmitting(true);
        try {
            await transactionApi.create({
                workspaceId: activeWorkspaceId,
                userId: 1,
                type,
                amount: numericAmount,
                categoryId: numericCategoryId,
                description: description.trim(),
                date: date ? new Date(date).toISOString() : new Date().toISOString(),
            });

            setAmount('');
            setDescription('');
            if (onCreated) {
                onCreated();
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
        <form
            onSubmit={handleSubmit}
            className="p-4 border rounded-lg bg-white space-y-4"
        >
            <h2 className="text-lg font-semibold">Tạo giao dịch mới</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label className="block text-sm font-medium mb-1">Loại giao dịch</label>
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
                        Danh mục <span className="text-red-600">*</span>
                    </label>
                    <select
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        disabled={loadingCategories || categories.length === 0}
                        className="w-full border rounded px-3 py-1.5"
                    >
                        {categories.length === 0 ? (
                            <option value="">Không có danh mục phù hợp</option>
                        ) : (
                            categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.parent?.name ? `${cat.parent.name} - ${cat.name}` : cat.name}
                                </option>
                            ))
                        )}
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">
                        Số tiền <span className="text-red-600">*</span>
                    </label>
                    <input
                        type="number"
                        min="1"
                        step="any"
                        placeholder="Ví dụ: 35000"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="w-full border rounded px-3 py-1.5"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Ngày giao dịch</label>
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full border rounded px-3 py-1.5"
                    />
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium mb-1">Ghi chú</label>
                <input
                    type="text"
                    placeholder="Ghi chú tùy chọn..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full border rounded px-3 py-1.5"
                />
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
                type="submit"
                disabled={submitting || categories.length === 0}
                className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-50"
            >
                {submitting ? 'Đang lưu...' : 'Lưu giao dịch'}
            </button>
        </form>
    );
}