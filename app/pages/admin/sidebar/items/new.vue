<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import axios from 'axios'
const { isAuthenticated } = useAuth()
import { useRouter } from 'vue-router'
import { Upload, Link } from 'lucide-vue-next'

const props = defineProps({
  id: { type: String, default: null },
})

definePageMeta({
  layout: 'admin' ,
  middleware: 'auth'
});

const { token } = useAuth()
const API_URL = 'https://gamefull.ir'
const router = useRouter()

const isEditMode = computed(() => !!props.id)
const form = ref({
  title: '',
  item_type: 'ad_image',
  content_text: '',
  content_link: '',
  sidebar_location: 'right',
  is_active: true,
  // content_image_url را هم نگه می‌داریم تا در حالت ویرایش بدانیم لینک قبلی چه بوده
  content_image_url: null,
})

// --- [جدید] State برای مدیریت آپلود ---
const uploadMode = ref('upload') // 'upload' یا 'link'
const externalImageUrl = ref('') // برای نگهداری لینک خارجی
const contentImageFile = ref(null)
const imagePreview = ref(null)

const isLoading = ref(false)
const message = ref(null)

// --- Watcher for Image Preview (فقط برای فایل آپلودی) ---
watch(contentImageFile, (newFile) => {
  if (newFile) {
    const reader = new FileReader()
    reader.onload = (e) => {
      imagePreview.value = e.target.result
    }
    reader.readAsDataURL(newFile)
    // اگر کاربر فایلی آپلود کرد، لینک خارجی را پاک کن
    externalImageUrl.value = ''
  }
})

// --- Computed properties for form visibility ---
const showTextField = computed(
  () => form.value.item_type === 'ad_text' || form.value.item_type === 'custom_cta',
)
const showImageField = computed(
  () => form.value.item_type === 'ad_image' || form.value.item_type === 'custom_cta',
)

// --- Data Fetching (for Edit Mode) ---
const fetchItemData = async () => {
  if (!isEditMode.value) return
  isLoading.value = true
  try {
    const response = await axios.get(`${API_URL}/api/admin/sidebar/items/${props.id}`, {
      headers: { Authorization: `Bearer ${token.value}` },
    })
    form.value = response.data

    // [جدید] منطق تشخیص نوع تصویر در حالت ویرایش
    if (response.data.content_image_url) {
      if (response.data.content_image_url.startsWith('http')) {
        // اگر لینک خارجی بود
        uploadMode.value = 'link'
        externalImageUrl.value = response.data.content_image_url
        imagePreview.value = response.data.content_image_url
      } else {
        // اگر لینک داخلی (آپلودی) بود
        uploadMode.value = 'upload'
        imagePreview.value = `${API_URL}${response.data.content_image_url}`
      }
    }
  } catch (err) {
    message.value = { type: 'error', text: 'خطا در واکشی اطلاعات آیتم.' }
  } finally {
    isLoading.value = false
  }
}

// --- Form Submission ---
const handleSubmit = async () => {
  isLoading.value = true
  message.value = null

  // [جدید] دیتای JSON را با external_image_url می‌سازیم (اگر حالت 'link' باشد)
  const dataPayload = { ...form.value }
  if (uploadMode.value === 'link' && showImageField.value) {
    dataPayload.external_image_url = externalImageUrl.value
  } else {
    dataPayload.external_image_url = null // اطمینان از خالی بودن در حالت آپلود
  }

  const formData = new FormData()
  formData.append('data', JSON.stringify(dataPayload))

  // فایل را فقط در حالت 'upload' ضمیمه کن
  if (uploadMode.value === 'upload' && contentImageFile.value) {
    formData.append('content_image', contentImageFile.value)
  }

  try {
    if (isEditMode.value) {
      await axios.put(`${API_URL}/api/admin/sidebar/items/${props.id}`, formData, {
        headers: {
          Authorization: `Bearer ${token.value}`,
          'Content-Type': 'multipart/form-data',
        },
      })
    } else {
      await axios.post(`${API_URL}/api/admin/sidebar/items`, formData, {
        headers: {
          Authorization: `Bearer ${token.value}`,
          'Content-Type': 'multipart/form-data',
        },
      })
    }

    message.value = { type: 'success', text: 'آیتم با موفقیت ذخیره شد!' }
    setTimeout(() => {
      router.push('/admin/sidebar/items')
    }, 1500)
  } catch (err) {
    console.error(err)
    message.value = { type: 'error', text: err.response?.data?.message || 'خطا در ذخیره‌سازی.' }
  } finally {
    isLoading.value = false
  }
}

onMounted(fetchItemData)
</script>

<template>
  <div>
    <h1 class="text-3xl font-bold mb-6 text-zinc-200">
      {{ isEditMode ? 'ویرایش آیتم سایدبار' : 'ایجاد آیتم سایدبار جدید' }}
    </h1>

    <form
      @submit.prevent="handleSubmit"
      class="max-w-3xl space-y-5 bg-zinc-900 border border-zinc-800 rounded-lg p-6"
    >
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label class="block mb-2 text-sm font-medium text-zinc-400">عنوان (برای ادمین)</label>
          <input
            type="text"
            v-model="form.title"
            required
            class="w-full h-10 px-3 bg-zinc-800 outline-none rounded-xl"
          />
        </div>
        <div>
          <label class="block mb-2 text-sm font-medium text-zinc-400">نوع آیتم</label>
          <select
            v-model="form.item_type"
            class="w-full h-10 px-3 bg-zinc-800 outline-none rounded-xl appearance-none"
          >
            <option value="ad_image">تبلیغ تصویری</option>
            <option value="ad_text">تبلیغ متنی</option>
            <option value="custom_cta">المان سفارشی (CTA)</option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label class="block mb-2 text-sm font-medium text-zinc-400">مکان نمایش</label>
          <select
            v-model="form.sidebar_location"
            class="w-full h-10 px-3 bg-zinc-800 outline-none rounded-xl appearance-none"
          >
            <option value="right">سایدبار راست</option>
            <option value="left">سایدبار چپ</option>
          </select>
        </div>
        <div>
          <label class="block mb-2 text-sm font-medium text-zinc-400">وضعیت</label>
          <label class="flex items-center gap-3 cursor-pointer mt-3">
            <div class="relative">
              <input type="checkbox" v-model="form.is_active" class="sr-only peer" />
              <div
                class="w-11 h-6 bg-zinc-700 rounded-full peer peer-checked:after:translate-x-full after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"
              ></div>
            </div>
            <span class="text-zinc-300">{{ form.is_active ? 'فعال' : 'غیرفعال' }}</span>
          </label>
        </div>
      </div>

      <div>
        <label class="block mb-2 text-sm font-medium text-zinc-400">لینک (URL)</label>
        <input
          type="text"
          v-model="form.content_link"
          placeholder="https://example.com"
          class="w-full h-10 px-3 bg-zinc-800 outline-none rounded-xl ltr-input"
        />
      </div>

      <div v-if="showTextField">
        <label class="block mb-2 text-sm font-medium text-zinc-400">متن</label>
        <textarea
          v-model="form.content_text"
          rows="4"
          class="w-full px-3 py-3 bg-zinc-800 outline-none rounded-xl"
        ></textarea>
      </div>

      <div v-if="showImageField">
        <label class="block mb-2 text-sm font-medium text-zinc-400">تصویر</label>

        <div class="flex gap-2 mb-3">
          <button
            type="button"
            @click="uploadMode = 'upload'"
            :class="[
              'flex-1 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2',
              uploadMode === 'upload'
                ? 'bg-blue-600 text-white'
                : 'bg-zinc-700 text-zinc-300 hover:bg-zinc-600',
            ]"
          >
            <Upload class="w-4 h-4" />
            آپلود تصویر
          </button>
          <button
            type="button"
            @click="uploadMode = 'link'"
            :class="[
              'flex-1 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2',
              uploadMode === 'link'
                ? 'bg-blue-600 text-white'
                : 'bg-zinc-700 text-zinc-300 hover:bg-zinc-600',
            ]"
          >
            <Link class="w-4 h-4" />
            استفاده از لینک
          </button>
        </div>

        <div v-if="uploadMode === 'upload'">
          <input
            type="file"
            @change="(e) => (contentImageFile = e.target.files[0])"
            accept="image/*"
            class="w-full h-11 pt-3 pb-1.5 px-3 bg-zinc-800 outline-none rounded-xl text-sm"
          />
          <p class="text-xs text-zinc-500 mt-1.5">
            یک فایل جدید آپلود کنید (تصویر قبلی جایگزین خواهد شد).
          </p>
        </div>

        <div v-if="uploadMode === 'link'">
          <input
            type="text"
            v-model="externalImageUrl"
            placeholder="لینک کامل تصویر را اینجا وارد کنید (https://...)"
            class="w-full h-10 px-3 bg-zinc-800 outline-none text-sm rounded-xl ltr-input"
            @input="imagePreview = externalImageUrl"
          />
        </div>

        <img
          v-if="imagePreview"
          :src="imagePreview"
          alt="Preview"
          class="w-40 h-auto rounded-md border border-zinc-700 mt-4"
        />
      </div>

      <div class="flex justify-between items-center pt-5 border-t border-zinc-800">
        <button
          type="button"
          @click="router.push('/admin/sidebar/items')"
          class="text-zinc-400 hover:text-white transition-colors"
        >
          انصراف
        </button>
        <button
          type="submit"
          :disabled="isLoading"
          class="bg-blue-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          {{ isLoading ? 'در حال ذخیره...' : 'ذخیره آیتم' }}
        </button>
      </div>

      <div
        v-if="message"
        :class="message.type === 'success' ? 'text-green-400' : 'text-red-400'"
        class="text-center font-medium"
      >
        {{ message.text }}
      </div>
    </form>
  </div>
</template>
