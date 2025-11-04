<template>
  <div v-if="isEnabled" class="fixed bottom-4 left-5 lg:left-6 lg:bottom-6 z-50">
    <a
      :href="currentSocial.link"
      target="_blank"
      :title="currentSocial.name"
      class="block w-fit"
      v-if="currentSocial.link"
    >
      <div class="relative w-14 h-14">
        <Transition name="swap-rotate" mode="default">
          <div
            :key="currentSocial.iconName"
            :class="
              getSocialStyle(currentSocial.iconName).boxClass + ' floating-icon flex items-center justify-center absolute inset-0'
            "
          >
            <component 
              :is="getIconComponent(currentSocial.iconName)"
              class="w-7 h-7 text-white"
              fill="currentColor"
            />
          </div>
        </Transition>
      </div>
    </a>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import axios from 'axios'
// ❌ حذف: import { OhVueIcon as VIcon } from 'oh-vue-icons'

// ✨ جایگزین: ایمپورت کامپوننت‌های SVG
import TelegramIcon from '~/components/icons/TelegramIcon.vue'
import DiscordIcon from '~/components/icons/DiscordIcon.vue'

const API_URL = 'https://gamefull.ir'
let swapInterval = null

const socialItems = ref([])
const currentSocialIndex = ref(0)
const currentSocial = ref({})
const isEnabled = ref(false) // وضعیت فعال بودن قابلیت

// ✨ نگاشت نام‌های آیکون API به کامپوننت‌های Vue
const IconComponentMap = {
    'fa-discord': DiscordIcon,
    'fa-telegram-plane': TelegramIcon,
    'co-telegram-plane': TelegramIcon,
    // اگر آیکون‌های دیگری دارید (مثلاً 'fa-instagram')، باید کامپوننت SVG آن‌ها را
    // import کرده و اینجا نگاشت کنید.
};

// 🔑 Map استایل‌های شبکه‌های اجتماعی
const SocialStyles = {
  'fa-discord': {
    color: '#7289da',
    gradient: 'from-indigo-600 to-purple-500',
    bg: 'bg-[#7289da] shadow-[#7289da]/50 shadow-2xl',
    boxClass: 'bg-[#7289da] shadow-[#7289da]/50 shadow-2xl', // برای وضوح بیشتر
  },
  'fa-telegram-plane': {
    color: '#0088CC',
    gradient: 'from-blue-500 to-sky-400',
    bg: 'bg-[#0088CC] shadow-[#0088CC]/50 shadow-2xl',
    boxClass: 'bg-[#0088CC] shadow-[#0088CC]/50 shadow-2xl', // برای وضوح بیشتر
  },
  'co-telegram-plane': {
    color: '#0088CC',
    gradient: 'from-blue-500 to-sky-400',
    bg: 'bg-gradient-to-br',
    boxClass: 'bg-gradient-to-br from-blue-500 to-sky-400 shadow-xl', // اضافه کردن گرادیان به کلاس برای وضوح
  },
  default: {
    color: '#a1a1aa',
    gradient: 'from-zinc-600 to-zinc-700',
    bg: 'bg-gradient-to-br',
    boxClass: 'bg-gradient-to-br from-zinc-600 to-zinc-700 shadow-xl', // اضافه کردن گرادیان به کلاس
  },
}

// ✨ تابع جدید برای برگرداندن کامپوننت SVG
const getIconComponent = (iconName) => {
    return IconComponentMap[iconName.toLowerCase()] || null; 
}


// 🔑 تابع محاسبه کلاس‌های آیکون
const getSocialStyle = (iconName) => {
  const normalizedIconName = iconName.toLowerCase()
  const style = SocialStyles[normalizedIconName] || SocialStyles['default']
  
  // 🔑 استفاده از boxClass مستقیماً از Map
  return {
    boxClass: `${style.boxClass} transition-all duration-300 hover:opacity-70`,
  }
}

// 🔑 منطق Swap هر ۱۰ ثانیه
const startSwapInterval = () => {
  if (swapInterval) clearInterval(swapInterval)

  swapInterval = setInterval(() => {
    // تغییر اندیس (چرخه زدن بین لینک‌ها)
    currentSocialIndex.value = (currentSocialIndex.value + 1) % socialItems.value.length
    currentSocial.value = socialItems.value[currentSocialIndex.value]
  }, 10000) // 10 ثانیه
}

const fetchSocialLinks = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/site-settings/float-social`)

    if (response.data) {
      const { links, isEnabled: isEnabledFromApi } = response.data

      isEnabled.value = isEnabledFromApi || false

      if (!isEnabled.value) return

      if (Array.isArray(links)) {
        // ❌ فیلتر کردن لینک‌هایی که کامپوننت SVG آن‌ها موجود نیست.
        const validLinks = links.filter((item) => item.link && item.icon && IconComponentMap[item.icon.toLowerCase()]) 

        socialItems.value = validLinks.map((item) => ({
          ...item,
          iconName: item.icon, 
          name: item.icon.includes('-') ? item.icon.split('-')[1] : item.icon,
        }))

        if (socialItems.value.length > 0) {
          currentSocial.value = socialItems.value[0]
        } else {
          currentSocial.value = {}
        }

        if (socialItems.value.length > 1) {
          startSwapInterval()
        }
      }
    }
  } catch (error) {
    console.error('Error fetching social links for float button:', error)
    isEnabled.value = false
  }
}

onMounted(() => {
  fetchSocialLinks()
})

onBeforeUnmount(() => {
  if (swapInterval) {
    clearInterval(swapInterval)
  }
})
</script>

<style scoped>
/* انیمیشن شناور (Float) */
@keyframes float {
  0% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-5px);
  }
  100% {
    transform: translateY(0);
  }
}

.floating-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  animation: float 3s ease-in-out infinite;
}

/* --- انیمیشن جابجایی (Swap/Rotate) --- */

.swap-rotate-leave-active {
  transition: all 0.5s ease-in;
}

.swap-rotate-leave-to {
  opacity: 0;
  transform: rotate(-180deg) scale(0.5);
}

.swap-rotate-enter-active {
  transition: all 0.5s ease-out;
}

.swap-rotate-enter-from {
  opacity: 0;
  transform: rotate(180deg) scale(0.5);
}
</style>