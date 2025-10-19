import React, { useState, useEffect } from 'react';
import './Auth.css';

import * as authUtils from '../utils/auth';
import { useAuth } from '../contexts/AuthContext.jsx';

const Auth = () => {
    const [isSignUp, setIsSignUp] = useState(false);
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        confirmPassword: '',
    });

    const { login, register, isAuthenticated } = useAuth();

    useEffect(() => {
        if (isAuthenticated) {
            // Redirect to home or dashboard if already authenticated
            window.location.href = '/';
        }
    }, [isAuthenticated]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSignUp) {
            // Handle sign up logic
            if (formData.password !== formData.confirmPassword) {
                alert("Passwords don't match!");
                return;
            }
            console.log('Signing up with:', formData);
            try {
                await register(formData.email, formData.password);
            } catch (error) {
                alert("Signup failed. Please try again.");
                console.log('Signup error:', error);
            }
        } else {
            // Handle sign in logic
            try {
                await login(formData.email, formData.password);
            } catch (error) {
                alert("Login failed. Please try again.");
                console.log('Login error:', error);
            }
        }
    };

    const switchMode = () => {
        setIsSignUp((prevIsSignUp) => !prevIsSignUp);
        setFormData({ email: '', password: '', confirmPassword: '' });
    };

    return (
        <div className="auth-container">
            <form className="auth-form" onSubmit={handleSubmit}>
                <h2>{isSignUp ? 'Sign Up' : 'Sign In'}</h2>
                <div className="form-group">
                    <label htmlFor="email">Email</label>
                    <input
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                    />
                </div>
                <div className="form-group">
                    <label htmlFor="password">Password</label>
                    <input
                        type="password"
                        id="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                    />
                </div>
                {isSignUp && (
                    <div className="form-group">
                        <label htmlFor="confirmPassword">Confirm Password</label>
                        <input
                            type="password"
                            id="confirmPassword"
                            name="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            required
                        />
                    </div>
                )}
                <button type="submit" className="auth-button">
                    {isSignUp ? 'Sign Up' : 'Sign In'}
                </button>
                <button type="button" onClick={switchMode} className="switch-button">
                    {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
                </button>
            </form>
        </div>
    );
};

export default Auth;
