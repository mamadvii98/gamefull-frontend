<script setup>
import { computed } from 'vue'
import { Calendar } from 'lucide-vue-next'

const props = defineProps({
  post: {
    type: Object,
    required: true
  }
})

// تابع برای ساختن خلاصه (snippet) و پاکسازی تگ‌های HTML
const snippet = computed(() => {
  if (!props.post.content) return ''
  let text = props.post.content.replace(/<[^>]+>/g, ''); // حذف HTML
  if (text.length > 100) {
    return text.substring(0, 100) + '...' // برش در 100 کاراکتر
  }
  return text
})

// فرمت کردن تاریخ به شمسی
const formattedDate = computed(() => {
  return new Date(props.post.created_at).toLocaleDateString('fa-IR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
})
</script>

<template>
  <article class="bg-gradient-to-br from-zinc-900/50 to-zinc-900/30 rounded-3xl overflow-hidden shadow-lg transition-all duration-300 group border border-zinc-800/50 backdrop-blur-sm hover:shadow-red-500/10 hover:-translate-y-1">
    <nuxt-link :to="`/game/${post.slug}`">
      <img :src="post.cover_image_url" :alt="post.title" class="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-105">
    </nuxt-link>
    
    <div class="p-5">
      <div class="flex justify-between items-center mb-3">
        <span v-if="post.category_name" class="text-xs font-semibold bg-red-600/20 text-red-400 px-3 py-1 rounded-full">
          {{ post.category_name }}
        </span>
        <span class="flex items-center gap-1.5 text-xs text-zinc-400">
          <Calendar class="w-4 h-4" />
          {{ formattedDate }}
        </span>
      </div>
      
      <h3 class="text-lg font-bold text-zinc-100 mb-2 truncate">
        <nuxt-link :to="`/game/${post.slug}`" class="hover:text-red-500 transition-colors">
          {{ post.title }}
        </nuxt-link>
      </h3>
      
      <p class="text-sm text-zinc-300 leading-relaxed">
        {{ snippet }}
      </p>
    </div>
  </article>
</template>