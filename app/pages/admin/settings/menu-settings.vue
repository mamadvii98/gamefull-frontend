<script setup>
import { ref, onMounted, computed } from 'vue'
import { navigateTo } from '#imports'
import axios from 'axios'
import IconPicker from '~/components/IconPicker.vue'
import { useAuth } from '~/composables/useAuth' // مسیر به composable Auth شما

definePageMeta({
  layout: 'admin' ,
  middleware: 'auth'
});

const API_URL = 'https://gamefull.ir/api/admin/menu-settings'

const { token, removeToken } = useAuth()

const menuItems = ref([])
const isLoading = ref(false)
const message = ref(null)
const messageType = ref('success')

// کلاس پیام
const messageClass = computed(() => ({
  'bg-green-500/20 text-green-300 border border-green-500': messageType.value === 'success',
  'bg-red-500/20 text-red-300 border border-red-500': messageType.value === 'error'
}))

// هدر auth
const getConfig = () => {
  const currentToken = token.value
  if (!currentToken) return { headers: { 'Content-Type': 'application/json' } }

  return {
    headers: {
      Authorization: `Bearer ${currentToken}`,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      Pragma: 'no-cache',
      Expires: '0'
    }
  }
}

// مدیریت خطای auth
const handleAuthError = (error) => {
  if (error.response && error.response.status === 401) {
    removeToken()
    navigateTo('/auth/login', { external: true })
  }
}

// تولید id یکتا
const generateId = () =>
  Math.random().toString(36).substring(2, 9) + Date.now().toString(36)

const assignIds = (items) => {
  if (!items || !Array.isArray(items)) return []

  return items.map((item) => ({
    ...item,
    id: item.id || generateId(),
    children: item.children ? assignIds(item.children) : []
  }))
}

// افزودن/حذف آیتم
const addItem = () => {
  menuItems.value.push({
    id: generateId(),
    title: '',
    slug: '',
    icon: '',
    children: []
  })
}

const removeItem = (index) => {
  menuItems.value.splice(index, 1)
}

// افزودن/حذف زیرمنو
const addSubItem = (parentItem) => {
  if (!parentItem.children) parentItem.children = []
  parentItem.children.push({
    id: generateId(),
    title: '',
    slug: '',
    icon: '',
    children: []
  })
}

const removeSubItem = (parentItem, subIndex) => {
  parentItem.children.splice(subIndex, 1)
}

// واکشی منو از API
const fetchMenu = async () => {
  isLoading.value = true
  try {
    const response = await axios.get(API_URL, getConfig())
    console.log('✅ Fetch menu response:', response.data)

    if (Array.isArray(response.data)) {
      menuItems.value = assignIds(response.data)
    } else {
      menuItems.value = []
    }
  } catch (error) {
    console.error('❌ Fetch menu error:', error.response?.data || error.message)
    handleAuthError(error)
    message.value = 'خطا در واکشی منو. لطفا وارد شوید و دوباره امتحان کنید.'
    messageType.value = 'error'
  } finally {
    isLoading.value = false
  }
}

// ذخیره منو
const saveMenu = async () => {
  isLoading.value = true
  message.value = null
  try {
    const cleanPayload = (items) =>
      items
        .filter((item) => item.title && item.slug)
        .map((item) => ({
          title: item.title,
          slug: item.slug,
          icon: item.icon,
          children: item.children ? cleanPayload(item.children) : []
        }))

    const payload = cleanPayload(menuItems.value)
    console.log('📤 Payload to save:', payload)

    if (!payload.length) {
      message.value = 'هیچ آیتمی برای ذخیره وجود ندارد.'
      messageType.value = 'error'
      return
    }

    const response = await axios.post(API_URL, payload, getConfig())
    console.log('✅ Save response:', response.data)
    message.value = response.data.message || 'ساختار منو با موفقیت ذخیره شد.'
    messageType.value = 'success'
  } catch (error) {
    console.error('❌ Save menu error:', error.response?.data || error.message)
    handleAuthError(error)
    message.value = 'خطا در ذخیره منو. لطفا دوباره تلاش کنید.'
    messageType.value = 'error'
  } finally {
    isLoading.value = false
    setTimeout(() => (message.value = null), 5000)
  }
}

onMounted(fetchMenu)
</script>

<template>
  <div class="p-6 text-zinc-200">
    <h1 class="text-2xl font-bold mb-4">مدیریت منوی سایت</h1>
    <hr class="border-zinc-700 mb-6" />

    <div class="bg-zinc-900 rounded-2xl p-6 shadow-lg">
      <div class="flex justify-between items-center mb-4">
        <button
          class="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-lg transition"
          @click="addItem"
        >
          + افزودن آیتم سطح ۱
        </button>

        <button
          class="bg-zinc-700 hover:bg-zinc-600 text-white px-4 py-2 rounded-lg"
          @click="saveMenu"
        >
          ذخیره ساختار منو
        </button>
      </div>

      <div v-if="message" :class="['p-3 rounded mb-4 border', messageClass]">
        {{ message }}
      </div>

      <ul v-if="menuItems.length" class="space-y-3">
        <li
          v-for="(item, index) in menuItems"
          :key="item.id"
          class="bg-zinc-800 p-4 rounded-xl border border-zinc-700"
        >
          <div class="flex justify-between items-center mb-2">
            <div>
              <input
                v-model="item.title"
                class="bg-zinc-900 border border-zinc-700 rounded px-3 py-1 text-sm text-white"
                placeholder="عنوان منو"
              />
              <input
                v-model="item.slug"
                dir="ltr"
                class="bg-zinc-900 border border-zinc-700 rounded px-3 py-1 text-sm text-white ml-2"
                placeholder="آدرس لینک"
              />
            </div>
            <button
              class="text-red-500 hover:text-red-400 text-sm"
              @click="removeItem(index)"
            >
              حذف
            </button>
          </div>

          <ul v-if="item.children && item.children.length" class="ml-6 space-y-2">
            <li
              v-for="(child, cIndex) in item.children"
              :key="child.id"
              class="bg-zinc-900 p-3 rounded-lg border border-zinc-800"
            >
              <div class="flex justify-between items-center">
                <div>
                  <input
                    v-model="child.title"
                    class="bg-zinc-900 border border-zinc-700 rounded px-3 py-1 text-sm text-white"
                    placeholder="عنوان زیرمنو"
                  />
                  <input
                    v-model="child.slug"
                    dir="ltr"
                    class="bg-zinc-900 border border-zinc-700 rounded px-3 py-1 text-sm text-white ml-2"
                    placeholder="آدرس لینک"
                  />
                </div>
                <button
                  class="text-red-500 hover:text-red-400 text-sm"
                  @click="removeSubItem(item, cIndex)"
                >
                  حذف
                </button>
              </div>
            </li>
          </ul>

          <button
            class="mt-3 bg-green-600 hover:bg-green-700 text-white text-sm px-3 py-1 rounded"
            @click="addSubItem(item)"
          >
            + افزودن زیرمنو
          </button>
        </li>
      </ul>

      <div v-else class="text-center text-zinc-500 mt-6">
        هنوز منویی ثبت نشده است.
      </div>
    </div>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
.list-item {
  transition: all 0.3s ease;
}
.drag-handle-main:hover,
.drag-handle-sub:hover {
  cursor: grab;
}
</style>
