<script setup>
import { ref, watch, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useDebounceFn } from '@vueuse/core'
import axios from 'axios'
import { Search, Loader2 } from 'lucide-vue-next'

// --- Props & Emits ---
// این کامپوننت با v-model:isOpen کار خواهد کرد
defineProps({
  isOpen: Boolean,
})
const emit = defineEmits(['update:isOpen'])

// --- State ---
const searchQuery = ref('') // متن داخل اینپوت جستجو
const results = ref([]) // نتایج برگشتی از API
const isLoading = ref(false) // آیا در حال جستجو هستیم؟

// --- Logic ---
const API_BASE_URL = 'https://gamefull.ir'; // تعریف ثابت

// تابع اصلی که API را صدا می‌زند
const performSearch = async () => {
  if (searchQuery.value.trim().length < 2) {
    results.value = []
    return
  }

  isLoading.value = true
  try {
    const response = await axios.get(`${API_BASE_URL}/api/search`, {
      params: { q: searchQuery.value },
    })
    results.value = response.data
  } catch (err) {
    console.error('خطا در جستجو:', err)
  } finally {
    isLoading.value = false
  }
}

// تابع Debounced (جلوگیری از ارسال درخواست در هر تایپ)
const debouncedSearch = useDebounceFn(performSearch, 300)

// هرگاه متن جستجو تغییر کرد، تابع debounced را اجرا کن
watch(searchQuery, debouncedSearch)

// تابعی برای بستن مودال و پاک کردن نتایج
function closeModal() {
  emit('update:isOpen', false)
  // با تاخیر، نتایج و کوئری را پاک می‌کنیم
  setTimeout(() => {
    searchQuery.value = ''
    results.value = []
  }, 300)
}

// 🔑 مدیریت بستن با کلید Escape (فقط در محیط مرورگر)
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    // از آنجایی که ما به 'isOpen' دسترسی مستقیم نداریم، باید چک کنیم که مودال در DOM باشد.
    if (e.key === 'Escape' && document.body.contains(document.querySelector('.search-modal-container'))) {
      closeModal();
    }
  });
}

// چک می‌کنیم آیا نتیجه‌ای داریم یا نه
const hasResults = computed(() => results.value.length > 0)
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div 
        v-if="isOpen" 
        class="fixed inset-0 bg-black/90 z-50 search-modal-container" 
        @click.self="closeModal"
      ></div>
    </Transition>

    <Transition name="slide-down">
      <div v-if="isOpen" class="fixed inset-0 z-50 flex justify-center pt-16 pb-16 mx-5 sm:pt-20 sm:pb-20 overflow-y-auto">
        <div
          class="bg-zinc-800/60 backdrop-blur-sm shadow-2xl rounded-lg w-full max-w-2xl h-fit min-h-[150px] transition-transform duration-300"
          @click.stop 
        >
          <div class="flex items-center gap-x-2 border-b border-zinc-800 p-4">
            <Search class="w-6 h-6 text-gray-400" />
            <input
              type="text"
              v-model="searchQuery"
              placeholder="جستجوی بازی ..."
              maxlength="30"
              class="w-full bg-transparent text-lg pr-3 pt-[2px] text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              autofocus
            />
            <Loader2 v-if="isLoading" class="w-5 h-5 text-zinc-400 animate-spin" />
            <button
              @click="closeModal"
              class="text-xs text-zinc-400 hover:text-white border border-zinc-700 rounded px-2 py-2 pb-1 cursor-pointer"
            >
              ESC
            </button>
          </div>

          <div class="p-4 overflow-y-auto max-h-[60vh]">
            <div v-if="isLoading && results.length === 0">
              <p class="text-zinc-400 text-center py-4">در حال جستجو...</p>
            </div>
            <div v-else-if="!isLoading && searchQuery.length > 1 && results.length === 0">
              <p class="text-zinc-400 text-center py-4">
                هیچ نتیجه‌ای برای "{{ searchQuery }}" یافت نشد.
              </p>
            </div>
            <div v-else-if="hasResults" class="flex flex-col gap-y-2">
              <RouterLink
                v-for="game in results"
                :key="game.id"
                :to="'/game/' + game.slug"
                @click="closeModal"
                class="flex items-center gap-x-3 p-3 rounded-md hover:bg-zinc-900 transition-colors"
              >
                <img :src="game.cover_image_url" :alt="game.title" class="w-12 h-12 object-cover rounded-md flex-shrink-0" />
                <span class="text-gray-100 text-sm lg:text-lg">{{ game.title }}</span>
              </RouterLink>
            </div>
            <div v-else>
              <p class="text-gray-400 text-center py-4 text-sm">
                برای جستجو، حداقل ۲ کاراکتر وارد کنید.
              </p>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* انیمیشن محو شدن پس‌زمینه */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* انیمیشن افتادن مودال از بالا */
.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.3s ease-out;
}
.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

/* 🔑 استایل اسکرول بار برای بخش نتایج (max-h-[60vh]) */
.max-h-\[60vh\]::-webkit-scrollbar {
  width: 6px;
}
.max-h-\[60vh\]::-webkit-scrollbar-thumb {
  background-color: #52525b; /* zinc-600 */
  border-radius: 3px;
}
.max-h-\[60vh\]::-webkit-scrollbar-track {
  background: #27272a; /* zinc-800 */
}
</style>