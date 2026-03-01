import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkAuth = async () => {
            const token = localStorage.getItem('token');
            const email = localStorage.getItem('userEmail');

            if (token && email) {
                try {
                    const response = await api.get(`/profile?email=${email}`);
                    setUser(response.data);
                } catch (error) {
                    console.error("Auth check failed:", error);
                    logout();
                }
            }
            setLoading(false);
        };

        checkAuth();
    }, []);

    const login = async (email, password) => {
        const response = await api.post(`/login?email=${email}&password=${password}`);
        const { access_token } = response.data;
        localStorage.setItem('token', access_token);
        localStorage.setItem('userEmail', email);

        // Fetch profile after login
        const profileResponse = await api.get(`/profile?email=${email}`);
        setUser(profileResponse.data);
        return response.data;
    };

    const register = async (userData) => {
        const response = await api.post('/register', userData);
        return response.data;
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('userEmail');
        setUser(null);
    };

    const updateUser = (userData) => {
        setUser(userData);
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
