import { useEffect, useState, useMemo } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { categoryApi } from '../api/categoryApi';
import { transactionApi } from '../api/transactionApi';
import { buildCategoryTree } from '../utils/categoryTree';


function findCategoryPath(categories, id, parentPath = []) {
    for (const category of categories) {
        const currentPath = [...parentPath, category.name];

        if (String(category.id) === String(id)) {
            return currentPath;
        }

        const found = findCategoryPath(
            category.children || [],
            id,
            currentPath
        );

        if (found.length > 0) {
            return found;
        }
    }

    return [];
}


export default function TransactionForm({ onCreated, categoryRefreshKey = 0 }) {
    const { activeWorkspaceId } = useWorkspace();

    const [type, setType] = useState('EXPENSE');
    const [amount, setAmount] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [categories, setCategories] = useState([]);
    const [description, setDescription] = useState('');
    const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

    const [isCategoryOpen, setIsCategoryOpen] = useState(false);
    const [expandedCategoryIds, setExpandedCategoryIds] = useState([]);
    const [loadingCategories, setLoadingCategories] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        // Xóa lựa chọn cũ khi đổi loại giao dịch
        setCategoryId('');
        setExpandedCategoryIds([]);
        setIsCategoryOpen(false);
        setCategories([]);

        if (!activeWorkspaceId) {
            return;
        }

        let cancelled = false;

        const fetchCategories = async () => {
            setLoadingCategories(true);
            setError('');

            try {
                // Truyền cả workspaceId và type
                const data = await categoryApi.getCategory(
                    activeWorkspaceId,
                    type
                );

                const list = Array.isArray(data)
                    ? data
                    : data.categories || data.data || [];

                if (!cancelled) {
                    setCategories(list);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || 'Không thể tải danh mục');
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
    }, [activeWorkspaceId, type, categoryRefreshKey]);

    const parentTree = useMemo(() => buildCategoryTree(categories), [categories]);


    const selectedCategoryPath = useMemo(
        () => findCategoryPath(parentTree, categoryId),
        [parentTree, categoryId]
    );



    // Mở hoặc đóng một danh mục
    const toggleCategory = (id) => {
        const idStr = String(id);

        setExpandedCategoryIds((prev) =>
            prev.includes(idStr)
                ? prev.filter((item) => item !== idStr)
                : [...prev, idStr]
        );
    };

    const handleCategoryClick = (category) => {
        const hasChildren = category.children?.length > 0;

        if (hasChildren) {
            toggleCategory(category.id);
        } else {
            setCategoryId(String(category.id));

            // Chọn xong thì đóng danh sách
            setIsCategoryOpen(false);
        }
    };

    const renderCategory = (category, depth = 0) => {
        const id = String(category.id);

        const hasChildren = category.children?.length > 0;

        const isExpanded = expandedCategoryIds.includes(id);

        const isSelected = categoryId === id;

        return (
            <div key={id}>
                <button
                    type="button"
                    onClick={() => handleCategoryClick(category)}
                    style={{ paddingLeft: `${12 + depth * 20}px` }}
                    className={`w-full flex items-center gap-2 text-left px-3 py-2 rounded hover:bg-gray-100 ${isSelected ? 'bg-blue-100 text-blue-700 font-semibold' : ''
                        }`}
                >
                    {/* {hasChildren ? (
                        <span>{isExpanded ? '▼' : '▶'}</span>
                    ) : (
                        <span>•</span>
                    )} */}

                    <span>{category.name}</span>

                    {isSelected && (
                        <span className="ml-auto text-sm">
                            Đã chọn
                        </span>
                    )}
                </button>

                {/* Nếu đang mở và có danh mục con thì hiển thị tiếp */}
                {hasChildren && isExpanded && (
                    <div>
                        {category.children.map((child) =>
                            renderCategory(child, depth + 1)
                        )}
                    </div>
                )}
            </div>
        );
    };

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
            setCategoryId('');
            setExpandedCategoryIds([]);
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

                <div className="sm:col-span-2">
                    <label className="block text-sm font-medium mb-2">
                        Danh mục <span className="text-red-600">*</span>
                    </label>

                    <div className="relative">

                        {/* Ô hiển thị danh mục đã chọn */}
                        <button
                            type="button"
                            onClick={() => setIsCategoryOpen(prev => !prev)}
                            disabled={loadingCategories || parentTree.length === 0}
                            className="w-full border rounded-lg px-3 py-2 flex items-center justify-between bg-white hover:bg-gray-50"
                        >
                            <span className={categoryId ? 'text-gray-900' : 'text-gray-400'}>
                                {selectedCategoryPath.length > 0
                                    ? selectedCategoryPath.join(' / ')
                                    : loadingCategories
                                        ? 'Đang tải danh mục...'
                                        : 'Chọn danh mục'}
                            </span>

                            <span>
                                {isCategoryOpen ? '▲' : '▼'}
                            </span>
                        </button>

                        {/* Danh sách chỉ hiện khi bấm vào ô */}
                        {isCategoryOpen && (
                            <div className="mt-1 border rounded-lg p-2 bg-white shadow-sm max-h-64 overflow-y-auto">
                                {parentTree.map(category =>
                                    renderCategory(category)
                                )}
                            </div>
                        )}

                    </div>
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