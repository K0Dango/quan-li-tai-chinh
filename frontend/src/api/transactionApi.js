import axiosClient from "./axiosClient";

export const transactionApi = {
    getByWorkspace: (workspaceId, params = {}) =>
        axiosClient.get(`/transactions/workspace/${workspaceId}`, {
            params
        }),
    create: (payload) => axiosClient.post('/transactions/create', payload),
    remove: (id) => axiosClient.delete(`/transactions/delete/${id}`),
}


