<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { Plus, Trash2, Edit, X } from 'lucide-vue-next'
const { isAuthenticated } = useAuth()

const { token } = useAuth()
const categories = ref([])
const newCategory = ref({ name: '', slug: '' })
const isLoading = ref(false)
const isSubmitting = ref(false)
const error = ref(null)

const BASE_URL = 'https://gamefull.ir/api/admin/categories'

definePageMeta({
  layout: 'admin' ,
  middleware: 'auth'
});

// ۱. تابع واکشی لیست دسته‌بندی‌ها
const fetchCategories = async () => {
  isLoading.value = true
  error.value = null
  try {
    // توجه: از Endpoint عمومی استفاده می‌کنیم که نیاز به توکن ندارد (چون فقط لیست است)
    const response = await axios.get('https://gamefull.ir/api/categories')
    categories.value = response.data
  } catch (err) {
    console.error('Error fetching categories:', err)
    error.value = 'خطا در بارگذاری لیست دسته‌بندی‌ها.'
  } finally {
    isLoading.value = false
  }
}

// ۲. تابع ساخت نامک (Slug) از روی نام
const generateSlug = (name) => {
  // تبدیل به حروف کوچک، جایگزینی کاراکترهای غیر الفبایی/اعداد/خط تیره با خط تیره
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') // حذف خط تیره از ابتدا و انتها
}

// ۳. تابع افزودن دسته‌بندی جدید
const addCategory = async () => {
  error.value = null
  // اعتبارسنجی اولیه
  if (!newCategory.value.name.trim()) {
    error.value = 'لطفاً نام دسته‌بندی را وارد کنید.'
    return
  }

  // ساخت نامک اگر خالی بود
  if (!newCategory.value.slug.trim()) {
    newCategory.value.slug = generateSlug(newCategory.value.name)
  }

  isSubmitting.value = true
  try {
    const response = await axios.post(BASE_URL, newCategory.value, {
      headers: {
        Authorization: `Bearer ${token.value}`,
      },
    })

    // افزودن دسته‌بندی جدید به لیست
    categories.value.push(response.data.category)
    newCategory.value = { name: '', slug: '' } // ریست کردن فرم
  } catch (err) {
    console.error('Add Category Error:', err)
    error.value = err.response?.data?.message || 'خطا در افزودن. نامک تکراری است یا اجازه ندارید.'
  } finally {
    isSubmitting.value = false
  }
}

// ۴. تابع حذف دسته‌بندی
const deleteCategory = async (id) => {
  if (!confirm('آیا مطمئنید که می‌خواهید این دسته‌بندی را حذف کنید؟')) {
    return
  }

  try {
    await axios.delete(`${BASE_URL}/${id}`, {
      headers: {
        Authorization: `Bearer ${token.value}`,
      },
    })

    // حذف از لیست محلی
    categories.value = categories.value.filter((cat) => cat.id !== id)
  } catch (err) {
    console.error('Delete Category Error:', err)
    error.value = err.response?.data?.message || 'خطا در حذف. ممکن است بازی‌هایی به آن متصل باشند.'
  }
}

onMounted(fetchCategories)
</script>

<template>
  <div class="p-4">
    <h1 class="text-3xl font-bold mb-6">مدیریت دسته‌بندی‌ها</h1>

    <div class="bg-zinc-950 rounded-xl p-6 mb-8">
      <h2 class="text-xl font-bold border-b border-zinc-700 pb-2 mb-4">افزودن جدید</h2>

      <form @submit.prevent="addCategory" class="flex flex-col md:flex-row gap-4 items-end">
        <div class="flex-1 w-full">
          <label for="new_name" class="block mb-2 text-sm text-zinc-400">نام دسته‌بندی</label>
          <input
            id="new_name"
            v-model="newCategory.name"
            @input="newCategory.slug = generateSlug(newCategory.name)"
            class="w-full py-2.5 pt-3 px-4 bg-zinc-900 outline-none rounded-xl text-sm"
            placeholder="مثلا: استراتژی"
            required
          />
        </div>

        <div class="flex-1 w-full">
          <label for="new_slug" class="block mb-2 text-sm text-zinc-400">نامک (Slug)</label>
          <input
            id="new_slug"
            v-model="newCategory.slug"
            class="w-full py-2.5 pt-3 px-4 bg-zinc-900 outline-none rounded-xl text-sm"
            placeholder="مثلا: strategy"
          />
        </div>

        <button
          type="submit"
          :disabled="isSubmitting"
          class="bg-zinc-900 border border-zinc-800 rounded-xl flex items-center text-sm w-full md:w-auto py-2.5 px-6"
        >
          <Plus class="w-4 h-4 ml-1" />
          {{ isSubmitting ? 'در حال ثبت...' : 'ثبت دسته‌بندی' }}
        </button>
      </form>
      <p v-if="error" class="text-red-500 mt-3 text-sm">{{ error }}</p>
    </div>

    <div class="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
      <h2 class="text-xl font-bold mb-4">لیست دسته‌بندی‌ها</h2>

      <div v-if="isLoading" class="text-center py-8 text-zinc-400">در حال بارگذاری...</div>
      <div v-else-if="categories.length === 0" class="text-center py-8 text-zinc-400">
        هنوز دسته‌بندی‌ای ثبت نشده است.
      </div>

      <table v-else class="min-w-full divide-y divide-zinc-700">
        <thead class="bg-zinc-800">
          <tr>
            <th
              class="px-6 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider"
            >
              شناسه
            </th>
            <th
              class="px-6 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider"
            >
              نام
            </th>
            <th
              class="px-6 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider"
            >
              نامک (Slug)
            </th>
            <th
              class="px-6 py-3 text-center text-xs font-medium text-zinc-400 uppercase tracking-wider"
            >
              عملیات
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-800">
          <tr v-for="cat in categories" :key="cat.id">
            <td class="px-6 py-4 whitespace-nowrap text-sm text-zinc-300">{{ cat.id }}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-zinc-200">
              {{ cat.name }}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-zinc-400 font-mono">
              {{ cat.slug }}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
              <button
                @click="deleteCategory(cat.id)"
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
