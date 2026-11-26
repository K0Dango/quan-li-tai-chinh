import axios from 'axios';

const axiosClient = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    headers: {
        'Content-Type': 'application/json'
    },
});

axiosClient.interceptors.response.use(
    (response) => response.data,
    (error) => {
        const message =
            error.response?.data.error ||
            error.response?.data?.message ||
            error.message ||
            'Lỗi kết nối tới máy chủ!';
        return Promise.reject(new Error(message));
    }
);

export default axiosClient;