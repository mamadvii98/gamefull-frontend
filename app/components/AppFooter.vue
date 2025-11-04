<template>
  <footer
    class="text-center max-w-7xl mx-auto flex gap-3 items-center lg:flex-row flex-col lg:justify-between rounded-xl my-10 mt-10"
  >
    <p class="text-zinc-300 lg:text-sm text-xs">
      تمامی حقوق این وبسایت متعلق به
      <RouterLink to="/" class="text-[#ed1c24]">گیم فول</RouterLink> میباشد.
    </p>
    <div class="flex items-center gap-2">
      <a
        v-for="(item, index) in socialLinks"
        :key="index"
        :href="item.link"
        target="_blank"
        class="text-zinc-400 lg:w-11 lg:h-11 w-8 h-8 bg-zinc-900/50 flex items-center justify-center rounded-xl transition-colors hover:text-zinc-200 text-xl"
        :title="item.icon"
      >
        <component
          :is="getIconComponent(item.icon)"
          v-if="getIconComponent(item.icon)"
          class="lg:w-6 lg:h-6" 
          fill="currentColor"
        />
        <span v-else class="text-xs">?</span> 
      </a>
    </div>
  </footer>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import TelegramIcon from '~/components/icons/TelegramIcon.vue'
import DiscordIcon from '~/components/icons/DiscordIcon.vue'


const API_URL = 'https://gamefull.ir' // آدرس API شما

const socialLinks = ref([])

// ✨ نگاشت نام‌های آیکون API به کامپوننت‌های Vue
const IconComponentMap = {
    // 💡 نام‌های آیکون را طبق دیتایی که از API دریافت می‌کنید، تنظیم کنید.
    'fa-discord': DiscordIcon,
    'discord': DiscordIcon, // ممکن است API نام ساده بفرستد
    'fa-telegram-plane': TelegramIcon,
    'co-telegram-plane': TelegramIcon,
    'telegram': TelegramIcon,
};

// ✨ تابع جدید برای برگرداندن کامپوننت SVG
const getIconComponent = (iconName) => {
    if (!iconName) return null;
    // نرمال‌سازی نام آیکون (حذف fa- یا co- و حروف بزرگ)
    const normalizedName = iconName.toLowerCase().replace(/^(fa-|co-)/, '');
    
    // ابتدا جستجوی دقیق نام کامل (برای سازگاری با API)
    let component = IconComponentMap[iconName.toLowerCase()];
    
    // سپس جستجوی نام ساده (مثل 'telegram')
    if (!component) {
        component = IconComponentMap[normalizedName];
    }
    
    return component || null; 
}


const fetchSocialLinks = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/site-settings/social-array`)

    if (Array.isArray(response.data)) {
      // 🔑 فیلتر لینک‌هایی که کامپوننت SVG آن‌ها موجود است
      socialLinks.value = response.data.filter(item => getIconComponent(item.icon))
    }
  } catch (error) {
    console.error('Error fetching social links for footer:', error)
  }
}

onMounted(fetchSocialLinks)
</script>