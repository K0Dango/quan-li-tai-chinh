import { useCallback, useEffect, useState } from "react";
import { useWorkspace } from "../context/WorkspaceContext";
import { transactionApi } from "../api/transactionApi";

export default function TransactionList({ refreshKey = 0 }) {
    const { activeWorkspaceId } = useWorkspace();
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [summary, setSummary] = useState({
        totalIncome: 0,
        totalExpense: 0,
        balance: 0,
    });
    const [deleting, setDeleting] = useState(null)
    const [error, setError] = useState(null);
    // const count = 0;

    const fetchTransactions = useCallback(
        async ({ showLoading = true } = {}) => {
            if (!activeWorkspaceId) {
                setTransactions([]);
                setSummary({ totalIncome: 0, totalExpense: 0, balance: 0 });
                return;
            }

            if (showLoading) {
                setLoading(true);
            }
            setError('');

            try {
                console.log("Gửi request lấy giao dịch:", activeWorkspaceId);

                const data = await transactionApi.getByWorkspace(activeWorkspaceId);
                const list = Array.isArray(data)
                    ? data
                    : data.transactions || data.data || [];

                setTransactions(list);

                if (data.summary) {
                    setSummary(data.summary);
                }
            } catch (err) {
                setError(err.message);
            } finally {
                if (showLoading) {
                    setLoading(false);
                }
            }
        },
        [activeWorkspaceId]
    );

    useEffect(() => {
        fetchTransactions({ showLoading: true });
    }, [fetchTransactions, refreshKey]);

    const handleDelete = async (id) => {
        const confirmed = window.confirm("Bạn có chắc chắn xóa giao dịch này?");
        if (!confirmed) {
            return
        }
        setDeleting(id);
        setError('');
        try {
            await transactionApi.remove(id);
            setTransactions((prev) => prev.filter((tx) => tx.id !== id));
        } catch (err) {
            setError(err.message);
        } finally {
            setDeleting(null)
            fetchTransactions();
        }
    };


    if (!activeWorkspaceId) return;

    return (
        <div className="p-4 border rounded-lg bg-white space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-green-50 border border-green-200">
                    <p className="text-xs text-green-700 font-medium">Tổng thu</p>
                    <p className="text-lg font-bold text-green-700">
                        +{summary.totalIncome.toLocaleString('vi-VN')} đ
                    </p>
                </div>

                <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                    <p className="text-xs text-red-700 font-medium">Tổng chi</p>
                    <p className="text-lg font-bold text-red-700">
                        -{summary.totalExpense.toLocaleString('vi-VN')} đ
                    </p>
                </div>

                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                    <p className="text-xs text-blue-700 font-medium">Số dư hiện tại</p>
                    <p
                        className={`text-lg font-bold ${summary.balance >= 0 ? 'text-blue-700' : 'text-red-700'
                            }`}
                    >
                        {summary.balance.toLocaleString('vi-VN')} đ
                    </p>
                </div>
            </div>

            <h2 className="text-lg font-semibold">Danh sách giao dịch</h2>

            {loading && <p className="text-sm text-gray-500">Đang tải giao dịch...</p>}
            {error && <p className="text-sm text-red-600">{error}</p>}

            {!loading && !error && transactions.length === 0 && (
                <p className="text-sm text-gray-500">
                    Workspace này chưa có giao dịch nào. Hãy tạo giao dịch ở bên dưới.
                </p>
            )}

            {!loading && transactions.length > 0 && (
                <div className="divide-y">

                    {transactions.map((tx) => {
                        const isIncome = tx.type === 'INCOME';

                        return (
                            <div
                                key={tx.id}
                                className="py-2.5 flex items-center justify-between gap-4"
                            >
                                <div>
                                    <p className="font-medium">
                                        {tx.category?.name || 'Không rõ danh mục'}
                                        {tx.category?.parent?.name ? ` (${tx.category.parent.name})` : ''}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        {tx.description || ''}
                                        {tx.date ? new Date(tx.date).toLocaleDateString('vi-VN') : ''}
                                    </p>
                                </div>

                                <span
                                    className={`font-semibold whitespace-nowrap ${isIncome ? 'text-green-600' : 'text-red-600'
                                        }`}
                                >
                                    {isIncome ? '+' : '-'}
                                    {Number(tx.amount).toLocaleString('vi-VN')} đ
                                </span>

                                <button
                                    type="button"
                                    onClick={() => handleDelete(tx.id)}
                                    disabled={deleting === tx.id}
                                    className="px-2.5 py-1 text-xs rounded border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50"
                                >
                                    {deleting === tx.id ? 'Đang xóa...' : 'Xóa'}
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}