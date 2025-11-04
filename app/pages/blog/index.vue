<script setup>
import { ref, onMounted } from 'vue'
// 🔑 [Nuxt Fix]: ایمپورت‌های Nuxt
import { useRuntimeConfig, useHead, useNuxtApp } from '#app'
// 🔑 [تغییر] ایمپورت آیکون‌ها بر اساس استایل جدید
import { Eye, Heart, Calendar, ListX, Loader2, FileText } from 'lucide-vue-next'

const { $axios } = useNuxtApp()
const config = useRuntimeConfig()
const API_URL = config.public.baseURL || 'https://gamefull.ir'

// --- داده‌های واکنشی ---
const posts = ref([])
const loading = ref(true) // لودینگ اولیه صفحه
const loadingMore = ref(false) // لودینگ دکمه "بارگذاری بیشتر"
const pagination = ref({ page: 1, hasNext: false, totalPosts: 0 })

// --- تنظیمات Head (SEO) ---
useHead({
  title: 'وبلاگ و اخبار - گیم فول',
  meta: [
    { name: 'description', content: 'آخرین اخبار و مقالات دنیای بازی.' }
  ]
})

// --- توابع کمکی (کپی شده از استایل مورد نظر شما) ---
function cleanText(html) {
  if (process.server) return '' // جلوگیری از خطای SSR
  if (!html) return ''
  const div = document.createElement('div')
  div.innerHTML = html
  return div.textContent || div.innerText || ''
}

function formatDate(dateString) {
  if (!dateString) return ''
  const date = new Date(dateString)
  const options = { year: 'numeric', month: 'long', day: 'numeric' }
  return date.toLocaleDateString('fa-IR', options)
}

// --- واکشی داده‌ها ---
async function fetchBlogPosts(page = 1) {
  if (page === 1) {
    loading.value = true
  } else {
    loadingMore.value = true
  }

  try {
    // 🔑 [تغییر] فراخوانی API وبلاگ
    const { data } = await $axios.get(`${API_URL}/api/blog?page=${page}&limit=10`)

    if (page === 1) {
      posts.value = data.posts || []
    } else {
      posts.value.push(...(data.posts || []))
    }
    
    pagination.value = {
      page: data.pagination?.currentPage || page,
      hasNext: data.pagination?.hasNext || false,
      totalPosts: data.pagination?.totalPosts || posts.value.length,
    }
  } catch (err) {
    console.error('خطا در واکشی پست‌های وبلاگ:', err)
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

// --- بارگذاری بیشتر ---
async function loadMore() {
  if (pagination.value.hasNext && !loadingMore.value) {
    await fetchBlogPosts(pagination.value.page + 1)
  }
}

// --- چرخه حیات ---
onMounted(() => {
  fetchBlogPosts(1) // واکشی اولیه
})
</script>

<template>
  <div class="min-h-screen text-zinc-200 max-w-7xl mx-auto px-5 lg:px-0 py-8">
    
    <div v-if="loading && posts.length === 0" class="text-center py-20">
      <Loader2 class="w-12 h-12 animate-spin mx-auto text-red-500" />
      <p class="mt-4 text-zinc-400 text-lg">در حال بارگذاری مطالب وبلاگ...</p>
    </div>

    <div v-else>
      <h1 class="mb-8 flex items-center gap-2">
        <span class="flex gap-2 text-xl text-center">
          <FileText class="w-6 h-6 mt-0.5 text-zinc-200" />
          وبلاگ و اخبار
        </span>
      </h1>

      <div
        v-if="posts.length === 0"
        class="text-center py-5 bg-[#1f1f22] rounded-xl border border-zinc-700"
      >
        <ListX class="w-10 h-10 text-zinc-500 mx-auto mb-3" />
        <p class="text-xl text-zinc-400">پست وبلاگی یافت نشد.</p>
        <p class="text-sm text-zinc-500 mt-2">به زودی مقالات جدید اضافه خواهد شد.</p>
      </div>

      <div v-else class="space-y-0">
        <div class="flex items-center justify-between mb-3">
          <div class="lg:text-lg text-md text-gray-400">
            نمایش {{ posts.length }} از {{ pagination.totalPosts }} مقاله
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
          <article
            v-for="post in posts"
            :key="post.id"
            class="bg-[#151518] rounded-2xl overflow-hidden cursor-pointer transition-all duration-500 group"
          >
            <nuxt-link :to="`/game/${post.slug}`">
              <div class="overflow-hidden relative">
                <img
                  :src="post.cover_image_url"
                  :alt="post.title"
                  class="w-full object-top lg:h-48 h-40 object-cover rounded-2xl"
                />
                <div
                  class="w-full h-full rounded-2xl bg-black/40 group-hover:bg-black/20 absolute top-0"
                ></div>
              </div>
            </nuxt-link>
            <div class="h-40 relative">
              <nuxt-link
                :to="`/game/${post.slug}`"
                class="block px-5 pt-5 lg:text-lg text-md mb-3 group-hover:text-red-500 transition-colors duration-300 truncate"
              >
                {{ post.title }}
              </nuxt-link>
              <p class="text-gray-400 px-5 lg:text-sm text-xs leading-relaxed line-clamp-2 mb-4">
                {{ cleanText(post.content) }}
              </p>
              <div
                class="flex items-center absolute bottom-4 justify-between text-sm text-gray-500"
              >
                <div class="flex items-center gap-3 space-x-reverse pr-5">
                  <span class="flex items-center gap-1.5">
                    <Eye class="w-5 h-5 mt-0.5" /> {{ post.view_count || 0 }} بازدید
                  </span>
                  <span class="flex items-center gap-1.5">
                    <Heart class="w-[18px] h-[18px]" /> {{ post.like_count || 0 }} لایک
                  </span>
                  <span class="flex items-center gap-1.5">
                    <Calendar class="w-4 h-4" /> {{ formatDate(post.created_at) }}
                  </span>
                </div>
              </div>
            </div>
          </article>
        </div>

        <div v-if="pagination.hasNext" class="text-center py-5">
          <button
            @click="loadMore"
            :disabled="loadingMore"
            class="px-8 py-3 bg-zinc-800 hover:bg-zinc-700 rounded-xl font-medium transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed flex items-center mx-auto"
          >
            <span v-if="loadingMore" class="flex items-center">
              <Loader2 class="w-5 h-5 mr-2 animate-spin" />
              در حال بارگذاری ...
            </span>
            <span v-else class="flex items-center">
              نمایش مقالات بیشتر
              <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </span>
          </button>
        </div>

        <div v-else-if="posts.length > 0" class="text-center py-5 pt-10">
          <div class="text-gray-400 text-md">🎉 به انتهای وبلاگ رسیدید!</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 🔑 استایل‌های کپی شده از فایل شما */
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>