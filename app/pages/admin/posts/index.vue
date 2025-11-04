<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from '#app'
import { navigateTo } from '#imports'
// 🔑 [جدید] آیکون Search اضافه شد
import { Plus, Trash2, Edit, Loader2, Search } from 'lucide-vue-next'

const { $axios } = useNuxtApp() 
const { token, isAuthenticated } = useAuth() 

definePageMeta({
  layout: 'admin' ,
  middleware: 'auth'
});

const router = useRouter()
const posts = ref([])
const isLoading = ref(false)
const error = ref(null)

const config = useRuntimeConfig()
// 🔑 [اصلاح] API_URL از config خوانده می‌شود
const API_URL = config.public.baseURL || 'https://gamefull.ir';

// -------------------------------------------------------------------------
// 🔑 [جدید] وضعیت‌های جستجو و تب
// -------------------------------------------------------------------------
const searchQuery = ref('')
const activeTab = ref('download') // پیش‌فرض روی دانلودی

// -------------------------------------------------------------------------
// 🔑 تابع واکشی داده (فقط در سمت کلاینت فراخوانی می شود)
// -------------------------------------------------------------------------
const fetchPosts = async () => {
  if (process.server) return; 

  isLoading.value = true
  error.value = null
  
  if (!isAuthenticated.value) {
     navigateTo('/auth/login', { external: true });
     return;
  }

  try {
    // 🔑 این API باید is_download_post و is_published را برگرداند
    const response = await $axios.get(`/api/games`, {
      headers: { Authorization: `Bearer ${token.value}` },
    })
    
    posts.value = response.data
  } catch (err) {
    console.error('Error fetching posts:', err)
    error.value = err.response?.data?.message || 'خطا در بارگذاری لیست بازی‌ها. (توکن نامعتبر)'
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
    fetchPosts();
});

// -------------------------------------------------------------------------
// 🔑 [جدید] فیلترهای computed
// -------------------------------------------------------------------------

const filteredPosts = computed(() => {
  let items = posts.value;

  // ۱. فیلتر بر اساس تب فعال
  if (activeTab.value === 'download') {
    items = items.filter(post => post.is_download_post === true);
  } else if (activeTab.value === 'blog') {
    items = items.filter(post => post.is_download_post === false);
  }
  // 'all' نیازی به فیلتر ندارد

  // ۲. فیلتر بر اساس جستجو
  if (searchQuery.value.trim() !== '') {
    const query = searchQuery.value.toLowerCase().trim();
    items = items.filter(post => 
      (post.title && post.title.toLowerCase().includes(query)) ||
      (post.slug && post.slug.toLowerCase().includes(query))
    );
  }

  return items;
});

// 🔑 [جدید] شمارنده برای تب‌ها
const tabCounts = computed(() => {
  return {
    all: posts.value.length,
    download: posts.value.filter(p => p.is_download_post === true).length,
    blog: posts.value.filter(p => p.is_download_post === false).length
  };
});


// 🔑 [اصلاح Nuxt]: تابع هدایت به صفحه ویرایش
const editPost = (id) => {
  navigateTo(`/admin/posts/edit/${id}`) // external: false پیش‌فرض است
}

// 🔑 [اصلاح Nuxt]: تابع حذف پست
const deletePost = async (id) => {
  if (!confirm('آیا مطمئنید که می‌خواهید این بازی را حذف کنید؟ این عمل غیرقابل بازگشت است.')) {
    return
  }
  
  try {
    await $axios.delete(`${API_URL}/api/admin/games/${id}`, {
      headers: { Authorization: `Bearer ${token.value}` },
    })
    fetchPosts(); // رفرش لیست بعد از حذف
  } catch (err) {
    console.error('Delete Post Error:', err)
    error.value = err.response?.data?.message || 'خطا در حذف. ممکن است بازی‌هایی به آن متصل باشند.'
  }
}

</script>

<template>
  <div class="p-4">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-3xl font-bold">مدیریت پست‌ها</h1>
      <button
        @click="navigateTo('/admin/add-post')"
        class="flex items-center gap-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-medium text-sm"
      >
        <Plus class="w-4 h-4 ml-1" />
        افزودن پست جدید
      </button>
    </div>

    <div class="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
      <div class="relative w-full md:w-1/3">
        <input 
          type="text"
          v-model="searchQuery"
          placeholder="جستجو در عنوان یا نامک..."
          class="w-full py-2.5 pr-10 pl-4 bg-zinc-900 outline-none rounded-xl text-sm border border-zinc-700 focus:border-red-500 transition-colors"
        />
        <Search class="w-4 h-4 text-zinc-500 absolute top-1/2 right-3 -translate-y-1/2" />
      </div>
      
      <div class="bg-zinc-800/60 backdrop-blur-sm rounded-xl p-1.5 flex gap-2">
        <button
          @click="activeTab = 'all'"
          :class="[
            'px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-300',
            activeTab === 'all' 
              ? 'bg-zinc-700 text-white' 
              : 'text-zinc-400 hover:text-white'
          ]"
        >
          همه ({{ tabCounts.all }})
        </button>
        <button
          @click="activeTab = 'download'"
          :class="[
            'px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-300',
            activeTab === 'download' 
              ? 'bg-red-600 text-white' 
              : 'text-zinc-400 hover:text-white'
          ]"
        >
          دانلودی ({{ tabCounts.download }})
        </button>
        <button
          @click="activeTab = 'blog'"
          :class="[
            'px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-300',
            activeTab === 'blog' 
              ? 'bg-blue-600 text-white' 
              : 'text-zinc-400 hover:text-white'
          ]"
        >
          وبلاگ ({{ tabCounts.blog }})
        </button>
      </div>
    </div>
    <div v-if="error" class="bg-red-900/50 text-red-400 p-4 rounded-lg mb-4">{{ error }}</div>

    <div class="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
      <div v-if="isLoading" class="text-center py-8 text-zinc-400">
        <Loader2 class="w-6 h-6 animate-spin mx-auto mb-2" />
        در حال بارگذاری لیست...
      </div>
      <div v-else-if="filteredPosts.length === 0" class="text-center py-8 text-zinc-400">
        <span v-if="searchQuery.trim() !== ''">
          هیچ پستی با عبارت جستجوی '{{ searchQuery }}' یافت نشد.
        </span>
        <span v-else>
          هنوز هیچ پستی در تب '{{ activeTab }}' ثبت نشده است.
        </span>
      </div>

      <table v-else class="min-w-full divide-y divide-zinc-800">
        <thead class="bg-zinc-800/50">
          <tr>
            <th
              class="px-6 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider"
            >
              عنوان
            </th>
            <th
              class="px-6 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider"
            >
              نوع پست
            </th>
            <th
              class="px-6 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider"
            >
              وضعیت
            </th>
            <th
              class="px-6 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider"
            >
              تاریخ انتشار
            </th>
            <th
              class="px-6 py-3 text-center text-xs font-medium text-zinc-400 uppercase tracking-wider"
            >
              عملیات
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-800">
          <tr v-for="post in filteredPosts" :key="post.id">
            <td class="px-6 py-4 text-sm font-medium text-zinc-200">{{ post.title }}</td>
            
            <td class="px-6 py-4 whitespace-nowrap text-sm">
              <span v-if="post.is_download_post" class="text-red-400 font-medium">
                دانلودی
              </span>
              <span v-else class="text-blue-400 font-medium">
                وبلاگ
              </span>
            </td>
            
            <td class="px-6 py-4 whitespace-nowrap text-sm">
              <span v-if="post.is_published" class="text-green-400">
                منتشر شده
              </span>
              <span v-else class="text-yellow-400">
                پیش‌نویس
              </span>
            </td>
            
            <td class="px-6 py-4 text-sm text-zinc-400">
              {{ new Date(post.created_at).toLocaleDateString('fa-IR') }}
            </td>
            <td
              class="px-6 py-4 whitespace-nowrap text-center text-sm font-medium flex justify-center space-x-reverse space-x-2"
            >
              <button
                @click="editPost(post.id)"
                class="text-blue-500 hover:text-blue-700 transition-colors p-1"
                title="ویرایش"
              >
                <Edit class="w-5 h-5" />
              </button>
              <button
                @click="deletePost(post.id)"
                class="text-red-500 hover:text-red-700 transition-colors p-1"
                title="حذف"
              >
                <Trash2 class="w-5 h-5" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
/* کدهای استایل قبلی شما */
table {
  border-collapse: separate;
  border-spacing: 0;
}
thead th {
  border-top: 1px solid #3f3f46;
  border-bottom: 1px solid #3f3f46;
}
</style>