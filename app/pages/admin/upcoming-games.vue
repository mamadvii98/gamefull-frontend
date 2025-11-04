<script setup>
import { ref, onMounted, computed } from 'vue'
import axios from 'axios'
import {
  Plus,
  Trash2,
  Edit,
  Loader2,
  PanelRight,
  X,
  Image as ImageIcon,
} from 'lucide-vue-next'

// --- Auth Setup ---
const { token , isAuthenticated } = useAuth() // 🔑 دریافت توکن JWT
 const API_URL = 'https://gamefull.ir'
 
definePageMeta({
  layout: 'admin' ,
  middleware: 'auth'
});

// --- Reactive Data ---
const games = ref([])
const loading = ref(true)
const isModalOpen = ref(false)
const isSubmitting = ref(false)
const currentEditGame = ref(null) 
const formError = ref(null)

// فرم محلی برای اتصال v-model
const form = ref({
  title: '',
  // 🔑 [حذف شد]: slug
  platforms: '', // ورودی رشته‌ای که به آرایه تبدیل می‌شود
  release_date: '',
  is_active: true,
  coverImage: null,
  coverImageUrl: '',
})

// پلتفرم‌های موجود برای استفاده در لیست:
const availablePlatforms = ['PC', 'PS5', 'PS4', 'Xbox Series X/S', 'Xbox One', 'Android', 'iOS', 'Switch']

// --- Computed Properties ---

// 🔑 Computed Property برای تنظیم هدر احراز هویت (برای تمام درخواست‌های ادمین)
const authHeaders = computed(() => {
  return {
    Authorization: token.value ? `Bearer ${token.value}` : '',
  }
})

// 🔑 تبدیل رشته پلتفرم‌ها به آرایه و محاسبه روزهای باقی‌مانده برای نمایش در جدول
const formattedGames = computed(() => {
  return games.value.map(game => ({
    ...game,
    platformsDisplay: Array.isArray(game.platforms) ? game.platforms.join(' . ') : game.platforms,
    daysLeft: daysUntil(game.release_date),
    releaseDateFa: formatDate(game.release_date),
  }))
})

// --- Utility Functions ---

function daysUntil(dateString) {
  if (!dateString) return null
  const oneDay = 24 * 60 * 60 * 1000
  const today = new Date()
  const releaseDate = new Date(dateString)
  today.setHours(0, 0, 0, 0)
  releaseDate.setHours(0, 0, 0, 0)
  const diffTime = releaseDate.getTime() - today.getTime()
  const diffDays = Math.ceil(diffTime / oneDay)
  return diffDays > 0 ? diffDays : null
}

// 🔑 [به‌روزرسانی] استفاده از moment-jalaali برای تبدیل قطعی به شمسی
function formatDate(dateString) {
  if (!dateString) return ''
  const date = new Date(dateString)
  const options = { year: 'numeric', month: 'long', day: 'numeric' }
  return date.toLocaleDateString('fa-IR', options)
}

function resetForm() {
  form.value = {
    title: '',
    platforms: '',
    release_date: '',
    is_active: true,
    coverImage: null,
    coverImageUrl: '',
  }
  currentEditGame.value = null
  formError.value = null
  isModalOpen.value = false // 🔑 [رفع مشکل] بستن کامل مدال و بک‌دراپ
}

// --- CRUD Operations ---

async function fetchGames() {
  loading.value = true
  try {
    // 🔑 استفاده از هدر احراز هویت
    const response = await axios.get(`${API_URL}/api/admin/upcoming-games`, {
      headers: authHeaders.value,
    })
    games.value = response.data
  } catch (err) {
    console.error('Error fetching upcoming games:', err)
    if (err.response && err.response.status === 401) {
        formError.value = "عدم دسترسی: لطفاً وارد حساب کاربری خود شوید."
    }
  } finally {
    loading.value = false
  }
}

function openCreateModal() {
  resetForm()
  isModalOpen.value = true
}

function openEditModal(game) {
  currentEditGame.value = game.id
  form.value.title = game.title
  // 🔑 slug حذف شده
  form.value.platforms = Array.isArray(game.platforms) ? game.platforms.join(', ') : game.platforms
  form.value.release_date = game.release_date.split('T')[0] 
  form.value.is_active = game.is_active
  form.value.coverImageUrl = game.cover_image_url
  form.value.coverImage = null
  isModalOpen.value = true
}

function handleImageUpload(event) {
  const file = event.target.files[0]
  if (file) {
    form.value.coverImage = file
    form.value.coverImageUrl = URL.createObjectURL(file) 
  }
}

function togglePlatform(platform) {
  const platformsArray = form.value.platforms
    .split(',')
    .map(p => p.trim())
    .filter(p => p !== '')
  
  const index = platformsArray.indexOf(platform)
  
  if (index > -1) {
    platformsArray.splice(index, 1) 
  } else {
    platformsArray.push(platform) 
  }
  
  form.value.platforms = platformsArray.join(', ')
}

async function handleSubmit() {
  isSubmitting.value = true
  formError.value = null

  try {
    const formData = new FormData()

    const platformsArray = form.value.platforms
      .split(',')
      .map(p => p.trim())
      .filter(p => p !== '')

    const gameData = {
      title: form.value.title,
      // 🔑 slug حذف شد
      platforms: platformsArray,
      release_date: form.value.release_date,
      is_active: form.value.is_active,
    }

    if (form.value.coverImage) {
      formData.append('coverImage', form.value.coverImage)
    }

    formData.append('data', JSON.stringify(gameData)) 

    const config = {
      headers: authHeaders.value,
      // Content-Type: 'multipart/form-data' به صورت خودکار توسط Axios تنظیم می‌شود
    }

    if (currentEditGame.value) {
      // 🔑 ویرایش (PUT)
      await axios.put(`${API_URL}/api/admin/upcoming-games/${currentEditGame.value}`, formData, config)
    } else {
      // 🔑 ایجاد (POST)
      await axios.post(`${API_URL}/api/admin/upcoming-games`, formData, config)
    }

    resetForm()
    await fetchGames() 
  } catch (err) {
    console.error('Submission error:', err.response?.data || err)
    formError.value = err.response?.data?.message || 'خطا در ذخیره اطلاعات.'
  } finally {
    isSubmitting.value = false
  }
}

async function handleDelete(id) {
  if (confirm('آیا مطمئن هستید که می‌خواهید این بازی مورد انتظار را حذف کنید؟')) {
    try {
      // 🔑 استفاده از هدر احراز هویت
      await axios.delete(`${API_URL}/api/admin/upcoming-games/${id}`, {
        headers: authHeaders.value,
      })
      await fetchGames()
    } catch (err) {
      console.error('Delete error:', err)
      alert('خطا در حذف آیتم.')
    }
  }
}

// --- Initialization ---
onMounted(fetchGames)
</script>

<template>
  <div class="p-5 min-h-full rounded-lg shadow-xl">
    <div class="flex justify-between items-center mb-6 pb-4">
      <h1 class="text-2xl flex items-center gap-2">
        <PanelRight class="w-7 h-7 text-red-500" />
        مدیریت بازی‌های مورد انتظار
      </h1>
      <button
        @click="openCreateModal"
        class="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-xl font-medium flex items-center gap-2 transition-colors"
      >
        <Plus class="w-5 h-5" />
        بازی جدید
      </button>
    </div>

    <div v-if="loading" class="text-center py-10">
      <Loader2 class="w-8 h-8 animate-spin mx-auto text-zinc-500" />
      <p class="mt-3 text-zinc-400">در حال بارگذاری اطلاعات...</p>
    </div>

    <div v-else-if="formattedGames.length" class="overflow-x-auto">
      <table class="min-w-full divide-y divide-zinc-700 bg-zinc-800 rounded-xl">
        <thead class="bg-zinc-700">
          <tr>
            <th class="py-3 px-6 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider">
              عنوان
            </th>
            <th class="py-3 px-6 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider">
              پلتفرم‌ها
            </th>
            <th class="py-3 px-6 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider">
              تاریخ انتشار
            </th>
            <th class="py-3 px-6 text-center text-xs font-medium text-zinc-400 uppercase tracking-wider">
              وضعیت
            </th>
            <th class="py-3 px-6 text-center text-xs font-medium text-zinc-400 uppercase tracking-wider">
              عملیات
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-700">
          <tr v-for="game in formattedGames" :key="game.id" class="hover:bg-zinc-700/50 transition-colors">
            <td class="py-4 px-6 whitespace-nowrap">
              <div class="text-sm font-medium text-zinc-200">{{ game.title }}</div>
              </td>
            <td class="py-4 px-6 whitespace-nowrap text-sm text-zinc-300">
              {{ game.platformsDisplay }}
            </td>
            <td class="py-4 px-6 whitespace-nowrap text-sm text-zinc-300">
              {{ game.releaseDateFa }} 
              <span v-if="game.daysLeft !== null" class="mr-2 text-xs text-red-400">
                ({{ game.daysLeft }} روز باقی مانده)
              </span>
            </td>
            <td class="py-4 px-6 whitespace-nowrap text-center">
              <span
                :class="[
                  'px-2 inline-flex text-xs leading-5 font-semibold rounded-full',
                  game.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                ]"
              >
                {{ game.is_active ? 'فعال' : 'غیرفعال' }}
              </span>
            </td>
            <td class="py-4 px-6 whitespace-nowrap text-center text-sm font-medium">
              <button
                @click="openEditModal(game)"
                class="text-blue-500 hover:text-blue-400 mr-3 p-1 rounded-full hover:bg-zinc-700 transition-colors"
                title="ویرایش"
              >
                <Edit class="w-5 h-5" />
              </button>
              <button
                @click="handleDelete(game.id)"
                class="text-red-500 hover:text-red-400 p-1 rounded-full hover:bg-zinc-700 transition-colors"
                title="حذف"
              >
                <Trash2 class="w-5 h-5" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="text-center py-10 bg-zinc-900 rounded-xl mt-6">
      <p class="text-xl text-zinc-400">هنوز هیچ بازی مورد انتظاری ثبت نشده است.</p>
    </div>

    <div v-if="isModalOpen" class="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div class="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">

        <div class="inline-block align-bottom bg-zinc-800 rounded-lg text-right overflow-hidden transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          <div class="p-6">
            <div class="flex justify-between items-center border-b border-zinc-700 pb-4 mb-4">
              <h3 class="text-xl font-bold text-white" id="modal-title">
                {{ currentEditGame ? 'ویرایش بازی' : 'ایجاد بازی جدید' }}
              </h3>
              <button @click="resetForm" class="text-zinc-500 hover:text-zinc-300 p-1 rounded-full hover:bg-zinc-800">
                <X class="w-6 h-6" />
              </button>
            </div>

            <form @submit.prevent="handleSubmit">
              <div class="mb-4">
                <label for="title" class="block text-sm font-medium text-zinc-300 mb-2">عنوان بازی</label>
                <input
                  id="title"
                  v-model="form.title"
                  type="text"
                  required
                  class="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white focus:ring-red-500 focus:border-red-500"
                />
              </div>

              <div class="mb-4">
                <label for="release_date" class="block text-sm font-medium text-zinc-300 mb-2">تاریخ انتشار (میلادی)</label>
                <input
                  id="release_date"
                  v-model="form.release_date"
                  type="date"
                  required
                  class="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white focus:ring-red-500 focus:border-red-500"
                />
              </div>
              
              <div class="mb-4">
                <label class="block text-sm font-medium text-zinc-300 mb-2">پلتفرم‌ها</label>
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="platform in availablePlatforms"
                    :key="platform"
                    type="button"
                    @click="togglePlatform(platform)"
                    :class="[
                      'px-3 py-1 text-xs rounded-full transition-colors',
                      form.platforms.includes(platform) 
                        ? 'bg-red-600 text-white' 
                        : 'bg-zinc-700 text-zinc-300 hover:bg-zinc-600'
                    ]"
                  >
                    {{ platform }}
                  </button>
                </div>
                <p class="text-xs text-zinc-500 mt-2">
                  پلتفرم‌های انتخاب شده: 
                  <span class="text-zinc-400">{{ form.platforms || 'هیچ پلتفرمی انتخاب نشده' }}</span>
                </p>
              </div>


              <div class="mb-4">
                <label for="coverImage" class="block text-sm font-medium text-zinc-300 mb-2">تصویر کاور (400px)</label>
                <div class="flex items-center gap-4">
                  <input
                    id="coverImage"
                    type="file"
                    @change="handleImageUpload"
                    :required="!currentEditGame"
                    accept="image/*"
                    class="block w-full text-sm text-zinc-500
                      file:mr-4 file:py-2 file:px-4
                      file:rounded-full file:border-0
                      file:text-sm file:font-semibold
                      file:bg-red-500 file:text-white
                      hover:file:bg-red-600"
                  />
                  <div v-if="form.coverImageUrl" class="flex-shrink-0">
                    <img :src="form.coverImageUrl" alt="Preview" class="w-20 h-20 object-cover rounded-lg border border-zinc-700" />
                  </div>
                  <ImageIcon v-else class="w-10 h-10 text-zinc-600" />
                </div>
              </div>

              <div class="mb-6 flex items-center">
                <input
                  id="is_active"
                  v-model="form.is_active"
                  type="checkbox"
                  class="h-4 w-4 text-red-600 bg-zinc-800 border-zinc-700 rounded focus:ring-red-500"
                />
                <label for="is_active" class="mr-2 text-sm font-medium text-zinc-300">فعال باشد</label>
              </div>
              
              <div v-if="formError" class="p-3 bg-red-900/50 text-red-300 rounded-lg mb-4 text-sm">
                {{ formError }}
              </div>

              <button
                type="submit"
                :disabled="isSubmitting"
                class="w-full flex items-center justify-center bg-zinc-700 hover:bg-zinc-600 text-white font-medium py-2.5 rounded-xl transition-colors disabled:opacity-50"
              >
                <Loader2 v-if="isSubmitting" class="w-5 h-5 mr-2 animate-spin" />
                <span v-else>
                  {{ currentEditGame ? 'ذخیره تغییرات' : 'ثبت بازی مورد انتظار' }}
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<style scoped>
/* You can add specific styles here if needed */
</style>