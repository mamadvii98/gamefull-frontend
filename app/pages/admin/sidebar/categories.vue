<template>
  <div class="p-5 min-h-[calc(100vh-80px)] rounded-2xl shadow-xl">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold flex items-center gap-3 text-zinc-300">
        <Tags class="w-7 h-7" />
        مدیریت دسته‌بندی‌های سایدبار
      </h1>
      <button
        @click="openModal(null)"
        class="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-xl font-medium flex items-center gap-2 transition duration-200"
      >
        <Plus class="w-5 h-5" />
        دسته‌بندی جدید
      </button>
    </div>

    <div v-if="pageMessage" :class="['p-4 rounded-xl mb-4 transition-all duration-300', pageMessageType === 'success' ? 'bg-green-600/30 text-green-200 border-green-600' : 'bg-red-600/30 text-red-200 border-red-600']">
        {{ pageMessage }}
    </div>

    <div v-if="loading" class="text-center py-10">
      <p class="text-lg text-gray-400">در حال بارگذاری اطلاعات...</p>
      <svg class="animate-spin h-8 w-8 text-red-500 mx-auto mt-4" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
    </div>

    <div v-else-if="categories.length === 0" class="text-center py-10 border border-dashed border-zinc-700 rounded-xl">
      <ListChecks class="w-12 h-12 text-zinc-600 mx-auto mb-3" />
      <p class="text-xl text-zinc-500">هنوز هیچ دسته‌بندی سایدباری ثبت نشده است.</p>
    </div>

    <div v-else>
      <div v-if="hasOrderChanged" class="bg-blue-900/50 border border-blue-600 p-4 rounded-xl mb-4 flex justify-between items-center">
        <p class="text-blue-200 font-medium flex items-center gap-2">
          <Info class="w-5 h-5" />
          ترتیب دسته‌بندی‌ها تغییر کرده است. برای ذخیره، دکمه زیر را کلیک کنید.
        </p>
        <button
          @click="saveOrder"
          :disabled="isSavingOrder"
          class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition duration-200 disabled:opacity-50"
        >
          {{ isSavingOrder ? 'در حال ذخیره...' : 'ذخیره ترتیب جدید' }}
        </button>
      </div>

      <div class="space-y-4">
        <div 
          v-for="category in categories" 
          :key="category.id"
          class="bg-zinc-800/70 p-4 rounded-xl flex items-center justify-between border border-zinc-700 hover:border-red-500 transition duration-300"
        >
          <div class="flex items-center gap-4 w-1/3">
            <div class="w-16 h-12 overflow-hidden rounded-lg flex-shrink-0">
              <img
                :src="category.image_url"
                :alt="category.title"
                class="w-full h-full object-cover"
              />
            </div>

            <span class="font-semibold text-lg">{{ category.title }}</span>
          </div>

          <div class="flex items-center gap-4 text-sm text-zinc-400">
            <span class="truncate">
              /category/<span class="text-red-400 font-mono">{{ category.slug }}</span>
            </span>
            
            <span 
              :class="['px-3 py-1 rounded-full text-xs font-medium', category.location === 'left' ? 'bg-blue-500/20 text-blue-400' : 'bg-purple-500/20 text-purple-400']"
            >
              {{ category.location === 'left' ? 'چپ' : 'راست' }}
            </span>

            <span :class="['px-3 py-1 rounded-full text-xs font-medium', category.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400']">
              {{ category.is_active ? 'فعال' : 'غیرفعال' }}
            </span>
          </div>

          <div class="flex items-center gap-3">
            <button
              @click="toggleActive(category)"
              :disabled="isToggling"
              :class="['p-2 rounded-lg transition duration-200', category.is_active ? 'bg-yellow-600/30 hover:bg-yellow-600/50 text-yellow-300' : 'bg-green-600/30 hover:bg-green-600/50 text-green-300']"
              title="تغییر وضعیت"
            >
              <EyeOff v-if="category.is_active" class="w-5 h-5" />
              <Eye v-else class="w-5 h-5" />
            </button>
            
            <button
              @click="openModal(category)"
              class="p-2 bg-blue-600/30 hover:bg-blue-600/50 text-blue-300 rounded-lg transition duration-200"
              title="ویرایش"
            >
              <FileEdit class="w-5 h-5" />
            </button>
            <button
              @click="confirmDelete(category.id, category.title)"
              class="p-2 bg-red-600/30 hover:bg-red-600/50 text-red-300 rounded-lg transition duration-200"
              title="حذف"
            >
              <Trash2 class="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <ClientOnly>
    <BaseModal :is-open="isModalOpen" @close="isModalOpen = false">
      <h3 class="text-xl font-bold mb-5 border-b border-zinc-700 pb-3">
        {{ currentCategory.id ? 'ویرایش دسته‌بندی' : 'ایجاد دسته‌بندی جدید' }}
      </h3>
      <form @submit.prevent="submitForm" class="space-y-4">
        
        <div>
          <label for="title" class="block text-sm font-medium mb-1">عنوان (نمایشی)</label>
          <input
            type="text"
            id="title"
            v-model="currentCategory.title"
            required
            class="w-full bg-zinc-700/50 border border-zinc-700 rounded-lg px-4 py-2 focus:ring-red-500 focus:border-red-500"
          />
        </div>
        
        <div>
          <label for="slug" class="block text-sm font-medium mb-1">نامک (Slug)</label>
          <input
            type="text"
            id="slug"
            v-model="currentCategory.slug"
            required
            class="w-full bg-zinc-700/50 border border-zinc-700 rounded-lg px-4 py-2 focus:ring-red-500 focus:focus:border-red-500"
          />
        </div>

        <div>
          <label class="block text-sm font-medium mb-1">تصویر کاور (WebP/PNG/JPG)</label>
          <input
            type="file"
            ref="imageFile"
            @change="handleImageChange"
            :required="!currentCategory.id && !currentCategory.image_url"
            accept=".webp,.png,.jpg,.jpeg"
            class="w-full text-sm text-zinc-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-zinc-700/50 file:text-red-400 hover:file:bg-zinc-700"
          />
          <div v-if="currentCategory.image_url" class="mt-2 text-xs text-zinc-400">
            <span v-if="!currentCategory.newImage">تصویر فعلی: </span>
            <img :src="currentCategory.image_url" alt="Current Image" class="w-20 h-10 object-cover rounded-md mt-1 border border-zinc-600" />
            <span v-if="currentCategory.newImage" class="text-yellow-400">تصویر جدید انتخاب شد.</span>
          </div>
        </div>
        
        <div>
          <label class="block text-sm font-medium mb-1">مکان نمایش</label>
          <div class="flex gap-4">
            <div class="flex items-center">
              <input
                type="radio"
                id="location_left"
                value="left"
                v-model="currentCategory.location"
                class="w-4 h-4 text-red-600 bg-zinc-700 border-zinc-600 focus:ring-red-500"
              />
              <label for="location_left" class="ms-2 text-sm font-medium">سایدبار چپ</label>
            </div>
            <div class="flex items-center">
              <input
                type="radio"
                id="location_right"
                value="right"
                v-model="currentCategory.location"
                class="w-4 h-4 text-red-600 bg-zinc-700 border-zinc-600 focus:ring-red-500"
              />
              <label for="location_right" class="ms-2 text-sm font-medium">سایدبار راست</label>
            </div>
          </div>
        </div>

        <div class="flex items-center">
          <input
            type="checkbox"
            id="is_active"
            v-model="currentCategory.is_active"
            class="w-4 h-4 text-red-600 bg-zinc-700 border-zinc-600 rounded focus:ring-red-500"
          />
          <label for="is_active" class="ms-2 text-sm font-medium">فعال باشد</label>
        </div>


        <div class="flex justify-end gap-3 pt-3 border-t border-zinc-700 mt-5">
          <button
            type="button"
            @click="isModalOpen = false"
            class="px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 transition"
          >
            لغو
          </button>
          <button
            type="submit"
            :disabled="isSubmitting"
            class="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 transition disabled:opacity-50 flex items-center gap-2"
          >
            <span v-if="isSubmitting" class="animate-spin h-5 w-5 border-t-2 border-white rounded-full"></span>
            {{ currentCategory.id ? (isSubmitting ? 'در حال ذخیره...' : 'ذخیره تغییرات') : (isSubmitting ? 'در حال ایجاد...' : 'ایجاد دسته‌بندی') }}
          </button>
        </div>
      </form>
    </BaseModal>

    <BaseModal :is-open="confirmationModal.isOpen" @close="confirmationModal.isOpen = false" :is-danger="confirmationModal.isDangerous">
      <div class="text-center">
          <h3 class="text-xl font-bold mb-3">{{ confirmationModal.title }}</h3>
          <p class="text-zinc-300 mb-6">{{ confirmationModal.text }}</p>

          <div class="flex justify-center gap-4">
              <button
                  @click="confirmationModal.isOpen = false"
                  class="px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 transition"
              >
                  لغو
              </button>
              <button
                  @click="confirmationModal.confirmAction(); confirmationModal.isOpen = false;"
                  :class="['px-4 py-2 rounded-lg transition', confirmationModal.isDangerous ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700']"
              >
                  {{ confirmationModal.confirmText }}
              </button>
          </div>
      </div>
    </BaseModal>
  </ClientOnly>
</template>

<script setup>
import { ref, onMounted, computed, defineAsyncComponent } from 'vue'

import {
  Tags,
  Plus,
  MoveVertical,
  FileEdit,
  Trash2,
  ListChecks,
  Eye,
  EyeOff,
  Info
} from 'lucide-vue-next'

// 🔑 [Nuxt]: استفاده از useNuxtApp برای دسترسی به $axios تزریق شده
const { $axios } = useNuxtApp() 
// 🔑 [Composition Function]: استفاده از useAuth که در composables/useAuth.js است
const { token } = useAuth() 

definePageMeta({
  layout: 'admin' ,
  middleware: 'auth'
});

// 🔑 [جدید] کامپوننت بومی برای مودال
import BaseModal from '~/components/BaseModal.vue'

// --- داده‌های واکنشی ---
const categories = ref([])
const loading = ref(true)
const isModalOpen = ref(false)
const isSubmitting = ref(false)
const isToggling = ref(false)
const isSavingOrder = ref(false)
const originalOrder = ref([])
const drag = ref(false)
const imageFile = ref(null)

// 🔑 [جدید] متغیرهای بومی برای جایگزینی SweetAlert2
const confirmationModal = ref({
  isOpen: false,
  title: '',
  text: '',
  confirmAction: () => {}, 
  confirmText: 'تأیید',
  isDangerous: false,
});


const currentCategory = ref({
  id: null,
  title: '',
  slug: '',
  image_url: '',
  is_active: true,
  newImage: null,
  location: 'left', 
})

// --- محاسبات ---
// ❌ [حذف شد] منطق hasOrderChanged و Drag and Drop حذف شد
const hasOrderChanged = computed(() => {
  return false; // همیشه false است چون قابلیت درگ حذف شده است.
})

// --- توابع عمومی ---

// تابع کمکی برای گرفتن توکن
function getCurrentToken() {
    return token.value 
}

// 🔑 [جدید] نمایش پیغام در بالای صفحه
function showPageMessage(message, type = 'success', duration = 5000) {
    pageMessage.value = message;
    pageMessageType.value = type;
    setTimeout(() => {
        pageMessage.value = null;
    }, duration);
}
const pageMessage = ref(null); 
const pageMessageType = ref('success');

// واکشی داده‌ها
async function fetchCategories() {
  loading.value = true
  const currentToken = getCurrentToken()

  if (!currentToken) {
      loading.value = false;
      showPageMessage('برای واکشی داده‌ها ابتدا وارد شوید.', 'error');
      return;
  }
  
  try {
    // 🔑 [اصلاح Nuxt]: استفاده از $axios
    const res = await $axios.get('/api/admin/sidebar/categories', {
      headers: { Authorization: `Bearer ${currentToken}` },
    })
    const data = res.data
    
    // 🔑 [کلیدی] تابع تولید ID موقت
    const assignIds = (items) => {
        let counter = Date.now();
        return items.map(item => ({
            ...item,
            // 🔑 [مهم] اگر ID از سرور نیامد، یک ID موقت بساز (برای vuedraggable)
            // از آنجایی که draggable حذف شده، این فقط برای Vue keying است.
            id: item.id || (counter++), 
            is_active: !!item.is_active,
            location: item.location || 'left',
        }));
    };

    categories.value = assignIds(data);
    originalOrder.value = JSON.parse(JSON.stringify(categories.value))
    
  } catch (error) {
    console.error('Fetch error:', error.response?.data?.message || error.message)
    showPageMessage('خطا در ارتباط با سرور یا دسترسی.', 'error');
  } finally {
    loading.value = false
  }
}

// باز کردن مودال (این تابع کاملاً درست است)
function openModal(category) {
  if (category) {
    currentCategory.value = {
      ...category,
      newImage: null,
      is_active: !!category.is_active,
      location: category.location || 'left', 
    }
  } else {
    currentCategory.value = {
      id: null,
      title: '',
      slug: '',
      image_url: '',
      is_active: true,
      newImage: null,
      location: 'left',
    }
  }
  isModalOpen.value = true
  if(imageFile.value) {
    imageFile.value.value = ''
  }
}

// مدیریت تغییر فایل
function handleImageChange(event) {
  const file = event.target.files[0]
  if (file) {
    currentCategory.value.newImage = file
    currentCategory.value.image_url = URL.createObjectURL(file) 
  }
}

// ارسال فرم (ایجاد یا ویرایش)
async function submitForm() {
  if (isSubmitting.value) return
  isSubmitting.value = true
  
  const isEdit = !!currentCategory.value.id
  const url = isEdit ? `/api/admin/sidebar/categories/${currentCategory.value.id}` : '/api/admin/sidebar/categories'
  const currentToken = getCurrentToken()

  if (!currentToken) {
      isSubmitting.value = false;
      showPageMessage('خطای دسترسی: مجدداً وارد شوید.', 'error');
      return;
  }
  
  try {
    // ۱. ساخت FormData
    const formData = new FormData()

    formData.append('title', currentCategory.value.title)
    formData.append('slug', currentCategory.value.slug)
    formData.append('location', currentCategory.value.location)
    formData.append('is_active', currentCategory.value.is_active ? 1 : 0)

    // ۲. بررسی و افزودن فایل
    if (currentCategory.value.newImage) {
        // اگر فایل جدید انتخاب شده، اضافه کن
        formData.append('category_image', currentCategory.value.newImage)
    } else if (!isEdit) {
        // اگر در حال ایجاد هستیم و فایلی انتخاب نشده، همینجا متوقف شو
        showPageMessage('برای ایجاد دسته‌بندی جدید، انتخاب تصویر الزامی است.', 'error');
        isSubmitting.value = false;
        return;
    }
    // (اگر در حال ویرایش باشد و فایلی انتخاب نشود، بک‌اند نباید تصویر را تغییر دهد)


    if (isEdit) {
      formData.append('_method', 'PUT')
    }

    // ۳. ارسال درخواست
    const res = await $axios({
      method: 'POST', 
      url: url,
      data: formData,
      headers: { 
        Authorization: `Bearer ${currentToken}`, 
        
        // 🔑 [تغییر کلیدی و نهایی]
        // ما به axios صراحتاً می‌گوییم که این یک فرم چندبخشی است.
        // این کار باعث لغو هدر پیش‌فرض 'application/json' (اگر وجود داشته باشد)
        // و تنظیم صحیح 'multipart/form-data' به همراه 'boundary' می‌شود.
        'Content-Type': 'multipart/form-data'
      },
    })
    
    showPageMessage(res.data.message || (isEdit ? 'به‌روزرسانی موفقیت‌آمیز.' : 'ایجاد موفقیت‌آمیز.'), 'success');
    isModalOpen.value = false;
    await fetchCategories();
    
  } catch (error) {
    const message = error.response?.data?.message || 'خطای سرور: عملیات ناموفق بود.';
    if (error.response?.data?.errors) {
        const firstError = Object.values(error.response.data.errors)[0][0];
        showPageMessage(firstError, 'error');
    } else {
        showPageMessage(message, 'error');
    }
    
  } finally {
    isSubmitting.value = false
    currentCategory.value.newImage = null
    if(imageFile.value) {
      imageFile.value.value = ''
    }
  }
}

// 🔑 [جدید] تابع تأیید حذف
function confirmDelete(id, title) {
    confirmationModal.value = {
        isOpen: true,
        title: `آیا مطمئنید؟`,
        text: `دسته‌بندی "${title}" برای همیشه حذف خواهد شد.`,
        confirmAction: () => deleteCategory(id, title),
        confirmText: 'بله، حذف کن!',
        isDangerous: true,
    };
}


// حذف دسته‌بندی
async function deleteCategory(id, title) {
    const currentToken = getCurrentToken()

    if (!currentToken) {
        showPageMessage('خطای دسترسی: مجدداً وارد شوید.', 'error');
        return;
    }

    try {
        await $axios.delete(`/api/admin/sidebar/categories/${id}`, {
            headers: { Authorization: `Bearer ${currentToken}` }, 
        });
        
        showPageMessage('دسته‌بندی حذف شد.', 'success');
        await fetchCategories();
        
    } catch (error) {
        showPageMessage(error.response?.data?.message || 'خطا در حذف دسته‌بندی.', 'error');
    }
}

// تغییر وضعیت فعال/غیرفعال (PUT مبتنی بر JSON)
async function toggleActive(category) {
  isToggling.value = true
  const newStatus = !category.is_active
  const url = `/api/admin/sidebar/categories/${category.id}`
  const currentToken = getCurrentToken()

  if (!currentToken) {
      isToggling.value = false;
      showPageMessage('خطای دسترسی: مجدداً وارد شوید.', 'error');
      return;
  }

  try {
    await $axios.put(url, {
        title: category.title,
        slug: category.slug,   
        is_active: newStatus,
        location: category.location,
      }, {
      headers: { 
        Authorization: `Bearer ${currentToken}`, 
      },
    });

    showPageMessage(`وضعیت به ${newStatus ? 'فعال' : 'غیرفعال'} تغییر کرد.`, 'success');
    category.is_active = newStatus;
    await fetchCategories();
    
  } catch (error) {
    showPageMessage(error.response?.data?.message || 'خطا در تغییر وضعیت.', 'error');
  } finally {
    isToggling.value = false
  }
}

// --- توابع Drag and Drop و ترتیب‌دهی ---

// ❌ [حذف شد] توابع Drag and Drop حذف شدند
function onDragEnd() {} 

async function saveOrder() {
  // 🔑 [اصلاح نهایی]: این تابع فقط یک پیام خطا برمی‌گرداند زیرا قابلیت درگ حذف شده است.
  showPageMessage('قابلیت ذخیره ترتیب غیرفعال است (vuedraggable حذف شد).', 'error');
}

// --- چرخه حیات ---
onMounted(() => {
  // 🔑 [کلیدی] فراخوانی داده ها در سمت کلاینت
  fetchCategories() 
})

</script>

<style scoped>
/* استایل‌های سفارشی برای پنل ادمین */
.bg-zinc-900 input[type="text"],
.bg-zinc-900 textarea {
  color: #d4d4d8; /* text-zinc-200 */
}

/* ❌ [حذف شد]: استایل‌های Drag and Drop حذف شدند */

/* استایل برای درگ شدن آیتم */
.sortable-ghost {
  opacity: 0.5;
  background: #27272a; /* bg-zinc-800 */
  border-radius: 0.75rem;
}
</style>