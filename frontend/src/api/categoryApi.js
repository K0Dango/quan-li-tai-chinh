import axiosClient from './axiosClient';

export const categoryApi = {
    getByWorkspace: (workspaceId, type) =>
        axiosClient.get(`/categories/workspace/${workspaceId}`, {
            params: type ? { type } : undefined,
        }),
};