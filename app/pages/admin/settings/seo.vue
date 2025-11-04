<template>
  <div class="space-y-6 max-w-3xl">
    <h2 class="text-3xl font-bold border-b border-zinc-800 pb-3 mb-6">تنظیمات سئو سایت</h2>

    <Transition name="fade">
      <div v-if="message" :class="messageClass">
        {{ message }}
      </div>
    </Transition>

    <form
      @submit.prevent="saveSettings"
      class="space-y-6 bg-zinc-900 p-6 rounded-xl border border-zinc-800"
    >
      <div>
        <label for="title" class="block mb-2 text-sm font-medium text-zinc-400"
          >عنوان سایت (Title Tag)</label
        >
        <input
          type="text"
          id="title"
          v-model="settings.seo_site_title"
          required
          maxlength="70"
          class="w-full px-4 py-2.5 bg-zinc-800 border border-zinc-700 rounded-lg focus:border-red-500 outline-none transition-colors"
          placeholder="مثال: گیم فول - دانلود بازی..."
        />
        <p class="text-xs text-zinc-500 mt-1">
          حداکثر ۷۰ کاراکتر. (فعلی: {{ settings.seo_site_title.length }})
        </p>
      </div>

      <div>
        <label for="description" class="block mb-2 text-sm font-medium text-zinc-400"
          >متادسکریپشن (Meta Description)</label
        >
        <textarea
          id="description"
          v-model="settings.seo_site_description"
          rows="4"
          required
          maxlength="160"
          class="w-full px-4 py-2.5 bg-zinc-800 border border-zinc-700 rounded-lg focus:border-red-500 outline-none transition-colors resize-none"
          placeholder="مثال: مرجع دانلود بازی‌های کرکی با لینک مستقیم..."
        ></textarea>
        <p class="text-xs text-zinc-500 mt-1">
          حداکثر ۱۶۰ کاراکتر. (فعلی: {{ settings.seo_site_description.length }})
        </p>
      </div>

      <div>
        <label for="keywords" class="block mb-2 text-sm font-medium text-zinc-400"
          >کلمات کلیدی (Meta Keywords)</label
        >
        <textarea
          id="keywords"
          v-model="settings.seo_site_keywords"
          rows="3"
          class="w-full px-4 py-2.5 bg-zinc-800 border border-zinc-700 rounded-lg focus:border-red-500 outline-none transition-colors resize-none"
          placeholder="مثال: دانلود بازی, بازی کرکی, مود بازی (با کاما جدا کنید)"
        ></textarea>
        <p class="text-xs text-zinc-500 mt-1">کلمات کلیدی را با کاما (,) جدا کنید.</p>
      </div>

      <div class="flex justify-end">
        <button
          type="submit"
          :disabled="isLoading"
          class="bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-6 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
        >
          <span v-if="isLoading" class="flex items-center gap-2">
            <svg class="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
              <circle
                class="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                stroke-width="4"
              ></circle>
              <path
                class="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            در حال ذخیره...
          </span>
          <span v-else>ذخیره تنظیمات</span>
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import axios from 'axios'
import { useRouter } from 'vue-router' // اضافه شد برای هدایت کاربر در صورت 401

const API_URL = 'https://gamefull.ir'
const router = useRouter()

definePageMeta({
  layout: 'admin' ,
  middleware: 'auth'
});

const settings = ref({
  seo_site_title: '',
  seo_site_description: '',
  seo_site_keywords: '',
})

const isLoading = ref(false)
const message = ref(null)
const messageType = ref('success')

// [جدید] تابع کمکی برای ساخت هدر احراز هویت
const getConfig = () => {
  const token = localStorage.getItem('jwt_token') // فرض: توکن در این کلید ذخیره شده است

  return {
    headers: {
      Authorization: token ? `Bearer ${token}` : '',
    },
  }
}

const messageClass = computed(() => {
  return messageType.value === 'success'
    ? 'p-4 rounded-xl text-green-400 bg-green-500/20 border border-green-500/50'
    : 'p-4 rounded-xl text-red-400 bg-red-500/20 border border-red-500/50'
})

const handleAuthError = (errorMessage) => {
  message.value = errorMessage
  messageType.value = 'error'
  // می‌توانید کاربر را به صفحه لاگین هدایت کنید تا توکن را تازه کند
  setTimeout(() => {
    // فرض بر این است که مسیر لاگین شما '/auth/login' است
    router.push('/auth/login')
  }, 2000)
}

const fetchSettings = async () => {
  isLoading.value = true
  message.value = null // پاک کردن پیام قبلی
  try {
    const response = await axios.get(`${API_URL}/api/admin/settings/seo`, getConfig())

    settings.value = {
      ...settings.value,
      ...response.data,
    }
  } catch (error) {
    console.error('Error fetching SEO settings:', error)

    if (error.response && error.response.status === 401) {
      handleAuthError('عدم دسترسی: لطفاً مجدداً وارد شوید.')
    } else {
      message.value = 'خطا در بارگذاری تنظیمات.'
      messageType.value = 'error'
    }
  } finally {
    isLoading.value = false
  }
}

const saveSettings = async () => {
  isLoading.value = true
  message.value = null
  try {
    const response = await axios.post(
      `${API_URL}/api/admin/settings/seo`,
      settings.value,
      getConfig(),
    )

    message.value = response.data.message || 'تنظیمات با موفقیت ذخیره شد.'
    messageType.value = 'success'
  } catch (error) {
    console.error('Error saving SEO settings:', error)

    if (error.response && error.response.status === 401) {
      handleAuthError('عدم دسترسی: لطفاً مجدداً وارد شوید.')
    } else {
      message.value = error.response?.data?.message || 'خطا در ذخیره تنظیمات.'
      messageType.value = 'error'
    }
  } finally {
    isLoading.value = false
    // پیام‌های موفقیت یا خطا (غیر از 401) بعد از 5 ثانیه پاک شوند
    if (
      messageType.value !== 'error' ||
      (messageType.value === 'error' && !message.value.includes('عدم دسترسی'))
    ) {
      setTimeout(() => (message.value = null), 5000)
    }
  }
}

onMounted(fetchSettings)
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
