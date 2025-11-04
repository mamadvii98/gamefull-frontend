<template>
  <div class="min-h-screen text-zinc-200 p-5 lg:p-0 lg:pt-5 pt-5">
    <h1 class="text-3xl text-center text-zinc-100 mb-5 pb-3">
      تمامی بازی‌ ها
    </h1>

    <div v-if="isLoading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      <div v-for="n in postsPerPage" :key="n" class="bg-zinc-800 p-4 rounded-xl shadow-lg h-72 animate-pulse">
        <div class="w-full h-32 bg-zinc-700 rounded-lg mb-3"></div>
        <div class="h-6 bg-zinc-700 rounded w-3/4 mb-2"></div>
        <div class="h-4 bg-zinc-700 rounded w-full"></div>
      </div>
    </div>

    <div v-else-if="error" class="text-center text-red-500 p-10 bg-zinc-800 rounded-xl">
      <p>خطا در بارگذاری بازی‌ها: {{ error }}</p>
      <p class="text-zinc-400 mt-2">لطفاً اتصال اینترنت خود را بررسی کنید یا بعداً تلاش کنید.</p>
    </div>

    <div v-else-if="posts.length === 0" class="text-center text-zinc-400 p-10 bg-zinc-800 rounded-xl">
      <p>هیچ بازی‌ای در این صفحه یافت نشد.</p>
    </div>

    <div v-else>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <GameCard 
          v-for="post in posts" 
          :key="post.slug" 
          :post="post" 
        />
      </div>

      <!-- کامپوننت صفحه‌بندی (Pagination) -->
      <!-- نکته: در API صفحه اصلی ممکن است فیلترها و منطق صفحه‌بندی متفاوتی وجود داشته باشد. این بخش بر اساس ساختار قبلی حفظ شده است. -->
      <div v-if="currentPage > 1 || hasNextPage" class="flex justify-center items-center gap-3 mt-12 mb-20">
        <button
          @click="changePage(currentPage - 1)"
          :disabled="currentPage === 1"
          class="p-2 rounded-full transition-colors disabled:opacity-50"
          :class="currentPage === 1 ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'"
        >
          <ChevronRight class="w-5 h-5" />
        </button>

        <div class="flex items-center gap-2 text-zinc-300">
            <button
                v-if="currentPage > 1"
                @click="changePage(currentPage - 1)"
                class="w-10 h-10 rounded-full font-semibold transition-all duration-300 bg-zinc-800 hover:bg-zinc-700"
            >
                {{ currentPage - 1 }}
            </button>
            
            <button
                class="w-10 h-10 rounded-full font-semibold bg-[#ed1c24] text-white shadow-lg cursor-default"
            >
                {{ currentPage }}
            </button>

            <button
                v-if="hasNextPage"
                @click="changePage(currentPage + 1)"
                class="w-10 h-10 rounded-full font-semibold transition-all duration-300 bg-zinc-800 hover:bg-zinc-700"
            >
                {{ currentPage + 1 }}
            </button>

        </div>

        <button
          @click="changePage(currentPage + 1)"
          :disabled="!hasNextPage"
          class="p-2 rounded-full transition-colors disabled:opacity-50"
          :class="!hasNextPage ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'"
        >
          <ChevronLeft class="w-5 h-5" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import axios from 'axios'
import { ChevronRight, ChevronLeft } from 'lucide-vue-next'
import GameCard from '~/components/GameCard.vue' 

// 🔑 [تغییر کلیدی] آدرس API به آدرس جدید (https://gamefull.ir/api/home) تغییر یافت
const API_ENDPOINT = 'https://gamefull.ir/api/home'
const BASE_UPLOAD_URL = 'https://gamefull.ir' 
const route = useRoute()
const router = useRouter()

// --- State for Data Fetching ---
const posts = ref([])
const isLoading = ref(true)
const error = ref(null)
const postsPerPage = 12 // تعداد نمایش در هر صفحه (ممکن است با منطق API اصلی همخوانی نداشته باشد)

// --- State for Pagination ---
const currentPage = ref(parseInt(route.query.page) || 1)
const hasNextPage = ref(true) 


// --- Data Transformation Helper ---
// 🔑 [تغییر کلیدی] تابع برای استخراج تمام پست‌ها، تنها از آرایه 'posts' در ساختار API جدید
function transformPostData(apiResponse) {
    let allPosts = []
    
    // در ساختار جدید، پست‌های اصلی در آرایه 'posts' قرار دارند.
    const postLists = [
        apiResponse.posts,
        // همچنین برای اطمینان از نمایش حداکثری محتوا، پست‌های بخش 'featured' و 'gamingGallery' را نیز اضافه می‌کنیم، اما تکراری‌ها را حذف می‌کنیم.
        apiResponse.featured,
        apiResponse.gamingGallery,
    ].filter(list => Array.isArray(list))
    
    // ترکیب همه پست‌ها در یک آرایه واحد و حذف تکراری‌ها
    postLists.forEach(list => {
        list.forEach(p => {
            // جلوگیری از تکرار پست‌ها بر اساس slug
            if (p.slug && !allPosts.some(existingP => existingP.slug === p.slug)) {
                allPosts.push({
                    slug: p.slug,
                    title: p.title,
                    // فرض می‌کنیم فیلد تصویر همچنان cover_image_url است
                    thumbnail: BASE_UPLOAD_URL + p.cover_image_url, 
                    // فیلد category_title/category.name در نمونه JSON نبود، از 'بازی' به عنوان پیش‌فرض استفاده می‌کنیم
                    categoryName: p.category_title || p.category?.name || 'بازی', 
                    date: p.created_at ? new Date(p.created_at).toLocaleDateString('fa-IR') : 'نامشخص', 
                    // 🔑 استفاده مستقیم از فیلدهای view_count و like_count
                    views: p.view_count || 0, 
                    likes: p.like_count || 0, 
                })
            }
        })
    })

    // در این صفحه ما لیست آرشیو را می‌سازیم، پس فقط لیست کامل را برمی‌گردانیم
    return allPosts
}

// --- Data Fetching Function ---
async function fetchPosts(page) {
    isLoading.value = true
    error.value = null
    posts.value = [] 

    // در API صفحه اصلی معمولا منطق limit/offset وجود ندارد.
    // ما صفحه بندی را به صورت دستی روی داده‌های دریافتی اعمال می‌کنیم.
    try {
        // بدون پارامتر limit و offset برای API صفحه اصلی
        const response = await axios.get(API_ENDPOINT)
        
        const apiResponse = response.data 

        if (apiResponse) {
            // 1. استخراج و تبدیل کل پست‌ها
            const allExtractedPosts = transformPostData(apiResponse)
            
            // 2. اعمال منطق صفحه‌بندی روی پست‌های استخراج شده
            const totalPosts = allExtractedPosts.length
            const startIndex = (page - 1) * postsPerPage
            const endIndex = startIndex + postsPerPage
            
            posts.value = allExtractedPosts.slice(startIndex, endIndex)
            
            // 3. تنظیم hasNextPage
            hasNextPage.value = endIndex < totalPosts
            
            if (posts.value.length === 0 && totalPosts > 0 && page > 1) {
                // اگر صفحه خالی بود اما پست داشتیم، به صفحه آخر برگرد
                const lastPage = Math.ceil(totalPosts / postsPerPage)
                changePage(lastPage)
            }


        } else {
            throw new Error("ساختار داده دریافتی از API نامعتبر است.")
        }

    } catch (err) {
        console.error("Fetching homepage games failed:", err)
        // ممکن است خطا به دلیل عدم وجود API/home باشد.
        error.value = 'مشکل در ارتباط با API: ' + (err.response?.statusText || err.message || 'لطفاً مطمئن شوید آدرس API صفحه اصلی (home) صحیح است.')
        posts.value = []
    } finally {
        isLoading.value = false
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }
}

// --- Pagination Control Function ---
function changePage(page) {
    // محدودیت: باید صفحه اول یا صفحات بعدی که hasNextPage برای آن true است، باشد.
    if (page >= 1 && (page === currentPage.value + 1 ? hasNextPage.value : true) && page !== currentPage.value) {
        currentPage.value = page
        
        router.push({ path: route.path, query: { page: page } })
    } else if (page === 1) {
        currentPage.value = 1
        router.push({ path: route.path, query: {} }) // حذف پارامتر صفحه از URL
    }
}

// --- Watcher for Route Changes ---
watch(() => route.query.page, (newPage) => {
    const newPageNum = parseInt(newPage) || 1
    
    // نیازی به بررسی hasNextPage در اینجا نیست، چون fetchPosts آن را تصحیح می‌کند.
    
    if (newPageNum !== currentPage.value) {
        currentPage.value = newPageNum
    }
    
    if (newPageNum >= 1) {
        fetchPosts(newPageNum)
    }
}, { immediate: true }) 

// --- SEO Head Configuration for this page ---
useHead({
    title: 'تمامی بازی‌ها و آرشیو کامل',
    meta: [
        { name: 'description', content: 'آرشیو کامل تمامی بازی‌های کرکی، آنلاین، آفلاین و مود شده.' }
    ],
})
</script>