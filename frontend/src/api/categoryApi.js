import axiosClient from './axiosClient';

export const categoryApi = {
    getCategory: (workspaceId, type) =>
        axiosClient.get(`/categories/workspace/${workspaceId}`, {
            params: type ? { type } : {},
        }),
    create: (payload) => axiosClient.post('categories/create', payload),
};

