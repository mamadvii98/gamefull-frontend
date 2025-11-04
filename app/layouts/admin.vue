<script setup>
import { ref } from 'vue'
// 🔑 [اصلاح Nuxt]: استفاده از useAuth که به composables/useAuth.js منتقل شده
const { removeToken } = useAuth() 
// 🔑 [اصلاح Nuxt]: استفاده از useNuxtApp برای دسترسی به router
const { $router } = useNuxtApp()
// 🔑 [اصلاح Nuxt]: استفاده از useRoute برای چک کردن مسیر فعال
const route = useRoute() 

import {
  Gauge,
  FilePenLine,
  ChevronLeft,
  Plus,
  Tags,
  Users,
  PanelRight,
  Settings2,
  LayoutList,
  MessageSquare,
  ShieldAlert,
  Link2Off,
  BookOpenCheck,
  Bug,
  Settings,
  LogOut,
  Menu,
  SquareChartGantt,
  Calendar,
  // 🔑 [Nuxt]: حذف RouterLink, RouterView
} from 'lucide-vue-next'

const isMobileSidebarOpen = ref(false)
const openDropdown = ref(null)

// 3. منو به صورت آرایه‌ای (بدون تغییر)
const menuItems = ref([
  { name: 'داشبورد', to: '/admin/', icon: Gauge },
  {
    name: 'مدیریت محتوا',
    icon: FilePenLine,
    id: 'content',
    children: [
      { name: 'پست‌ های جدید', to: '/admin/add-post', icon: Plus },
      { name: 'مدیریت پست ها', to: '/admin/posts', icon: SquareChartGantt },
      { name: 'دسته بندی ها', to: '/admin/categories', icon: Tags },
      { name: 'بازی‌های مورد انتظار', to: '/admin/upcoming-games', icon: Calendar },
    ],
  },
  {
    name: 'نظرات',
    icon: Users,
    id: 'members',
    children: [{ name: 'دیدگاه ها', to: '/admin/comments', icon: MessageSquare }],
  },
  {
    name: 'گزارش‌ها',
    icon: ShieldAlert,
    id: 'reports',
    children: [
      { name: 'لینک‌های خراب', to: '/admin/reports/broken-links', icon: Link2Off },
      { name: 'مشکلات فنی', to: '/admin/reports/problems', icon: Bug },
    ],
  },
  {
    name: 'مدیریت سایدبار',
    icon: PanelRight,
    id: 'sidebar',
    children: [
      { name: 'تنظیمات کلی', to: '/admin/sidebar/settings', icon: Settings2 },
      { name: 'مدیریت آیتم‌ها', to: '/admin/sidebar/items', icon: LayoutList },
      { name: 'دسته‌بندی‌های سایدبار', to: '/admin/sidebar/categories', icon: BookOpenCheck },
    ],
  },
  {
    name: 'تنظیمات',
    icon: Settings,
    id: 'settings',
    children: [
      { name: 'سئو سایت', to: '/admin/settings/seo', icon: Plus },
      { name: 'شبکه‌ های اجتماعی', to: '/admin/settings/social', icon: Tags },
      { name: 'دکمه شناور (FAB)', to: '/admin/settings/float-social', icon: PanelRight },
      { name: 'مدیریت منو', to: '/admin/settings/menu-settings', icon: Menu },
    ],
  },
])

function toggleDropdown(menuName) {
  if (openDropdown.value === menuName) {
    openDropdown.value = null
  } else {
    openDropdown.value = menuName
  }
}

function handleLogout() {
  removeToken()
  // 🔑 [اصلاح Nuxt]: استفاده از navigateTo برای هدایت امن
  navigateTo('/auth/login') 
}

// 🔑 [جدید] منطق SSR برای باز کردن دراپ داون فعال
onMounted(() => {
    const activeItem = menuItems.value.find(item => 
        item.children && item.children.some(child => route.path.startsWith(child.to))
    );
    if (activeItem) {
        openDropdown.value = activeItem.id;
    }
});
</script>

<template>
  <div class="flex h-screen bg-black text-zinc-200" dir="rtl">
    <ClientOnly>
      <div
        id="backdrop"
        class="backdrop lg:hidden"
        :class="{ 'backdrop-visible': isMobileSidebarOpen }"
        @click="isMobileSidebarOpen = false"
      ></div>
    </ClientOnly>

    <aside
      id="sidebar"
      class="sidebar flex-shrink-0 bg-zinc-950 text-zinc-200 shadow-lg"
      :class="{ 'sidebar-open': isMobileSidebarOpen }"
    >
      <div class="logo flex justify-center items-center w-full h-28">
        <NuxtLink to="/">
          <img class="w-auto h-6" src="/logo-dark.svg" alt="لوگو" /> 
        </NuxtLink>
      </div>

      <nav>
        <template v-for="item in menuItems" :key="item.name">
          <NuxtLink
            v-if="!item.children"
            :to="item.to"
            class="nav-item px-4 py-2 flex items-center gap-4"
            :class="
              route.path === item.to
                ? 'bg-zinc-700/70 text-white' // <-- کلاس Active
                : 'hover:bg-zinc-800/50'
            "
          >
            <div class="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center">
              <component :is="item.icon" class="w-5 h-5" />
            </div>
            <span class="text-[16px]">{{ item.name }}</span>
          </NuxtLink>

          <div v-else class="dropdown-toggle">
            <div
              class="nav-item hover:bg-zinc-800/50 px-4 py-2 justify-between gap-4"
              @click="toggleDropdown(item.id)"
            >
              <div class="flex items-center gap-4">
                <div class="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center">
                  <component :is="item.icon" class="w-5 h-5" />
                </div>
                <span class="text-[16px]">{{ item.name }}</span>
              </div>
              <ChevronLeft
                class="w-4 h-4 arrow-icon transition-transform text-zinc-400"
                :class="{ 'rotate-[90deg] duration-200': openDropdown === item.id }"
              />
            </div>
            <div
              class="dropdown-menu"
              :style="{ 'max-height': openDropdown === item.id ? '500px' : '0' }"
            >
              <div class="flex flex-col text-sm bg-zinc-900/50 py-2">
                <NuxtLink
                  v-for="child in item.children"
                  :key="child.name"
                  :to="child.to"
                  class="px-5 py-2 flex items-center gap-3 transition-all duration-200"
                  :class="
                    route.path.startsWith(child.to) // 🔑 [اصلاح Nuxt]: استفاده از startsWith برای مسیرهای فرزند
                      ? 'bg-zinc-700/30 text-white' // <-- کلاس Active
                      : 'hover:bg-zinc-800/70'
                  "
                >
                  <component :is="child.icon" class="w-4 h-4" />
                  {{ child.name }}
                </NuxtLink>
              </div>
            </div>
          </div>
        </template>

        <div class="mt-10 absolute bottom-3 w-full">
          <div @click="handleLogout" class="nav-item w-full hover:bg-red-900/30 px-4 py-2">
            <div class="w-8 h-8 rounded-lg bg-red-500 text-white flex items-center justify-center">
              <LogOut class="w-5 h-5" />
            </div>
            <span class="mr-3 text-base">خروج</span>
          </div>
        </div>
      </nav>
    </aside>

    <div class="flex-1 flex flex-col">
      <header
        class="mobile-header p-4 flex items-center justify-between lg:hidden bg-zinc-900 shadow-sm border-b border-zinc-800"
      >
        <nuxt-link to="/admin"><h1 class="text-xl font-semibold text-zinc-200">گیم‌پنل</h1></nuxt-link>
        <button
          id="sidebar-toggle-button"
          @click="isMobileSidebarOpen = true"
          class="text-zinc-400 p-2 rounded-lg hover:bg-zinc-800"
        >
          <Menu class="w-6 h-6" />
        </button>
      </header>

      <main class="py-8 overflow-y-auto bg-black">
        <slot /> 
      </main>
    </div>
  </div>
</template>

<style scoped>
/* کدهای CSS شما که به Vue منتقل شده‌اند */

/* تنظیمات کلی سایدبار */
.sidebar {
  transition: all 0.3s ease-in-out;
  box-shadow: 2px 0 5px rgba(0, 0, 0, 0.5); /* سایه واضح‌تر */
  z-index: 50;
  flex-basis: 260px; /* استفاده از Flexbox property */
  flex-shrink: 0;
  /* در حالت دسکتاپ همیشه باز است (width: 260px) */
}

/* آیتم‌های منو */
.nav-item {
  display: flex;
  align-items: center;
  cursor: pointer;
  transition: all 0.2s;
}

/* انیمیشن چرخش آیکون دراپ‌داون */
.arrow-icon {
  transition: transform 0.3s;
}
.rotate-90 {
  transform: rotate(90deg);
}

/* انیمیشن slideToggle برای دراپ‌داون */
.dropdown-menu {
  max-height: 0;
  overflow: hidden;
  transition: max-height 0.3s ease-out;
}

/* --- ریسپانسیو و مدیریت حالت موبایل (زیر 1024px) --- */
#sidebar {
  position: fixed;
  right: 0;
  width: 0; /* در حالت موبایل به صورت پیش‌فرض بسته است */
  overflow: hidden;
  height: 100%;
}

.sidebar-open {
  width: 260px !important;
}

.backdrop {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  z-index: 40;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.3s ease-in-out;
}

.backdrop-visible {
  opacity: 1;
  pointer-events: auto;
}

/* دسکتاپ (بالای 1024px) */
@media (min-width: 1024px) {
  #sidebar {
    /* موقعیت relative تا Flexbox بتواند آن را مدیریت کند */
    position: relative;
    /* عرض ثابت 260px */
    width: 260px !important;
  }
}
</style>