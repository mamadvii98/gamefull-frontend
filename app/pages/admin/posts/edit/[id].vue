<script setup>
import { ref, onMounted, computed, defineAsyncComponent } from 'vue'
import { useRouter } from '#app'
import { navigateTo } from '#imports'
import { useAuth } from '~/composables/useAuth.js' 

// 🔑 [تغییر] آیکون‌های Download و FileText اضافه شدند
import { Plus, Trash2, Link, Download, FileText } from 'lucide-vue-next'
const RichTextEditor = defineAsyncComponent(() => import('~/components/RichTextEditor.vue')) 

const route = useRoute()
const postId = computed(() => route.params.id)

definePageMeta({
  layout: 'admin' ,
  middleware: 'auth'
});

// -------------------------------------------------------------------------
// 🔑 [جدید] وضعیت نوع پست
// -------------------------------------------------------------------------
const postType = ref('download'); // 'download' یا 'blog'

// --- داده‌های فرم ---
const post = ref({
  id: null,
  title: '',
  slug: '',
  coverImage: null, 
  existingCoverImageUrl: '', 
  content: '', 
  aboutGame: '', 
  categoryCode: null, 
  isPublished: true, 
  filePassword: '', 
  trailer_url: '', // 🔑 [اضافه شد] فیلد تریلر
  downloadBoxes: [],
})

// --- داده‌های داینامیک و وضعیت‌ها ---
const { token, isAuthenticated } = useAuth() 
const router = useRouter()
const availableCategories = ref([])
const isLoading = ref(true)
const isSubmitting = ref(false)
const formError = ref(null)
const formSuccess = ref(null)

const { $axios } = useNuxtApp() 
const config = useRuntimeConfig()
const API_URL = config.public.baseURL || 'https://gamefull.ir'

// --- توابع واکشی داده ---

// ۱. واکشی داده‌های پست برای ویرایش
const fetchPostData = async () => {
  if (!process.client || !token.value) {
    isLoading.value = false;
    return;
  }
  
  isLoading.value = true
  formError.value = null
  try {
    const response = await $axios.get(`${API_URL}/api/admin/games/${postId.value}`, {
      headers: { Authorization: `Bearer ${token.value}` },
    })

    const fetchedData = response.data

    // 🔑 [تغییر] تنظیم postType بر اساس داده دریافتی
    postType.value = fetchedData.is_download_post ? 'download' : 'blog';

    post.value = {
      ...fetchedData,
      id: fetchedData.id,
      categoryCode: fetchedData.categoryCode || null,
      existingCoverImageUrl: fetchedData.cover_image_url,
      coverImage: null,
      content: fetchedData.content,
      aboutGame: fetchedData.about_game,
      isPublished: fetchedData.is_published,
      filePassword: fetchedData.file_password || '',
      trailer_url: fetchedData.trailer_url || '', // 🔑 [اضافه شد] دریافت تریلر
      
      downloadBoxes:
        fetchedData.downloadBoxes && fetchedData.downloadBoxes.length > 0
          ? fetchedData.downloadBoxes.map((box) => ({
              ...box,
              isActive: box.is_active, 
              links: box.links.map((link) => ({
                id: link.id,
                partName: link.part_name,
                url: link.url,
                partSizeText: link.part_size_text,
              })),
            }))
          : [
              {
                id: 1,
                title: 'نسخه اصلی',
                isActive: true,
                links: [{ id: 1, partName: 'پارت 1', url: '', partSizeText: '' }],
              },
            ],
    }
  } catch (err) {
    console.error('Error fetching post data:', err)
    formError.value = 'خطا در بارگذاری اطلاعات پست برای ویرایش.'
    navigateTo('/admin/posts', { external: true })
  } finally {
    isLoading.value = false
  }
}

// ۲. واکشی دسته‌بندی‌ها
const fetchCategories = async () => {
  try {
    const catResponse = await $axios.get(`${API_URL}/api/categories`)
    availableCategories.value = catResponse.data.map((cat) => ({
      code: cat.id,
      name: cat.name,
    }))
  } catch (err) {
    formError.value = 'خطا در بارگذاری لیست دسته‌بندی‌ها.'
  }
}

onMounted(async () => {
  await fetchCategories()
  await fetchPostData()
})

// --- توابع کمکی اعتبارسنجی ---
const validateDownloadFields = (boxes) => {
  // 🔑 [تغییر] اگر پست وبلاگی بود، اعتبارسنجی دانلود لازم نیست
  if (postType.value === 'blog') {
    return { isValid: true, requiredFields: [] };
  }
  
  let isValid = true
  let requiredFields = []

  boxes.forEach((box, boxIndex) => {
    if (!box.title.trim()) {
      requiredFields.push(`عنوان بخش دانلود #${boxIndex + 1}`)
      isValid = false
    }

    box.links.forEach((link, linkIndex) => {
      if (!link.partName.trim()) {
        requiredFields.push(`نام پارت #${linkIndex + 1} در بخش ${boxIndex + 1}`)
        isValid = false
      }
      if (!link.url.trim()) {
        requiredFields.push(`لینک دانلود پارت #${linkIndex + 1} در بخش ${boxIndex + 1}`)
        isValid = false
      }
      if (!link.partSizeText.trim()) {
        requiredFields.push(`حجم پارت #${linkIndex + 1} در بخش ${boxIndex + 1}`)
        isValid = false
      }
    })
  })

  return { isValid, requiredFields }
}

// --- منطق‌های بخش دانلود و کاور ---
function handleCoverImageChange(event) {
  const file = event.target.files[0]
  if (file) {
    post.value.coverImage = file
    // 🔑 [تغییر] نمایش پیش‌نمایش فایل جدید با URL.createObjectURL
    post.value.existingCoverImageUrl = URL.createObjectURL(file) 
  }
}

function removeDownloadBox(boxId) {
  post.value.downloadBoxes = post.value.downloadBoxes.filter((box) => box.id !== boxId)
}

function addDownloadBox() {
  const newId = Date.now() * -1
  post.value.downloadBoxes.push({
    id: newId,
    title: 'نسخه اصلی',
    isActive: true,
    links: [{ id: Date.now() * -1 - 1, partName: 'پارت 1', url: '', partSizeText: '' }],
  })
}

function addLink(boxIndex) {
  const box = post.value.downloadBoxes[boxIndex] 
  box.links.push({
    id: Date.now() * -1, 
    partName: `پارت ${box.links.length + 1}`,
    url: '',
    partSizeText: '',
  })
}

function removeLink(boxIndex, linkIndex) {
  const box = post.value.downloadBoxes[boxIndex]
  if (box.links.length > 1) {
    box.links.splice(linkIndex, 1)
  }
}

// --- منطق ارسال نهایی (PUT) ---
async function submitPost() {
  formError.value = null
  formSuccess.value = null

  // ۱. اعتبارسنجی
  if (!post.value.title || !post.value.slug || !post.value.categoryCode || !post.value.existingCoverImageUrl) {
    formError.value = 'لطفاً تمام فیلدهای اصلی را پر کنید.'
    return
  }
  
  const downloadValidation = validateDownloadFields(post.value.downloadBoxes)
  if (!downloadValidation.isValid) {
    formError.value =
      'لطفاً تمامی فیلدهای دانلود زیر را پر کنید: ' + downloadValidation.requiredFields.join(', ')
    return
  }

  isSubmitting.value = true
  const formData = new FormData()

  if (post.value.coverImage) {
    formData.append('coverImage', post.value.coverImage)
  }

  // 🔑 [تغییر] آبجکت داده‌ها شامل فیلدهای جدید
  const postData = {
    title: post.value.title,
    slug: post.value.slug,
    content: post.value.content,
    aboutGame: post.value.aboutGame,
    isPublished: post.value.isPublished,
    categoryCode: post.value.categoryCode,
    filePassword: post.value.filePassword,
    trailer_url: post.value.trailer_url, // 🔑 [اضافه شد]
    is_download_post: postType.value === 'download', // 🔑 [اضافه شد]
    downloadBoxes: post.value.downloadBoxes,
  }

  formData.append('data', JSON.stringify(postData))

  try {
    const response = await $axios.put(`${API_URL}/api/admin/games/${post.value.id}`, formData, {
      headers: {
        Authorization: `Bearer ${token.value}`,
        'Content-Type': 'multipart/form-data',
      },
    })

    isSubmitting.value = false
    formSuccess.value = response.data.message || 'پست با موفقیت به‌روزرسانی شد!'
  } catch (err) {
    isSubmitting.value = false
    formError.value = err.response?.data?.message || 'خطای سرور: به‌روزرسانی شکست خورد.'
    console.error('خطا در به‌روزرسانی پست:', err)
  }
}

</script>

<template>
  <div class="p-4 text-zinc-200">
    <h1 class="text-3xl font-bold mb-6">
      {{ isLoading ? 'در حال بارگذاری...' : `ویرایش پست: ${post.title}` }}
    </h1>
    
    <div class="mb-6 p-1.5 bg-zinc-950 rounded-xl flex gap-2">
      <button
        @click="postType = 'download'"
        :class="[
          'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all duration-300',
          postType === 'download' 
            ? 'bg-red-600 text-white shadow-lg shadow-red-500/20' 
            : 'text-zinc-400 hover:text-white'
        ]"
      >
        <Download class="w-4 h-4" />
        پست دانلودی (بازی)
      </button>
      <button
        @click="postType = 'blog'"
        :class="[
          'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all duration-300',
          postType === 'blog' 
            ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' 
            : 'text-zinc-400 hover:text-white'
        ]"
      >
        <FileText class="w-4 h-4" />
        پست وبلاگی (اخبار/مقاله)
      </button>
    </div>

    <div v-if="isLoading" class="text-center py-10">در حال بارگذاری اطلاعات پست...</div>

    <form v-else @submit.prevent="submitPost" class="space-y-6">
      <div class="bg-zinc-950 rounded-xl p-6">
        <div class="text-xl font-bold border-b border-zinc-800 pb-2 mb-4">اطلاعات پایه</div>
        <div class="space-y-4">
          <div>
            <label for="title" class="block mb-2 text-sm text-zinc-400">عنوان</label>
            <input
              id="title"
              v-model="post.title"
              class="w-full py-2.5 px-4 bg-zinc-900 outline-none rounded-xl text-sm"
              :placeholder="postType === 'download' ? 'Cyberpunk 2077' : 'بررسی بازی Helldivers 2'"
              required
            />
          </div>
          <div>
            <label for="slug" class="block mb-2 text-sm text-zinc-400">نامک (Slug)</label>
            <input
              id="slug"
              v-model="post.slug"
              class="w-full py-2.5 px-4 bg-zinc-900 outline-none rounded-xl text-sm"
              placeholder="cyberpunk-2077"
            />
          </div>

          <Transition name="fade">
            <div v-if="postType === 'download'" class="space-y-4">
              <div>
                <label for="file-password" class="block mb-2 text-sm text-zinc-400">رمز عبور فایل (اختیاری)</label>
                <input
                  id="file-password"
                  v-model="post.filePassword"
                  class="w-full py-2.5 px-4 bg-zinc-900 outline-none rounded-xl text-sm"
                  placeholder="GameFull.ir"
                />
                 <p class="mt-1 text-xs text-zinc-500">
                  این رمز عبور در صفحه دانلود برای کپی راحت‌تر نمایش داده می‌شود.
                </p>
              </div>
              
              <div>
                <label for="trailer-url" class="block mb-2 text-sm text-zinc-400">لینک تریلر (اختیاری)</label>
                <input
                  id="trailer-url"
                  v-model="post.trailer_url"
                  class="w-full py-2.5 px-4 bg-zinc-900 outline-none rounded-xl text-sm"
                  placeholder="https://www.aparat.com/v/..."
                />
              </div>
            </div>
          </Transition>

          <div>
            <label class="block mb-2 text-sm text-zinc-400">کاور اصلی پست</label>
            <div v-if="post.existingCoverImageUrl" class="mb-3">
              <p class="text-sm text-zinc-500 mb-1">کاور فعلی:</p>
              <img
                :src="post.existingCoverImageUrl.startsWith('blob:') ? post.existingCoverImageUrl : `${API_URL}${post.existingCoverImageUrl}`"
                alt="کاور فعلی"
                class="w-32 h-auto rounded-lg border border-zinc-700 object-cover"
              />
            </div>

            <input
              type="file"
              @change="handleCoverImageChange"
              class="w-full py-2.5 px-4 bg-zinc-900 file:bg-zinc-800 file:border-none file:px-2 file:text-sm file:pt-1.5 file:py-1 file:rounded-md file:text-zinc-200 outline-none rounded-xl text-sm file:ml-5"
              accept="image/*"
              :required="!post.existingCoverImageUrl"
            />
            <p v-if="post.coverImage" class="mt-1 text-xs text-yellow-400">
              فایل جدید انتخاب شد: {{ post.coverImage.name }}
            </p>
          </div>

          <div>
            <label for="isPublished" class="block mb-2 text-sm text-zinc-400">وضعیت انتشار</label>
            <select
              id="isPublished"
              v-model="post.isPublished"
              class="w-full py-2.5 px-4 bg-zinc-900 outline-none rounded-xl text-sm"
              required
            >
              <option :value="true">منتشر شده (قابل مشاهده برای عموم)</option>
              <option :value="false">پیش‌نویس / مخفی (فقط ادمین)</option>
            </select>
          </div>

          <div>
            <label for="categories" class="block mb-2 text-sm text-zinc-400">دسته‌بندی اصلی</label>
            <select
              id="categories"
              v-model="post.categoryCode"
              class="w-full py-2.5 px-4 bg-zinc-900 outline-none rounded-xl text-sm"
              required
            >
              <option :value="null" disabled>انتخاب دسته‌بندی</option>
              <option v-for="cat in availableCategories" :key="cat.code" :value="cat.code">
                {{ cat.name }}
              </option>
            </select>
          </div>
        </div>
      </div>

      <div class="bg-zinc-950 rounded-xl p-6">
        <div class="text-xl font-bold border-b border-zinc-800 pb-2 mb-4">محتوا و توضیحات</div>
        <div class="space-y-4">
          <div>
            <label for="content" class="block mb-2 text-sm text-zinc-400"
              >محتوای اصلی (نقد و بررسی / متن مقاله)</label
            >
            <ClientOnly>
              <RichTextEditor
                id="content"
                v-model="post.content"
                placeholder="محتوای اصلی پست (نقد و بررسی کامل)"
                v-if="post.id" 
              />
              <template #fallback>
                  <div class="h-64 bg-zinc-800 rounded-xl flex items-center justify-center text-zinc-400">
                      در حال بارگذاری ویرایشگر...
                  </div>
              </template>
          </ClientOnly>
          </div>
          <div>
            <label for="aboutGame" class="block mb-2 text-sm text-zinc-400"
              >درباره بازی (خلاصه کوتاه بالای پست)</label
            >
            <textarea
              id="aboutGame"
              v-model="post.aboutGame"
              rows="5"
              class="w-full py-2.5 px-4 bg-zinc-900 outline-none rounded-xl text-sm resize-none"
            ></textarea>
          </div>
        </div>
      </div>

      <Transition name="fade">
        <div v-if="postType === 'download'" class="bg-zinc-950 rounded-xl p-6">
          <div class="flex justify-between items-center pb-2 mb-4">
            <span class="text-xl font-bold">لینک‌های دانلود</span>
            <button
              type="button"
              @click="addDownloadBox"
              class="flex items-center gap-1 px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm transition-colors"
            >
              <Plus class="w-4 h-4" />
              افزودن بخش جدید
            </button>
          </div>

          <div
            v-for="(box, boxIndex) in post.downloadBoxes"
            :key="box.id"
            class="border border-zinc-700/50 p-4 rounded-lg mb-6"
          >
            <div class="flex justify-between items-center mb-3 border-b border-zinc-700/50 pb-3">
              <input
                v-model="box.title"
                placeholder="عنوان بخش (مثلا: نسخه فشرده FitGirl)"
                class="w-52 py-2.5 px-4 bg-zinc-900 outline-none rounded-xl text-sm"
              />
              <div class="flex items-center gap-3">
                <label class="flex items-center gap-2 space-x-2 text-sm text-zinc-400">
                  <input
                    type="checkbox"
                    v-model="box.isActive"
                    class="h-4 w-4 text-blue-600 bg-zinc-900 border-zinc-700 rounded focus:ring-blue-500"
                  />
                  <span class="mr-2">فعال</span>
                </label>
                <button
                  type="button"
                  @click="removeDownloadBox(box.id)"
                  :disabled="post.downloadBoxes.length === 1"
                  class="p-2 bg-red-600 hover:bg-red-700 rounded-full disabled:opacity-50"
                >
                  <Trash2 class="w-5 h-5 text-white" />
                </button>
              </div>
            </div>

            <div
              v-for="(link, linkIndex) in box.links"
              :key="link.id"
              class="flex gap-4 items-center mb-2"
            >
              <Link class="w-5 h-5 flex-shrink-0 text-zinc-400" />
              <input
                v-model="link.partName"
                placeholder="نام پارت (پارت ۱)"
                class="py-2.5 px-4 bg-zinc-900 outline-none rounded-xl text-sm w-1/4"
              />
              <input
                v-model="link.partSizeText"
                placeholder="حجم (2.5 GB)"
                class="py-2.5 px-4 bg-zinc-900 outline-none rounded-xl text-sm w-1/5"
              />
              <input
                v-model="link.url"
                placeholder="لینک دانلود"
                class="py-2.5 px-4 bg-zinc-900 outline-none rounded-xl text-sm flex-grow"
              />
              <button
                type="button"
                @click="removeLink(boxIndex, linkIndex)"
                :disabled="box.links.length === 1"
                class="p-2 bg-zinc-600 hover:bg-zinc-700 rounded-full disabled:opacity-50 transition-colors"
              >
                <Trash2 class="w-4 h-4 text-white" />
              </button>
            </div>

            <button
              @click="addLink(boxIndex)"
              type="button"
              class="flex items-center gap-1 px-3 py-2.5 bg-zinc-700 hover:bg-zinc-600 cursor-pointer rounded-lg text-sm transition-colors mt-3"
            >
              <Plus class="w-4 h-4 mr-1" />
              افزودن لینک
            </button>
          </div>
        </div>
      </Transition>

      <p v-if="formError" class="text-red-500 text-center mb-4">{{ formError }}</p>
      <p v-if="formSuccess" class="text-green-500 text-center mb-4">{{ formSuccess }}</p>

      <div class="flex justify-end">
        <button
          type="submit"
          :disabled="isSubmitting"
          class="px-6 py-3 bg-blue-600 text-lg hover:bg-blue-700 rounded-xl text-white disabled:bg-gray-500 transition-colors"
        >
          {{ isSubmitting ? 'در حال به‌روزرسانی...' : 'به‌روزرسانی پست' }}
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>