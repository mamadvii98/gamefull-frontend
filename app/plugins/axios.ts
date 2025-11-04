// plugins/axios.ts
import axios from 'axios'
import path from 'path'

export default defineNuxtPlugin(nuxtApp => {
    // استفاده از useRuntimeConfig برای دسترسی به متغیرهای تعریف شده در nuxt.config.ts
    const config = useRuntimeConfig()
    
    // 🔑 [کلیدی] ایجاد یک نمونه Axios با baseURL سرور Express شما
    const api = axios.create({
        // استفاده از config.public.apiURL که ما در nuxt.config.ts تعریف کردیم
        baseURL: config.public.apiURL || 'https://gamefull.ir/api', 
        headers: {
            common: {
                'Content-Type': 'application/json'
            }
        }
    })

    // 🔑 تزریق نمونه Axios به контекست Nuxt
    nuxtApp.provide('axios', api)
})