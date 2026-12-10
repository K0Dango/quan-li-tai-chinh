import axiosClient from "./axiosClient";

export const workspaceApi = {
    getAll: () => axiosClient.get(`/workspaces`),
    create: (payload) => axiosClient.post('/workspaces/create', payload),
}