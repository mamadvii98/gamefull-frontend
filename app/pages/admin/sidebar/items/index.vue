<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from '#app' // 🔑 [اصلاح Nuxt]
import { navigateTo } from '#imports' // 🔑 [اصلاح Nuxt]
import { LayoutList, Plus, Trash2, Edit, Check, X, PanelRight, Menu } from 'lucide-vue-next'

// 🔑 [Composition Function]: استفاده از useAuth
const { token } = useAuth()
const router = useRouter()
const { $axios } = useNuxtApp() // 🔑 [اصلاح Nuxt]

const API_URL = 'https://gamefull.ir'

definePageMeta({
  layout: 'admin' ,
  middleware: 'auth'
});

const items = ref([]) // این ref اصلی ماست که vuedraggable آن را مرتب می‌کند
const isLoading = ref(true)
const isSavingOrder = ref(false)
const error = ref(null)

const itemTypeMap = {
  ad_image: 'تبلیغ تصویری',
  ad_text: 'تبلیغ متنی',
  custom_cta: 'المان سفارشی (CTA)',
}

const locationMap = {
  right: 'راست',
  left: 'چپ',
}

const fetchItems = async () => {
  isLoading.value = true
  error.value = null
  try {
    // 🔑 [اصلاح Nuxt]: استفاده از $axios
    const response = await $axios.get(`${API_URL}/api/admin/sidebar/items`, {
      headers: { Authorization: `Bearer ${token.value}` },
    })
    items.value = response.data
  } catch (err) {
    error.value = err.response?.data?.message || 'خطا در واکشی آیتم‌ها.'
  } finally {
    isLoading.value = false
  }
}

// [جدید] تابع ذخیره ترتیب
const saveOrder = async () => {
  isSavingOrder.value = true
  try {
    const orderedIds = items.value.map((item) => item.id)

    // 🔑 [اصلاح Nuxt]: استفاده از $axios
    await $axios.put(
      `${API_URL}/api/admin/sidebar/reorder`,
      { orderedIds },
      {
        headers: { Authorization: `Bearer ${token.value}` },
      },
    )
    alert('ترتیب آیتم‌ها با موفقیت ذخیره شد.')
  } catch (err) {
    alert('خطا در ذخیره ترتیب آیتم‌ها. لیست به حالت قبل بازگردانده می‌شود.')
    await fetchItems() // اگر خطا رخ داد، ترتیب قبلی را از دیتابیس واکشی کن
  } finally {
    isSavingOrder.value = false
  }
}

const deleteItem = async (itemId) => {
  if (!confirm('آیا از حذف این آیتم مطمئن هستید؟ این عمل قابل بازگشت نیست.')) return

  try {
    // 🔑 [اصلاح Nuxt]: استفاده از $axios
    await $axios.delete(`${API_URL}/api/admin/sidebar/items/${itemId}`, {
      headers: { Authorization: `Bearer ${token.value}` },
    })
    items.value = items.value.filter((item) => item.id !== itemId)
  } catch (err) {
    alert('خطا در حذف آیتم.')
    console.error(err)
  }
}

onMounted(fetchItems)

</script>

<template>
  <div>
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-3xl font-bold text-zinc-200 flex items-center gap-3">
        <LayoutList class="w-8 h-8 text-blue-500" />
        مدیریت آیتم‌های سایدبار
      </h1>
      <NuxtLink
        to="/admin/sidebar/items/new"
        class="bg-green-600 text-white font-bold py-2 px-5 rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
      >
        <Plus class="w-5 h-5" />
        افزودن آیتم جدید
      </NuxtLink>
    </div>

    <div v-if="isLoading" class="text-center text-zinc-400">در حال بارگذاری...</div>
    <div v-else-if="error" class="text-center text-red-400">{{ error }}</div>
    <div v-else-if="items.length === 0" class="text-center text-zinc-500">هیچ آیتمی یافت نشد.</div>

    <div v-else class="bg-zinc-900 rounded-lg border border-zinc-800">
      <div
        class="flex items-center px-4 py-3 bg-zinc-800 text-zinc-400 text-sm font-medium rounded-t-lg"
      >
        <div class="w-10"></div>
        <div class="flex-1">عنوان</div>
        <div class="w-40">نوع</div>
        <div class="w-24">مکان</div>
        <div class="w-24">وضعیت</div>
        <div class="w-28 text-left">عملیات</div>
      </div>

      <ClientOnly>
        <draggable
          v-model="items"
          item-key="id"
          handle=".drag-handle"
          @end="saveOrder"
          tag="div"
          class="divide-y divide-zinc-800"
        >
          <template #item="{ element: item }">
            <div class="flex items-center px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-800/50">
              <div
                class="w-10 flex justify-center items-center text-zinc-500 cursor-move drag-handle"
              >
                <Menu class="w-5 h-5" />
              </div>

              <div class="flex-1 font-medium">{{ item.title }}</div>

              <div class="w-40">{{ itemTypeMap[item.item_type] || item.item_type }}</div>

              <div class="w-24">
                <span class="flex items-center gap-1">
                  <PanelRight
                    :class="[
                      item.sidebar_location === 'left' ? 'transform -scale-x-100' : '',
                      'w-4 h-4',
                    ]"
                  />
                  {{ locationMap[item.sidebar_location] }}
                </span>
              </div>

              <div class="w-24">
                <span
                  class="px-3 py-1 rounded-full text-xs font-medium"
                  :class="
                    item.is_active ? 'bg-green-500/20 text-green-400' : 'bg-zinc-700 text-zinc-400'
                  "
                >
                  {{ item.is_active ? 'فعال' : 'غیرفعال' }}
                </span>
              </div>

              <div class="w-28 flex gap-2 justify-end">
                <NuxtLink
                  :to="`/admin/sidebar/items/edit/${item.id}`"
                  title="ویرایش"
                  class="p-2 rounded-md text-yellow-500 hover:bg-yellow-500/20 transition-colors"
                >
                  <Edit class="w-5 h-5" />
                </NuxtLink>
                <button
                  @click="deleteItem(item.id)"
                  title="حذف"
                  class="p-2 rounded-md text-red-500 hover:bg-red-500/20 transition-colors"
                >
                  <Trash2 class="w-5 h-5" />
                </button>
              </div>
            </div>
          </template>
        </draggable>
        <template #fallback>
          <div v-if="!loading" class="space-y-4 py-8">
            <div v-for="n in 3" :key="n" class="h-10 bg-zinc-800/70 rounded-xl animate-pulse"></div>
          </div>
        </template>
      </ClientOnly>

      <div
        v-if="isSavingOrder"
        class="text-center py-3 text-sm text-blue-400 border-t border-zinc-800"
      >
        در حال ذخیره ترتیب جدید...
      </div>
    </div>
  </div>
</template>

<style scoped>
/* کدهای CSS شما که به Vue منتقل شده‌اند */
.drag-handle:hover {
  cursor: grab;
}
.sortable-ghost {
  opacity: 0.5;
  background: #27272a;
}
</style>