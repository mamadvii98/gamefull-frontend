<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
const { isAuthenticated } = useAuth()
import { PanelRight, Settings2 } from 'lucide-vue-next'

const { token } = useAuth()
const API_URL = 'https://gamefull.ir'

definePageMeta({
  layout: 'admin' ,
  middleware: 'auth'
});

const settings = ref({
  show_right_sidebar: false,
  show_left_sidebar: false,
})
const isLoading = ref(true)
const message = ref(null)

const fetchSettings = async () => {
  isLoading.value = true
  try {
    const response = await axios.get(`${API_URL}/api/admin/sidebar/settings`, {
      headers: { Authorization: `Bearer ${token.value}` },
    })
    settings.value = response.data
  } catch (err) {
    console.error(err)
    message.value = { type: 'error', text: 'خطا در واکشی تنظیمات.' }
  } finally {
    isLoading.value = false
  }
}

const saveSettings = async () => {
  isLoading.value = true
  message.value = null
  try {
    await axios.put(`${API_URL}/api/admin/sidebar/settings`, settings.value, {
      headers: { Authorization: `Bearer ${token.value}` },
    })
    message.value = { type: 'success', text: 'تنظیمات با موفقیت ذخیره شد.' }
  } catch (err) {
    console.error(err)
    message.value = { type: 'error', text: 'خطا در ذخیره تنظیمات.' }
  } finally {
    isLoading.value = false
    setTimeout(() => (message.value = null), 3000)
  }
}

onMounted(fetchSettings)
</script>

<template>
  <div>
    <h1 class="text-3xl font-bold mb-6 text-zinc-200 flex items-center gap-3">
      <Settings2 class="w-8 h-8 text-blue-500" />
      تنظیمات کلی سایدبار
    </h1>

    <div v-if="isLoading" class="text-center text-zinc-400">در حال بارگذاری...</div>

    <div v-else class="bg-zinc-900 border border-zinc-800 rounded-lg p-6 max-w-lg">
      <form @submit.prevent="saveSettings" class="space-y-6">
        <label class="flex items-center justify-between cursor-pointer">
          <span class="flex items-center gap-3 text-lg font-medium text-zinc-200">
            <PanelRight class="w-5 h-5" />
            نمایش سایدبار راست
          </span>
          <div class="relative">
            <input type="checkbox" v-model="settings.show_right_sidebar" class="sr-only peer" />
            <div
              class="w-11 h-6 bg-zinc-700 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"
            ></div>
          </div>
        </label>

        <label class="flex items-center justify-between cursor-pointer">
          <span class="flex items-center gap-3 text-lg font-medium text-zinc-200">
            <PanelRight class="w-5 h-5 transform -scale-x-100" />
            نمایش سایدبار چپ
          </span>
          <div class="relative">
            <input type="checkbox" v-model="settings.show_left_sidebar" class="sr-only peer" />
            <div
              class="w-11 h-6 bg-zinc-700 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"
            ></div>
          </div>
        </label>

        <hr class="border-zinc-700" />

        <div class="flex items-center justify-end">
          <button
            type="submit"
            :disabled="isLoading"
            class="bg-blue-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {{ isLoading ? 'در حال ذخیره...' : 'ذخیره تنظیمات' }}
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
  </div>
</template>
