<script setup>
import { ref, onMounted, computed } from 'vue'
import axios from 'axios'
import { Check, X, Trash2, Loader2, MessageSquare, AlertTriangle, Search } from 'lucide-vue-next'
const { isAuthenticated } = useAuth()
import { useRouter, RouterLink } from 'vue-router'

const { token } = useAuth()
const router = useRouter()
const API_URL = 'https://gamefull.ir'

definePageMeta({
  layout: 'admin' ,
  middleware: 'auth'
});

const allComments = ref([])
const isLoading = ref(true)
const error = ref(null)
const searchTerm = ref('')

// --- مدیریت پاسخ سریع ---
const replyingToId = ref(null) // ID کامنتی که در حال پاسخ‌دهی به آن هستیم
const replyText = ref('') // متن پاسخ مدیر

// --- مدیریت مودال ---
const isModalOpen = ref(false)
const modalContent = ref({ title: '', text: '' })

// --- توابع واکشی داده ---
const fetchAllComments = async () => {
  isLoading.value = true
  error.value = null
  try {
    const response = await axios.get(`${API_URL}/api/admin/comments`, {
      headers: { Authorization: `Bearer ${token.value}` },
    })
    allComments.value = response.data
  } catch (err) {
    console.error('Error fetching all comments:', err)
    if (err.response && (err.response.status === 401 || err.response.status === 403)) {
      router.push({ name: 'login' })
    }
    error.value = 'خطا در بارگذاری لیست دیدگاه‌ها. (اتصال یا احراز هویت را چک کنید)'
  } finally {
    isLoading.value = false
  }
}

// --- تابع فیلتر و جستجو ---
const filteredComments = computed(() => {
  const term = searchTerm.value.toLowerCase().trim()
  if (!term) {
    return allComments.value
  }

  return allComments.value.filter((comment) => {
    const author = comment.guest_name || comment.author_name || ''
    const content = comment.content || ''
    const gameTitle = comment.game_title || ''

    // جستجو در نام، محتوا و عنوان پست
    return (
      author.toLowerCase().includes(term) ||
      content.toLowerCase().includes(term) ||
      gameTitle.toLowerCase().includes(term)
    )
  })
})

// --- توابع CRUD ---

// ۱. تأیید کامنت
const approveComment = async (commentId) => {
  if (!confirm('آیا مطمئنید که این دیدگاه را تأیید می‌کنید؟')) return
  try {
    await axios.put(
      `${API_URL}/api/admin/comments/${commentId}/approve`,
      {},
      {
        headers: { Authorization: `Bearer ${token.value}` },
      },
    )

    // به‌روزرسانی وضعیت در لیست
    const index = allComments.value.findIndex((c) => c.id === commentId)
    if (index !== -1) {
      allComments.value[index].is_approved = true
    }
  } catch (err) {
    console.error('Approval Error:', err)
    alert('خطا در تأیید دیدگاه.')
  }
}

// ۲. حذف کامنت
const deleteComment = async (commentId) => {
  if (!confirm('آیا مطمئنید که این دیدگاه را حذف می‌کنید؟')) return
  try {
    await axios.delete(`${API_URL}/api/admin/comments/${commentId}`, {
      headers: { Authorization: `Bearer ${token.value}` },
    })
    // حذف از لیست
    allComments.value = allComments.value.filter((c) => c.id !== commentId)
  } catch (err) {
    console.error('Deletion Error:', err)
    alert('خطا در حذف دیدگاه.')
  }
}

// ۳. ثبت پاسخ مدیر
const submitReply = async (parentId, gameId) => {
  if (!replyText.value.trim()) return

  try {
    // ارسال پاسخ به API (توکن مدیر ارسال می‌شود تا در بک‌اند به عنوان مدیر تشخیص داده شود)
    await axios.post(
      `${API_URL}/api/comments`,
      {
        game_id: gameId,
        content: replyText.value.trim(),
        parent_id: parentId,
      },
      {
        headers: { Authorization: `Bearer ${token.value}` },
      },
    )

    replyingToId.value = null // بستن فرم پاسخ
    replyText.value = ''

    // رفرش لیست برای نمایش پاسخ جدید
    await fetchAllComments()
  } catch (err) {
    console.error('Reply submission error:', err)
    alert('خطا در ارسال پاسخ.')
  }
}

// ۴. باز کردن مودال
const openModal = (comment) => {
  modalContent.value.title = `دیدگاه در پست: ${comment.game_title || 'نامشخص'}`
  modalContent.value.text = comment.content
  isModalOpen.value = true
}

onMounted(fetchAllComments)
</script>

<template>
  <div class="p-4 text-zinc-200">
    <h1 class="text-3xl font-bold mb-6 border-b border-zinc-700 pb-2">مدیریت دیدگاه‌ها</h1>

    <div
      class="bg-zinc-900 border border-zinc-800 rounded-xl p-4 mb-6 flex flex-col lg:flex-row justify-between items-center gap-4"
    >
      <div class="relative w-full lg:w-96">
        <input
          type="text"
          v-model="searchTerm"
          placeholder="جستجو در نام کاربر، محتوا یا عنوان بازی..."
          class="w-full p-2 pl-10 bg-zinc-800 border border-zinc-700 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm"
        />
        <Search class="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
      </div>

      <div class="text-sm text-zinc-400">
        مجموع دیدگاه‌ها: <span class="font-bold text-white">{{ allComments.length }}</span>
      </div>
    </div>

    <div v-if="isLoading" class="text-center py-8">
      <Loader2 class="w-6 h-6 animate-spin mx-auto text-blue-400" />
    </div>
    <div v-else-if="error" class="bg-red-900/50 text-red-400 p-4 rounded-lg">{{ error }}</div>

    <div
      v-else-if="filteredComments.length === 0"
      class="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center text-xl text-zinc-400"
    >
      {{
        searchTerm
          ? 'هیچ نتیجه‌ای با جستجوی شما مطابقت نداشت.'
          : 'هیچ دیدگاهی در سیستم ثبت نشده است.'
      }}
    </div>

    <div v-else class="bg-zinc-900 border border-zinc-800 rounded-xl overflow-x-auto">
      <table class="min-w-full divide-y divide-zinc-800">
        <thead class="bg-zinc-800/50">
          <tr>
            <th
              class="px-6 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider w-1/12"
            >
              ID
            </th>
            <th
              class="px-6 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider w-2/12"
            >
              کاربر / زمان
            </th>
            <th
              class="px-6 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider w-4/12"
            >
              متن دیدگاه
            </th>
            <th
              class="px-6 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider w-2/12"
            >
              پست مرتبط
            </th>
            <th
              class="px-6 py-3 text-center text-xs font-medium text-zinc-400 uppercase tracking-wider w-1/12"
            >
              وضعیت
            </th>
            <th
              class="px-6 py-3 text-center text-xs font-medium text-zinc-400 uppercase tracking-wider w-1/12"
            >
              عملیات
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-800">
          <template v-for="comment in filteredComments" :key="comment.id">
            <tr
              :class="[
                comment.is_approved
                  ? 'hover:bg-zinc-800'
                  : 'bg-yellow-900/10 hover:bg-yellow-900/20',
              ]"
            >
              <td class="px-6 py-4 whitespace-nowrap text-sm text-zinc-400">{{ comment.id }}</td>

              <td class="px-6 py-4 text-sm font-medium">
                <span class="block text-white">{{
                  comment.guest_name || comment.author_name || 'مهمان'
                }}</span>
                <span class="block text-xs text-zinc-500 mt-1">
                  {{ new Date(comment.created_at).toLocaleDateString('fa-IR') }}
                </span>
              </td>

              <td
                class="px-6 py-4 text-sm text-zinc-300 max-w-sm cursor-pointer hover:text-blue-400 transition-colors"
                @click="openModal(comment)"
                title="برای دیدن کامل متن کلیک کنید"
              >
                {{ comment.content.substring(0, 80) }}...
              </td>

              <td class="px-6 py-4 text-sm">
                <RouterLink
                  :to="`/game/${comment.game_slug}`"
                  class="text-blue-400 hover:underline cursor-pointer"
                  v-if="comment.game_slug"
                >
                  {{ comment.game_title || 'مشاهده' }}
                </RouterLink>
                <span v-else class="text-zinc-500">پست حذف شده</span>
              </td>

              <td class="px-6 py-4 text-center">
                <span
                  :class="[
                    'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                    comment.is_approved ? 'bg-green-600 text-white' : 'bg-red-600 text-white',
                  ]"
                >
                  <Check v-if="comment.is_approved" class="w-3 h-3 ml-1" />
                  <AlertTriangle v-else class="w-3 h-3 ml-1" />
                  {{ comment.is_approved ? 'تأیید شده' : 'در انتظار' }}
                </span>
              </td>

              <td
                class="px-6 py-4 whitespace-nowrap text-center text-sm font-medium flex justify-center space-x-reverse space-x-2"
              >
                <button
                  v-if="!comment.is_approved"
                  @click="approveComment(comment.id)"
                  title="تأیید"
                  class="p-2 bg-green-600 hover:bg-green-700 rounded-full text-white transition-colors"
                >
                  <Check class="w-4 h-4" />
                </button>
                <button
                  @click="deleteComment(comment.id)"
                  title="حذف"
                  class="p-2 bg-red-500 ml-2 hover:bg-red-600 rounded-full text-white transition-colors"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
                <button
                  @click="replyingToId = comment.id"
                  title="پاسخ"
                  class="p-2 bg-blue-500 hover:bg-blue-600 rounded-full text-white transition-colors"
                >
                  <MessageSquare class="w-4 h-4" />
                </button>
              </td>
            </tr>

            <tr v-if="replyingToId === comment.id" class="bg-zinc-800/50">
              <td colspan="6" class="p-4 border-t border-blue-500">
                <form
                  @submit.prevent="submitReply(comment.id, comment.game_id)"
                  class="flex flex-col gap-2"
                >
                  <textarea
                    v-model="replyText"
                    placeholder="متن پاسخ شما به این دیدگاه..."
                    rows="2"
                    class="w-full p-2 bg-zinc-700 border border-zinc-600 rounded-lg resize-none text-sm"
                    required
                  ></textarea>
                  <div class="flex justify-end gap-2">
                    <button
                      type="button"
                      @click="
                        replyingToId = null;
                        replyText = '';
                      "
                      class="px-4 py-1 bg-zinc-600 hover:bg-zinc-500 rounded-lg text-sm"
                    >
                      انصراف
                    </button>
                    <button
                      type="submit"
                      class="px-4 py-1 bg-blue-600 hover:bg-blue-700 rounded-lg text-white text-sm"
                    >
                      ارسال پاسخ مدیر
                    </button>
                  </div>
                </form>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </div>

  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="isModalOpen"
        class="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
        @click="isModalOpen = false"
      >
        <div
          class="bg-zinc-900 border border-zinc-700 rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          @click.stop
        >
          <div class="p-5 border-b border-zinc-700 flex justify-between items-center">
            <h3 class="text-xl font-bold text-white">{{ modalContent.title }}</h3>
            <button
              @click="isModalOpen = false"
              class="text-zinc-500 hover:text-white transition-colors"
            >
              <X class="w-6 h-6" />
            </button>
          </div>
          <div class="p-5">
            <div
              class="prose prose-invert max-w-none text-zinc-300"
              v-html="modalContent.text"
            ></div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* استایل‌های CSS (انیمیشن‌ها و استایل‌های تیبل) */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

table {
  border-collapse: separate;
  border-spacing: 0;
}
thead th {
  border-top: 1px solid #3f3f46;
  border-bottom: 1px solid #3f3f46;
}

/* استایل برای محتوای HTML درون مودال */
.prose-invert :deep(p),
.prose-invert :deep(ul) {
  color: #d4d4d8;
}
</style>
