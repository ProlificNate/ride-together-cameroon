import { useAuth } from "@clerk/clerk-react";
import { useMemo } from "react";
import axios from "axios";

export function useAxios() {
  const { getToken } = useAuth();

  return useMemo(() => {
    const client = axios.create({
      baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:3000",
    });

    client.interceptors.request.use(async (config) => {
      const token = await getToken();
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    });

    client.interceptors.response.use(
      (r) => r,
      (err) => {
        if (err.response?.status === 401) {
          window.location.href = "/login";
        }
        return Promise.reject(err);
      },
    );

    return client;
  }, [getToken]);
}
