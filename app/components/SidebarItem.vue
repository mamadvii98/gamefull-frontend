<script setup>
import { computed } from 'vue' // <-- [جدید] ایمپورت computed
import { Megaphone } from 'lucide-vue-next'
const props = defineProps({
  item: { type: Object, required: true },
})

const API_URL = 'https://gamefull.ir'

// [جدید] هوشمندسازی URL تصویر
const imageUrl = computed(() => {
  if (!props.item.content_image_url) {
    return null // تصویری وجود ندارد
  }
  // اگر لینک کامل (خارجی) بود، همان را برگردان
  if (props.item.content_image_url.startsWith('http')) {
    return props.item.content_image_url
  }
  // در غیر این صورت، لینک داخلی است و API_URL را به آن اضافه کن
  return `${API_URL}${props.item.content_image_url}`
})
</script>

<template>
  <div class="w-full sticky top-24">
    <h2 class="text-sm flex items-center gap-1.5 mb-3">
      <Megaphone class="w-5 h-5 -mt-0.5" />
      تبلیغات
    </h2>
    <a
      v-if="item.item_type === 'ad_image'"
      :href="item.content_link || '#'"
      target="_blank"
      rel="noopener nofollow"
      class="block w-full rounded-lg overflow-hidden transition-all shadow-lg hover:shadow-xl shadow-black/30 group"
    >
      <img
        :src="imageUrl"
        alt="Advertisement"
        class="w-full h-auto object-cover transition-transform duration-300"
      />
    </a>

    <a
      v-else-if="item.item_type === 'ad_text'"
      :href="item.content_link || '#'"
      target="_blank"
      rel="noopener nofollow"
      class="block w-full px-4 py-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 backdrop-blur-sm shadow-lg shadow-black/30 hover:bg-zinc-800/50 transition-colors"
    >
      <p class="text-sm text-zinc-300 leading-relaxed">{{ item.content_text }}</p>
    </a>

    <div
      v-else-if="item.item_type === 'custom_cta'"
      class="relative w-full h-64 rounded-lg overflow-hidden border border-zinc-800 shadow-lg shadow-black/30 group"
    >
      <img
        :src="imageUrl"
        alt="Background"
        class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
      />
      <div
        class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent"
      ></div>

      <div class="relative h-full flex flex-col justify-end p-5">
        <p class="text-lg font-bold text-white mb-3">{{ item.content_text }}</p>
        <a
          :href="item.content_link || '#'"
          target="_blank"
          rel="noopener"
          class="self-start bg-red-600 text-white text-sm font-bold py-2 px-5 rounded-lg hover:bg-red-700 transition-colors"
        >
          کلیک کنید
        </a>
      </div>
    </div>
  </div>
</template>
