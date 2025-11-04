<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import axios from 'axios'
import LogoDark from '~/assets/images/logo-dark.svg'
import { Menu, X, Search, ChevronDown } from 'lucide-vue-next'
import { RouterLink, useRoute } from 'vue-router'
import SearchModal from './SearchModal.vue'
import { OhVueIcon as VIcon } from 'oh-vue-icons' // 🔑 برای نمایش آیکون‌ها

const route = useRoute()
const API_URL = 'https://gamefull.ir'

// --- State منوی موبایل ---
const isDrawerOpen = ref(false)
const activeSubMenu = ref(null) // برای باز کردن زیرمنو در موبایل

// 🔑 [جدید] State منوی پویا
const menuItems = ref([])

// 🔑 [جدید] State منوی دسکتاپ
const activeDropdown = ref(null)
let hoverTimeout = null // 🔑 برای مدیریت تأخیر در بسته شدن دراپ‌داون

function closeDrawer() {
  isDrawerOpen.value = false
  activeSubMenu.value = null
}

// منطق باز و بسته کردن زیرمنو در موبایل
function toggleSubMenu(itemId) {
  activeSubMenu.value = activeSubMenu.value === itemId ? null : itemId
}

// 🔑 [اصلاح] تابع مدیریت Mouse Enter
function handleMouseEnter(itemId) {
  clearTimeout(hoverTimeout) // 🔑 پاک کردن تایم‌آوت قبلی (برای جلوگیری از تداخل)
  activeDropdown.value = itemId
}

// 🔑 [اصلاح] تابع مدیریت Mouse Leave با تأخیر
function handleMouseLeave() {
  // 💡 تأخیر 150 میلی‌ثانیه‌ای قبل از بستن دراپ‌داون
  hoverTimeout = setTimeout(() => {
    activeDropdown.value = null
  }, 150)
}

// --- واکشی منوی پویا ---
const fetchMenu = async () => {
  try {
    // 🔑 واکشی منو از مسیر عمومی (نیازی به Token نیست)
    const response = await axios.get(`${API_URL}/api/site-settings/menu`)
    menuItems.value = response.data || []
  } catch (error) {
    console.error('Error fetching menu items:', error)
    menuItems.value = []
  }
}

// --- State مودال جستجو و هدر چسبان ---
const isSearchModalOpen = ref(false)
const isSticky = ref(ref(false))

const handleScroll = () => {
  if (window.scrollY > 50) {
    isSticky.value = true
  } else {
    isSticky.value = false
  }
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll)
  fetchMenu()
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
  if (hoverTimeout) clearTimeout(hoverTimeout) // پاکسازی Timeout در هنگام unmount
})
</script>

<template>
  <div
    class="header z-40 transition-all duration-300"
    :class="{
      'relative max-w-7xl mx-auto my-5 lg:px-0 px-5': !isSticky,
      'fixed top-0 left-0 right-0 px-5 bg-zinc-950/70 backdrop-blur':
        isSticky,
    }"
  >
    <div
      class="text-center max-w-7xl mx-auto h-16 flex items-center justify-between transition-all duration-300"
      :class="{
        'rounded-2xl pl-3.5 lg:pr-5 pr-3.5 bg-zinc-900/50 border border-zinc-800/50': !isSticky,
        'border-transparent h-[4.5rem] rounded-2xl': isSticky,
      }"
    >
      <div
        @click="isDrawerOpen = true"
        aria-label="باز کردن منو"
        class="w-9 h-9 rounded-xl lg:hidden block hover:opacity-80 duration-200 text-zinc-300 flex items-center justify-center bg-zinc-800/50 cursor-pointer"
      >
        <Menu class="w-4 h-4" />
      </div>

      <RouterLink to="/" class="flex-shrink-0">
        <img :src="LogoDark" alt="گیم فول" class="h-6" />
      </RouterLink>

      <div class="navs lg:block hidden lg:flex justify-center w-full">
        <div class="flex gap-6">
          <div
            v-for="item in menuItems"
            :key="item.id"
            class="relative group"
            @mouseleave="handleMouseLeave"
          >
            <RouterLink
              v-if="!item.children || item.children.length === 0"
              :to="item.slug"
              :class="[
                'flex gap-2 z-10 py-2 pb-[7px] duration-300 cursor-pointer border border-transparent rounded-xl text-[14px] items-center',
                route.path === item.slug ? 'text-red-500' : 'text-zinc-200 hover:text-red-500',
              ]"
              @mouseenter="handleMouseEnter(null)"
            >
              <v-icon
                v-if="item.icon"
                :name="item.icon.toLowerCase()"
                class="w-4 h-4"
                :stroke-width="2"
              />
              <span class="pt-0.5">{{ item.title }}</span>
            </RouterLink>

            <div
              v-else
              role="button"
              :class="[
                'flex gap-2 z-10 py-2 pb-[7px] duration-300 cursor-pointer border border-transparent rounded-xl text-[14px] items-center',
                activeDropdown === item.id ? 'text-zinc-100' : 'text-zinc-200',
              ]"
              @mouseenter="handleMouseEnter(item.id)"
            >
              <v-icon
                v-if="item.icon"
                :name="item.icon.toLowerCase()"
                class="w-4 h-4"
                :stroke-width="2"
              />
              <span class="pt-0.5">{{ item.title }}</span>
              <ChevronDown
                class="w-4 h-4 transition-transform duration-200 mt-0.5"
                :class="{ 'rotate-180': activeDropdown === item.id }"
              />
            </div>

            <Transition name="fade-leave-to">
              <div
                v-if="item.children && item.children.length && activeDropdown === item.id"
                class="absolute top-full right-0 min-w-[200px] bg-zinc-900 border border-zinc-800 rounded-xl shadow-xl py-2 mt-[1px]"
                @mouseenter="clearTimeout(hoverTimeout)"
                @mouseleave="handleMouseLeave"
              >
                <RouterLink
                  v-for="subItem in item.children"
                  :key="subItem.id"
                  :to="subItem.slug"
                  @click="activeDropdown = null"
                  :class="[
                    'flex items-center gap-2 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800/70 transition-colors',
                    route.path === subItem.slug ? 'bg-zinc-700 text-white' : '',
                  ]"
                >
                  <v-icon v-if="subItem.icon" :name="subItem.icon.toLowerCase()" class="w-4 h-4" />
                  {{ subItem.title }}
                </RouterLink>
              </div>
            </Transition>
          </div>
        </div>
      </div>

      <div class="searchbtn">
        <div
          @click="isSearchModalOpen = true"
          class="w-9 h-9 rounded-xl hover:opacity-80 duration-200 text-zinc-300 flex items-center justify-center bg-zinc-800/50 cursor-pointer"
        >
          <Search class="w-4 h-4" />
        </div>
      </div>

      <Teleport to="body">
        <Transition name="fade">
          <div
            v-if="isDrawerOpen"
            class="fixed inset-0 bg-black/70 backdrop-blur-md z-50"
            @click="closeDrawer"
          ></div>
        </Transition>

        <Transition name="slide-right">
          <div
            v-if="isDrawerOpen"
            class="fixed top-0 right-0 h-full w-72 bg-zinc-950 z-50 p-6 flex flex-col"
          >
            <div class="flex justify-between items-center mb-6 pb-4">
              <img :src="LogoDark" alt="گیم فول" class="h-6" />
              <button
                @click="closeDrawer"
                class="text-zinc-500 hover:text-zinc-400"
                aria-label="بستن منو"
              >
                <X class="w-6 h-6" :stroke-width="2" />
              </button>
            </div>

            <nav class="flex flex-col gap-y-1 overflow-y-auto">
              <template v-for="item in menuItems" :key="item.id">
                <div
                  :class="[
                    'flex flex-col rounded-xl',
                    item.children && item.children.length ? '' : '',
                  ]"
                >
                  <RouterLink
                    v-if="!item.children || item.children.length === 0"
                    :to="item.slug"
                    @click="closeDrawer"
                    :class="[
                      'flex items-center justify-between gap-x-3 px-5 py-3 pb-2.5 text-md rounded-xl',
                      route.path === item.slug ? 'text-red-500' : 'text-gray-200',
                      'pr-5',
                    ]"
                  >
                    <div class="flex items-center gap-3">
                      <v-icon v-if="item.icon" :name="item.icon.toLowerCase()" class="w-5 h-5" />
                      <span>{{ item.title }}</span>
                    </div>
                  </RouterLink>

                  <div
                    v-else
                    @click="toggleSubMenu(item.id)"
                    role="button"
                    :class="[
                      'flex items-center justify-between gap-3 px-5 py-3 pb-2.5 text-md rounded-xl cursor-pointer',
                      activeSubMenu === item.id
                        ? 'text-zinc-200 bg-transparent pr-5'
                        : 'text-zinc-200',
                    ]"
                  >
                    <div class="flex items-center gap-3">
                      <v-icon v-if="item.icon" :name="item.icon.toLowerCase()" class="w-5 h-5" />
                      <span>{{ item.title }}</span>
                    </div>
                    <ChevronDown
                      class="w-4 h-4 transition-transform duration-200"
                      :class="{ 'rotate-180': activeSubMenu === item.id }"
                    />
                  </div>

                  <Transition name="slide-down" class="bg-zinc-900/80 pt-2 rounded-2xl">
                    <div
                      v-if="item.children && item.children.length && activeSubMenu === item.id"
                      class="flex flex-col py-0 pb-2"
                    >
                      <RouterLink
                        v-for="subItem in item.children"
                        :key="subItem.id"
                        :to="subItem.slug"
                        @click="closeDrawer"
                        :class="[
                          'flex items-center gap-x-3 pr-5 pl-5 py-2 text-sm text-zinc-300 hover:bg-zinc-700/30 duration-300 rounded-xl mx-2',
                          route.path === subItem.slug ? 'bg-zinc-700/50 text-white' : '',
                        ]"
                      >
                        <v-icon
                          v-if="subItem.icon"
                          :name="subItem.icon.toLowerCase()"
                          class="w-4 h-4"
                        />
                        <span>{{ subItem.title }}</span>
                      </RouterLink>
                    </div>
                  </Transition>
                </div>
              </template>
            </nav>
          </div>
        </Transition>
      </Teleport>
    </div>
  </div>

  <div v-if="isSticky" class="h-[104px]"></div>

  <SearchModal v-model:isOpen="isSearchModalOpen" />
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

/* انیمیشن کشویی درآور موبایل */
.slide-right-enter-active,
.slide-right-leave-active {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.slide-right-enter-from,
.slide-right-leave-to {
  transform: translateX(100%);
}
</style>
