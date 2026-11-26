import axiosClient from "./axiosClient";

export const workspaceApi = {
    getAll: (userId) => axiosClient.get(`/workspaces/user/${userId}`),
    create: (payload) => axiosClient.post('/workspaces/create', payload),
}