'use client';

import React from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { NotificationProvider } from '@/context/NotificationContext';
import { WishlistProvider } from '@/context/WishlistContext';
import { LoginPromptProvider } from '@/context/LoginPromptContext';

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

export default function Providers({ children }: { children: React.ReactNode }) {
    const app = (
        <AuthProvider>
            <LoginPromptProvider>
                <CartProvider>
                    <WishlistProvider>
                        {children}
                    </WishlistProvider>
                </CartProvider>
            </LoginPromptProvider>
        </AuthProvider>
    );

    return (
        <NotificationProvider>
            {/* Google Sign-In is only enabled when a client ID is configured */}
            {GOOGLE_CLIENT_ID ? (
                <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>{app}</GoogleOAuthProvider>
            ) : (
                app
            )}
        </NotificationProvider>
    );
}
