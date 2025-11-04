<template>
  <div class="space-y-6 max-w-3xl">
    <h2 class="text-3xl font-bold border-b border-zinc-800 pb-3 mb-6">
      مدیریت دکمه شناور (FAB Swap)
    </h2>

    <Transition name="fade">
      <div v-if="message" :class="messageClass">
        {{ message }}
      </div>
    </Transition>

    <div
      class="bg-zinc-900 p-6 rounded-xl border border-zinc-800 flex items-center justify-between"
    >
      <div class="space-y-1">
        <h3 class="text-xl font-bold text-zinc-200">فعال‌سازی دکمه شناور</h3>
        <p class="text-sm text-zinc-400">نمایش انیمیشن Swap آیکون‌ها در گوشه سایت.</p>
      </div>
      <button
        @click="toggleFeature"
        :disabled="isLoading"
        :class="[
          'w-14 h-8 flex items-center p-1 rounded-full transition-colors duration-300',
          isEnabled ? 'bg-green-500' : 'bg-zinc-700',
          isLoading && 'opacity-50 cursor-not-allowed',
        ]"
      >
        <div
          :class="[
            'w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-300',
            isEnabled ? '-translate-x-6' : 'translate-x-0',
          ]"
        ></div>
      </button>
    </div>
    <div
      class="bg-zinc-900 p-6 rounded-xl border border-zinc-800"
      :class="{ 'opacity-50 pointer-events-none': !isEnabled }"
    >
      <h3 class="text-xl font-bold text-zinc-200 mb-4 flex items-center justify-between">
        لینک‌های متحرک (حداکثر ۲ لینک)
        <button
          type="button"
          @click="addSocialLink"
          :disabled="socialLinks.length >= 2 || isLoading"
          class="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg transition-colors flex items-center text-sm disabled:opacity-50"
        >
          <Plus class="w-5 h-5 ml-1" /> افزودن لینک
        </button>
      </h3>

      <TransitionGroup name="list" tag="div" class="space-y-4">
        <div
          v-for="(item, index) in socialLinks"
          :key="item.id"
          class="list-item flex flex-col gap-3 p-4 bg-zinc-800/50 rounded-lg border border-zinc-700"
        >
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div class="lg:col-span-1">
              <label class="block text-xs text-zinc-400 mb-1">انتخاب آیکون/سرویس</label>
              <IconPicker v-model="item.icon" />
              <p class="text-xs text-zinc-500 mt-1">آیکون را از لیست انتخاب کنید.</p>
            </div>

            <div class="lg:col-span-2">
              <label class="block text-xs text-zinc-400 mb-1">آدرس کامل (URL)</label>
              <div class="flex gap-2">
                <input
                  type="url"
                  v-model="item.link"
                  placeholder="مثال: https://t.me/yourchannel"
                  required
                  class="flex-grow px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg text-sm outline-none"
                />
                <button
                  type="button"
                  @click="removeSocialLink(index)"
                  title="حذف"
                  class="flex-shrink-0 bg-red-600 hover:bg-red-700 text-white p-2 rounded-lg transition-colors"
                >
                  <X class="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </TransitionGroup>

      <div v-if="socialLinks.length === 0" class="text-center py-8 text-zinc-500">
        لطفاً حداقل دو لینک (مانند تلگرام و دیسکورد) اضافه کنید تا انیمیشن Swap فعال شود.
      </div>

      <div class="flex justify-end pt-6">
        <button
          type="button"
          @click="saveSettings"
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
          <span v-else>ذخیره لینک‌های شناور</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import axios from 'axios'
import { useRouter } from 'vue-router'
import { Plus, X } from 'lucide-vue-next'
import IconPicker from '~/components/IconPicker.vue'

const API_URL = 'https://gamefull.ir'
const router = useRouter()

definePageMeta({
  layout: 'admin' ,
  middleware: 'auth'
});

const socialLinks = ref([])
const isEnabled = ref(false) // 🔑 وضعیت فعال بودن قابلیت
const isLoading = ref(false)
const message = ref(null)
const messageType = ref('success')

const KEY_TOGGLE = 'enable_float_social'

// --- توابع احراز هویت و نمایش پیام ---

const getConfig = () => {
  const token = localStorage.getItem('jwt_token')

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
  setTimeout(() => {
    router.push('/auth/login')
  }, 2000)
}

// --- توابع مدیریت لینک‌ها ---

const addSocialLink = () => {
  if (socialLinks.value.length < 2) {
    socialLinks.value.push({
      id: Date.now() + Math.random(),
      icon: '',
      link: '',
    })
  }
}

const removeSocialLink = (index) => {
  socialLinks.value.splice(index, 1)
}

// --- توابع مدیریت Toggle ---

const toggleFeature = async () => {
  const newValue = !isEnabled.value
  isLoading.value = true
  message.value = null
  try {
    await axios.post(
      `${API_URL}/api/admin/settings/toggle`,
      {
        key: KEY_TOGGLE,
        value: newValue,
      },
      getConfig(),
    )

    isEnabled.value = newValue
    message.value = `دکمه شناور با موفقیت ${newValue ? 'فعال' : 'غیرفعال'} شد.`
    messageType.value = 'success'
  } catch (error) {
    if (error.response && error.response.status === 401) {
      handleAuthError('عدم دسترسی: لطفاً مجدداً وارد شوید.')
    } else {
      message.value = 'خطا در تغییر وضعیت.'
      messageType.value = 'error'
    }
  } finally {
    isLoading.value = false
    setTimeout(() => (message.value = null), 5000)
  }
}

// --- توابع API ---

const fetchSettings = async () => {
  isLoading.value = true
  message.value = null
  try {
    // 🔑 واکشی هم لینک‌ها و هم وضعیت فعال بودن
    const response = await axios.get(`${API_URL}/api/admin/settings/float-social`, getConfig())

    // 🔑 استخراج links و isEnabled از پاسخ
    const { links, isEnabled: isEnabledFromApi } = response.data

    // تنظیم وضعیت Toggle
    isEnabled.value = isEnabledFromApi || false

    // تنظیم لینک‌ها
    if (Array.isArray(links)) {
      socialLinks.value = links.map((item) => ({
        ...item,
        id: item.id || Date.now() + Math.random(),
      }))
    }
  } catch (error) {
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
    const payload = socialLinks.value
      .map((item) => ({ icon: item.icon, link: item.link }))
      .filter((item) => item.icon && item.link)

    // ذخیره آرایه پویا
    const response = await axios.post(
      `${API_URL}/api/admin/settings/float-social`,
      payload,
      getConfig(),
    )

    message.value = response.data.message || 'لینک‌های شناور با موفقیت ذخیره شد.'
    messageType.value = 'success'
  } catch (error) {
    if (error.response && error.response.status === 401) {
      handleAuthError('عدم دسترسی: لطفاً مجدداً وارد شوید.')
    } else {
      message.value = error.response?.data?.message || 'خطا در ذخیره تنظیمات.'
      messageType.value = 'error'
    }
  } finally {
    isLoading.value = false
    setTimeout(() => (message.value = null), 5000)
  }
}

onMounted(fetchSettings)
</script>

<style scoped>
/* کدهای استایل برای انیمیشن‌ها و Transition Group */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* TransitionGroup for list items */
.list-item {
  transition: all 0.3s ease;
}
.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
.list-leave-active {
  position: absolute;
  width: 100%;
}
</style>
