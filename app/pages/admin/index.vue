<script setup>
import { ref, onMounted } from 'vue'
import {
  FilePenLine,
  Gauge,
  Tags,
  MessageSquare,
  AlertTriangle,
  Loader2, // آیکون برای حالت لودینگ
  LayoutDashboard, // آیکون اصلی داشبورد
} from 'lucide-vue-next'
// 🔑 فرض می‌کنیم useAuth() یک آبجکت برمی‌گرداند که شامل token (به صورت ref) است.
const { isAuthenticated } = useAuth() 
import axios from 'axios'

// --- داده‌های واکنش‌پذیر ---
const stats = ref({
  totalGames: 0,
  publishedGames: 0,
  totalCategories: 0,
  totalComments: 0,
  pendingComments: 0,
})

const isLoading = ref(true)
const errorMessage = ref(null)

// 🔑 [تغییر کلیدی]: دریافت مستقیم متغیر واکنشی (ref) توکن
const { token } = useAuth() 

definePageMeta({
  layout: 'admin' ,
  middleware: 'auth'
});

// --- تعریف آرایه برای نمایش کارت‌های آمار ---
const statCards = ref([
  { title: 'کل پست‌ها', value: 0, icon: FilePenLine, color: 'bg-indigo-600' },
  { title: 'پست‌های منتشر شده', value: 0, icon: Gauge, color: 'bg-green-600' },
  { title: 'تعداد دسته‌بندی‌ها', value: 0, icon: Tags, color: 'bg-yellow-600' },
  { title: 'کل دیدگاه‌ها', value: 0, icon: MessageSquare, color: 'bg-sky-600' },
  { title: 'دیدگاه در انتظار', value: 0, icon: AlertTriangle, color: 'bg-red-600' },
])

// --- تابع واکشی آمار از بک‌اند ---
async function fetchStats() {
  isLoading.value = true
  errorMessage.value = null
  
  if (!token.value) {
      errorMessage.value = 'خطا در احراز هویت: توکن یافت نشد. لطفاً دوباره وارد شوید.'
      isLoading.value = false
      return
  }

  try {
    // 🔑 [منطق تصحیح شده]: ساخت Header با استفاده از token.value
    const response = await axios.get('https://gamefull.ir/api/admin/dashboard/stats', {
      headers: {
        Authorization: `Bearer ${token.value}`, // 🔑 فراخوانی صحیح مقدار توکن
      },
    })

    // به‌روزرسانی آبجکت stats
    stats.value = response.data
    
    // به‌روزرسانی آرایه کارت‌ها با داده‌های جدید
    statCards.value = [
        { title: 'کل پست‌ها', value: stats.value.totalGames, icon: FilePenLine, color: 'bg-indigo-600' },
        { title: 'پست‌های منتشر شده', value: stats.value.publishedGames, icon: Gauge, color: 'bg-green-600' },
        { title: 'تعداد دسته‌بندی‌ها', value: stats.value.totalCategories, icon: Tags, color: 'bg-yellow-600' },
        { title: 'کل دیدگاه‌ها', value: stats.value.totalComments, icon: MessageSquare, color: 'bg-sky-600' },
        { title: 'دیدگاه در انتظار', value: stats.value.pendingComments, icon: AlertTriangle, color: 'bg-red-600' },
    ]

  } catch (error) {
    console.error('Error fetching dashboard stats:', error)
    // نمایش پیام خطای مناسب برای کاربر
    errorMessage.value = 'خطا در واکشی آمار: ' + (error.response?.data?.message || 'مشکل ارتباط با سرور')
  } finally {
    isLoading.value = false
  }
}

// --- فراخوانی تابع هنگام بارگذاری کامپوننت ---
onMounted(() => {
  fetchStats()
})
</script>

<template>
  <div>
    <h1 class="text-3xl font-bold text-zinc-100 mb-2">سلام، خوش آمدید!</h1>
    <h2 class="text-lg font-medium mb-8 text-zinc-400">
      در این بخش، خلاصه آمار وب‌سایت شما نمایش داده می‌شود.
    </h2>

    <div v-if="isLoading" class="flex items-center justify-center h-48 bg-zinc-900 rounded-xl border border-zinc-800">
      <Loader2 class="w-8 h-8 text-indigo-400 animate-spin mr-2" />
      <span class="text-zinc-400">در حال بارگذاری آمار کلی...</span>
    </div>

    <div v-else-if="errorMessage" class="p-6 bg-red-900/40 border border-red-700 text-red-300 rounded-xl">
      <p class="font-semibold mb-2">⚠️ خطا در بارگذاری داده‌ها:</p>
      <p class="text-sm">{{ errorMessage }}</p>
      <button @click="fetchStats" class="mt-4 px-4 py-2 bg-red-700 hover:bg-red-600 rounded text-white transition-colors text-sm">
        تلاش مجدد
      </button>
    </div>

    <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
      <div 
        v-for="card in statCards" 
        :key="card.title" 
        class="bg-zinc-900 rounded-xl shadow-lg p-5 flex items-center justify-between transition-transform hover:scale-[1.02] duration-300 border border-zinc-800 cursor-pointer"
      >
        <div>
          <p class="text-zinc-400 text-sm mb-1 font-medium">{{ card.title }}</p>
          <p class="text-white text-3xl font-extrabold">{{ card.value }}</p>
        </div>
        <div :class="[card.color, 'p-3 rounded-full text-white shadow-xl shadow-zinc-950/50']">
          <component :is="card.icon" class="w-6 h-6" />
        </div>
      </div>
    </div>
    
    <div class="mt-8 p-6 rounded-xl shadow-md bg-zinc-900 border border-zinc-800 flex items-center gap-4">
      <LayoutDashboard class="w-6 h-6 text-indigo-400 flex-shrink-0" />
      <div>
        <p class="text-zinc-200 font-semibold">داشبورد شما فعال است</p>
        <p class="text-zinc-400 mt-1 text-sm">برای مدیریت محتوا، از آیتم‌های موجود در نوار کناری (سمت چپ) استفاده کنید.</p>
      </div>
    </div>

  </div>
</template>

<style scoped>
/* استایل‌های سفارشی می‌توانید در اینجا اضافه کنید */
</style>