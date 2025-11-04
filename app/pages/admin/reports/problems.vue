<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import {
  Bug,
  Trash2,
  CheckCircle,
  Clock,
  ExternalLink,
  Eye, // <-- آیکون جدید
} from 'lucide-vue-next'
import BaseModal from '~/components/BaseModal.vue' // <-- ایمپورت مودال

const { token , isAuthenticated } = useAuth()
const API_URL = 'https://gamefull.ir'

definePageMeta({
  layout: 'admin' ,
  middleware: 'auth'
});

const reports = ref([])
const isLoading = ref(true)
const error = ref(null)

// --- [جدید] State برای مودال نمایش توضیحات ---
const showDescriptionModal = ref(false)
const selectedDescription = ref('')

// --- [جدید] تابع باز کردن مودال ---
function openDescriptionModal(desc) {
  selectedDescription.value = desc
  showDescriptionModal.value = true
}

// تابع کمکی برای فرمت تاریخ
const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString('fa-IR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// واکشی گزارش‌ها
const fetchReports = async () => {
  isLoading.value = true
  error.value = null
  try {
    const response = await axios.get(`${API_URL}/api/admin/reports/problems`, {
      headers: { Authorization: `Bearer ${token.value}` },
    })
    reports.value = response.data
  } catch (err) {
    error.value = 'خطا در واکشی گزارش‌ها.'
    console.error(err)
  } finally {
    isLoading.value = false
  }
}

// تغییر وضعیت گزارش
const toggleReportStatus = async (report) => {
  const newStatus = report.status === 'pending' ? 'resolved' : 'pending'
  try {
    const response = await axios.put(
      `${API_URL}/api/admin/reports/problems/${report.id}`,
      { status: newStatus },
      {
        headers: { Authorization: `Bearer ${token.value}` },
      },
    )
    // به‌روزرسانی گزارش در لیست
    const index = reports.value.findIndex((r) => r.id === report.id)
    if (index !== -1) {
      reports.value[index] = response.data.report
    }
  } catch (err) {
    alert('خطا در به‌روزرسانی وضعیت.')
    console.error(err)
  }
}

// حذف گزارش
const deleteReport = async (reportId) => {
  if (!confirm('آیا از حذف این گزارش مطمئن هستید؟')) return
  try {
    await axios.delete(`${API_URL}/api/admin/reports/problems/${reportId}`, {
      headers: { Authorization: `Bearer ${token.value}` },
    })
    // حذف گزارش از لیست
    reports.value = reports.value.filter((r) => r.id !== reportId)
  } catch (err) {
    alert('خطا در حذف گزارش.')
    console.error(err)
  }
}

onMounted(fetchReports)
</script>

<template>
  <div>
    <h1 class="text-3xl font-bold mb-6 text-zinc-200 flex items-center gap-3">
      <Bug class="w-8 h-8 text-green-500" />
      گزارش مشکلات فنی
    </h1>

    <div v-if="isLoading" class="text-center text-zinc-400">در حال بارگذاری...</div>
    <div v-else-if="error" class="text-center text-red-400">{{ error }}</div>
    <div v-else-if="reports.length === 0" class="text-center text-zinc-500">
      هیچ گزارشی یافت نشد.
    </div>

    <div v-else class="overflow-x-auto bg-zinc-900 rounded-lg border border-zinc-800">
      <table class="w-full min-w-[800px] text-sm text-right">
        <thead class="bg-zinc-800 text-zinc-400">
          <tr>
            <th class="p-4">پست مربوطه</th>
            <th class="p-4">توضیحات مشکل</th>
            <th class="p-4">تاریخ</th>
            <th class="p-4">وضعیت</th>
            <th class="p-4">عملیات</th>
          </tr>
        </thead>
        <tbody class="text-zinc-300">
          <tr
            v-for="report in reports"
            :key="report.id"
            class="border-b border-zinc-800 hover:bg-zinc-800/50"
          >
            <td class="p-4">
              <a
                :href="`/games/${report.game_slug}`"
                target="_blank"
                class="hover:text-yellow-400 flex items-center gap-1.5"
                title="مشاهده پست"
              >
                {{ report.game_title || 'پست حذف شده' }}
                <ExternalLink class="w-3.5 h-3.5" />
              </a>
            </td>

            <td class="p-4 text-center">
              <button
                v-if="report.description"
                @click="openDescriptionModal(report.description)"
                class="p-2 rounded-md text-blue-400 hover:bg-blue-500/20"
                title="مشاهده توضیحات"
              >
                <Eye class="w-5 h-5" />
              </button>
              <span v-else class="text-zinc-500">---</span>
            </td>

            <td class="p-4 whitespace-nowrap">{{ formatDate(report.created_at) }}</td>
            <td class="p-4">
              <span
                class="px-3 py-1 rounded-full text-xs font-medium"
                :class="
                  report.status === 'pending'
                    ? 'bg-yellow-500/20 text-yellow-400'
                    : 'bg-green-500/20 text-green-400'
                "
              >
                {{ report.status === 'pending' ? 'در انتظار' : 'حل شده' }}
              </span>
            </td>
            <td class="p-4 flex gap-2">
              <button
                @click="toggleReportStatus(report)"
                :title="report.status === 'pending' ? 'تغییر به حل شده' : 'تغییر به در انتظار'"
                class="p-2 rounded-md transition-colors"
                :class="
                  report.status === 'pending'
                    ? 'text-green-500 hover:bg-green-500/20'
                    : 'text-yellow-500 hover:bg-yellow-500/20'
                "
              >
                <CheckCircle v-if="report.status === 'pending'" class="w-5 h-5" />
                <Clock v-else class="w-5 h-5" />
              </button>
              <button
                @click="deleteReport(report.id)"
                title="حذف گزارش"
                class="p-2 rounded-md text-red-500 hover:bg-red-500/20 transition-colors"
              >
                <Trash2 class="w-5 h-5" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>

  <BaseModal v-model="showDescriptionModal" title="توضیحات مشکل">
    <div class="space-y-4">
      <p class="text-sm text-zinc-400">توضیحاتی که کاربر در مورد مشکل ارسال کرده است:</p>
      <textarea
        readonly
        :value="selectedDescription"
        rows="10"
        class="w-full px-4 py-3 text-sm text-zinc-200 outline-none bg-zinc-800/50 border border-zinc-700 rounded-xl resize-none"
      ></textarea>
    </div>
  </BaseModal>
</template>
