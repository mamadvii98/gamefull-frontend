<template>
  <div class="min-h-screen text-zinc-200 max-w-7xl mx-auto px-5 lg:px-0 py-8">
    <div v-if="loading" class="text-center py-20">
      <h1 class="text-3xl font-bold mb-4 text-red-500">در حال بارگذاری...</h1>
      <p class="text-zinc-400">در حال واکشی بازی‌های دسته‌بندی "{{ categoryName }}"</p>
      <svg class="animate-spin h-8 w-8 text-red-500 mx-auto mt-6" viewBox="0 0 24 24">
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
    </div>

    <div v-else>
      <h1 class="mb-8 flex items-center gap-2">
        <span class="flex gap-2 text-xl">
          <Tags class="w-6 h-6 mt-0.5 text-zinc-200" />
          دسته‌ بندی :
        </span>
        <span class="text-red-500 text-xl pt-0.5">{{ categoryName }}</span>
      </h1>

      <div
        v-if="posts.length === 0"
        class="text-center py-10 bg-[#1f1f22] rounded-xl border border-zinc-700"
      >
        <ListX class="w-10 h-10 text-zinc-500 mx-auto mb-3" />
        <p class="text-xl text-zinc-400">متأسفانه، پستی در این دسته‌بندی یافت نشد.</p>
        <p class="text-sm text-zinc-500 mt-2">به زودی محتوای جدید اضافه خواهد شد.</p>
      </div>

      <div v-else class="space-y-8">
        <div class="flex items-center justify-between mb-4">
          <div class="text-lg text-gray-400">
            نمایش {{ posts.length }} از {{ pagination.totalPosts }} بازی در این دسته‌بندی
          </div>
        </div>

        <div class="grid grid-cols-2 gap-5">
          <article
            v-for="post in posts"
            :key="post.id"
            class="bg-[#151518] rounded-2xl overflow-hidden cursor-pointer transition-all duration-500 group"
          >
            <router-link :to="`/game/${post.slug}`">
              <div class="overflow-hidden relative">
                <img
                  :src="post.cover_image_url"
                  :alt="post.title"
                  class="w-full object-top h-64 object-cover rounded-2xl"
                />
                <div
                  class="w-full h-full rounded-2xl bg-black/40 group-hover:bg-black/20 absolute top-0"
                ></div>
              </div>
            </router-link>
            <div class="h-40 relative">
              <router-link
                :to="`/game/${post.slug}`"
                class="block px-5 pt-5 text-xl font-bold mb-3 group-hover:text-red-500 transition-colors duration-300"
              >
                {{ post.title }}
              </router-link>
              <p class="text-gray-400 px-5 text-sm leading-relaxed line-clamp-2 mb-4">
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
                    <Heart class="w-5 h-5" /> {{ post.like_count || 0 }} لایک
                  </span>
                  <span class="flex items-center gap-1.5">
                    <Calendar class="w-4.5 h-4.5" /> {{ formatDate(post.created_at) }}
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
              <svg
                class="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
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
              در حال بارگذاری...
            </span>
            <span v-else class="flex items-center">
              نمایش بازی‌های بیشتر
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

        <div v-else-if="posts.length > 0" class="text-center py-5 mt-5">
          <div class="text-gray-400 text-md">🎉 به انتهای لیست رسیدید!</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Eye, Heart, Calendar, Tags, ListX } from 'lucide-vue-next'

// فرض می‌کنیم props.slug از روتر به کامپوننت ارسال می‌شود
const props = defineProps({
  slug: {
    type: String,
    required: true,
  },
})

const route = useRoute()

// --- داده‌های واکنشی ---
const posts = ref([])
const categoryName = ref(props.slug) // نام دسته‌بندی که نمایش می‌دهیم (اولیه: slug)
const loading = ref(true)
const loadingMore = ref(false)
const pagination = ref({ page: 1, hasNext: false, totalPosts: 0 })

// --- توابع کمکی ---
function cleanText(html) {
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
async function fetchCategoryPosts(slug, page = 1) {
  // برای لودینگ اولیه
  if (page === 1) {
    loading.value = true
  } else {
    loadingMore.value = true
  }

  try {
    const res = await fetch(`/api/category/${slug}?page=${page}&limit=10`)
    const data = await res.json()

    if (res.ok) {
      if (page === 1) {
        posts.value = data.posts || []
      } else {
        posts.value.push(...(data.posts || []))
      }

      let finalCategoryName

      if (data.categoryName) {
        finalCategoryName = data.categoryName
      } else {
        // Fallback: تبدیل slug به نام نمایشی (مثلا adventure به Adventure)
        finalCategoryName = slug.charAt(0).toUpperCase() + slug.slice(1)
      }

      categoryName.value = finalCategoryName

      // 🔑 [اصلاح شد] ست کردن مستقیم document.title
      document.title = `دسته بندی ${categoryName.value} - گیم فول`

      // به‌روزرسانی صفحه‌بندی
      pagination.value = {
        page: data.pagination?.currentPage || page,
        hasNext: data.pagination?.hasNext || false,
        totalPosts: data.pagination?.totalPosts || posts.value.length,
      }
    } else {
      console.error('Error fetching category:', data.message)
      posts.value = []
      categoryName.value = 'یافت نشد'
      document.title = `دسته‌بندی یافت نشد - گیم فول`
    }
  } catch (err) {
    console.error('خطا در واکشی داده‌ها:', err)
    posts.value = []
    categoryName.value = 'خطای شبکه'
    document.title = `خطای شبکه - گیم فول`
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

// بارگذاری بیشتر
async function loadMore() {
  if (pagination.value.hasNext && !loadingMore.value) {
    await fetchCategoryPosts(props.slug, pagination.value.page + 1)
  }
}

// --- مدیریت تغییر Slug (وقتی کاربر بین دسته‌بندی‌ها حرکت می‌کند) ---
watch(
  () => props.slug,
  (newSlug) => {
    // ریست کردن داده‌ها و واکشی مجدد با slug جدید
    posts.value = []
    categoryName.value = newSlug
    pagination.value = { page: 1, hasNext: false, totalPosts: 0 }
    fetchCategoryPosts(newSlug)
  },
  { immediate: true }, // برای اولین بار که کامپوننت نصب می‌شود
)

// --- چرخه حیات ---
onMounted(() => {
  // این بخش لازم نیست، زیرا watcher با { immediate: true } کار می‌کند.
})
</script>

<style scoped>
/* کدهای استایل HomeView را در اینجا کپی کنید (برای حفظ line-clamp و CSS های دیگر) */
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
