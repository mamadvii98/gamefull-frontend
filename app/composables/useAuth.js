// composables/useAuth.js

import { ref, computed } from 'vue'

/**
 * Composition Function برای مدیریت وضعیت احراز هویت.
 */
export function useAuth() {
    const token = ref(null)

    // تابع برای بارگذاری توکن از localStorage (فقط در مرورگر اجرا شود)
    const loadToken = () => {
        if (process.client) { 
            if (!token.value) {
                 token.value = localStorage.getItem('jwt_token') || null
            }
        }
    }

    // برای اطمینان از اینکه توکن در شروع کار سمت کلاینت لود شود
    loadToken(); 

    const isAuthenticated = computed(() => !!token.value)

    const setToken = (newToken) => {
        token.value = newToken
        if (process.client) {
            localStorage.setItem('jwt_token', newToken)
        }
    }

    const removeToken = () => {
        token.value = null
        if (process.client) {
            localStorage.removeItem('jwt_token')
        }
    }
    
    return {
        token,
        isAuthenticated,
        setToken,
        removeToken,
        loadToken 
    }
}