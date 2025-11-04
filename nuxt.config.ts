// nuxt.config.ts
import { fileURLToPath } from 'url'
import { dirname } from 'path'
import path from 'path'

// تعریف مسیرها برای Vue
const currentDir = dirname(fileURLToPath(import.meta.url))

export default defineNuxtConfig({
  ssr: true, // فعال کردن SSR (ضروری برای سئو و سرعت)

  // 1. تنظیمات عمومی
  app: {
    head: {
      // عنوان و متای اصلی توسط ماژول SEO مدیریت می‌شود.
      htmlAttrs: {
        dir: 'rtl', // راست به چپ
        lang: 'fa'
      },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, user-scalable=no' },
      ],
      link: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }],
    }
  },

  sitemap: {
    // 1. حذف مسیرهای ناخواسته (داشبورد و احراز هویت)
    exclude: [
      '/admin/**',      // حذف پوشه ادمین و تمام زیرمسیرهایش
      '/auth/**',       // حذف تمام مسیرهای احراز هویت (مثل /auth/login)         // حذف صفحات عمومی دیگر
    ],
  },

  // 2. Modules
  modules: [
    '@nuxtjs/tailwindcss',
    '@nuxtjs/seo', // ماژول جامع SEO
  ],

  // 🔑 3. تنظیمات کلیدی SEO برای سایت (Site Config)
  site: {
    url: 'https://gamefull.ir', // **ضروری:** آدرس دامنه اصلی برای تولید لینک‌های Canonical
    name: 'گیم فول', // نام سایت
    titleSeparator: ' - ',
    description: 'مرجع دانلود بازی‌های کرکی، آنلاین، آفلاین و مود شده برای کامپیوتر و اندروید.', // توضیحات پیش‌فرض سایت
    defaultLocale: 'fa', // برای تگ hreflang و OpenGraph

    identity: {
      type: 'Organization', // برای سایت‌های وبلاگی/محتوایی
      name: 'گیم فول',
      logo: 'https://gamefull.ir/logo.png', // آدرس کامل لوگو
      url: 'https://gamefull.ir',
    }
  },

  // 4. تنظیمات زیرماژول‌های SEO (حل مشکل خطای 'modules')
  seo: {
    // زیرماژول‌ها را مستقیماً فعال می‌کنیم
    canonical: true,  // تولید خودکار لینک‌های Canonical
    robots: true,     // مدیریت robots.txt و متاتگ robots
    schemaOrg: true,  // فعال‌سازی Schema.org
  },
  
  // 5. تنظیمات اختصاصی Robots (برای اطمینان از ایندکس در Production)
  robots: {
    // فقط در محیط Production اجازه ایندکس بدهید.
    indexable: process.env.NODE_ENV === 'production', 
  },
  
  // 6. تنظیم پوشه های Vue و Assets
  vue: {
    compilerOptions: {
      isCustomElement: tag => ['v-icon'].includes(tag),
    }
  },
  
  css: [
    '~/assets/css/main.css',
    'swiper/css',
    'swiper/css/navigation',
  ],

  // 7. تنظیم پلاگین ها
  plugins: [
    '~/plugins/axios.ts', // پلاگین Axios
  ],
  
  // 8. تنظیمات Build و Transpile (برای SSR)
  build: {
    transpile: [
      'vue-draggable-next',
      'swiper', 
    ],
  },

  // 9. تنظیم آدرس دهی
  runtimeConfig: {
    public: {
      baseURL: 'https://gamefull.ir', // آدرس پایه سایت
      apiURL: 'https://gamefull.ir/' // آدرس API (اگر جدا باشد)
    }
  },

  // 10. تنظیمات alias برای پوشه ها
  alias: {
    '@': path.resolve(currentDir, 'src'), // مسیردهی @ به پوشه src (در صورت وجود)
  }
})