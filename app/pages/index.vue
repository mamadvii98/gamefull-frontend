<template>
  <div class="min-h-screen text-zinc-200">
    
    <div v-if="loading && posts.length === 0" class="max-w-7xl mx-auto lg:px-0 px-5 pt-10">
      <div class="space-y-12">
        <div class="h-[400px] grid lg:grid-cols-3 lg:grid-rows-2 grid-rows-4 grid-cols-1 gap-4 animate-pulse">
          <div class="bg-zinc-800 rounded-2xl" v-for="n in 6" :key="n"></div>
        </div>
        <div class="space-y-4">
          <div class="h-6 bg-zinc-800 rounded w-1/4 animate-pulse"></div>
          <div class="flex gap-4">
            <div v-for="n in 4" :key="n" class="w-1/4 bg-zinc-800 p-4 rounded-xl shadow-lg animate-pulse h-36">
              <div class="h-10 bg-zinc-700 rounded mb-3 w-3/4"></div>
              <div class="h-4 bg-zinc-700 rounded w-full"></div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-12 gap-5">
          <main class="col-span-12 xl:col-span-9 space-y-5">
            <div class="h-6 bg-zinc-800 rounded w-1/5 animate-pulse"></div>
            <article 
              v-for="n in 3" 
              :key="n" 
              class="bg-[#151518] rounded-2xl overflow-hidden shadow-lg animate-pulse"
            >
              <div class="h-64 bg-zinc-700 w-full rounded-t-2xl"></div>
              <div class="p-5 h-40 space-y-3">
                <div class="h-6 bg-zinc-700 rounded w-3/4"></div>
                <div class="h-4 bg-zinc-700 rounded w-full"></div>
                <div class="h-4 bg-zinc-700 rounded w-1/2"></div>
              </div>
            </article>
          </main>
          
          <aside class="hidden xl:block col-span-3 space-y-6 animate-pulse">
            <div class="bg-zinc-800 p-4 rounded-2xl h-64"></div>
            <div class="bg-zinc-800 p-4 rounded-2xl h-48"></div>
          </aside>
        </div>
      </div>
    </div>

    <div v-else>
      <section
        v-if="gamingGalleryPosts.length > 0"
        class="gaming-gallery lg:mb-8 max-w-7xl mx-auto lg:px-0 px-5 mb-48"
      >
        <div class="grid lg:grid-cols-3 grid-cols-1 lg:grid-rows-2 gap-4 h-[400px]">
          <template v-for="(post, index) in gamingGalleryPosts.slice(0, 6)" :key="post.id">
            <NuxtLink
              :to="`/game/${post.slug}`"
              :class="[
                'relative group rounded-2xl overflow-hidden cursor-pointer border border-transparent hover:border-red-500 transition-all duration-300 w-full lg:h-full h-20',
                {
                  'lg:col-start-1 lg:row-start-1 lg:row-span-1': index === 0,
                  'lg:col-start-1 lg:row-start-2 lg:row-span-1': index === 1,
                  'lg:col-start-2 lg:row-start-1 lg:row-span-1': index === 2,
                  'lg:col-start-2 lg:row-start-2 lg:row-span-1': index === 3,
                  'lg:col-start-3 lg:row-start-1 lg:row-span-1': index === 4,
                  'lg:col-start-3 lg:row-start-2 lg:row-span-1': index === 5,
                },
              ]"
            >
              <img
                :src="post.cover_image_url"
                :alt="post.title"
                class="w-full h-full object-cover object-top transition-transform duration-500"
              />
              <div
                class="absolute inset-0 pt-4 bg-black/70 flex items-center justify-start p-3 transition-opacity duration-300"
              >
                <h3
                  class="lg:text-lg text-md text-center w-full text-white flex items-center justify-center line-clamp-2"
                >
                  {{ post.title }}
                </h3>
              </div>
            </NuxtLink>
          </template>
        </div>
      </section>

      <section v-if="sliderPosts.length" class="relative mb-12 max-w-7xl mx-auto lg:px-0 px-5">
        <div class="flex items-center justify-between mb-4">
          <h1 class="text-xl gap-2 flex items-center">
            <ScanSearch />
            پر بازدید ترین ها
          </h1>

          <div class="flex gap-2">
            <div
              id="swiper-prev-btn" 
              class="w-9 h-9 flex items-center justify-center rounded-xl bg-[#1f1f22] hover:bg-zinc-800 transition-all duration-300"
            >
              <ChevronRight class="w-5 h-5" />
            </div>
            <div
              id="swiper-next-btn"
              class="w-9 h-9 flex items-center justify-center rounded-xl bg-[#1f1f22] hover:bg-zinc-800 transition-all duration-300"
            >
              <ChevronLeft class="w-5 h-5" />
            </div>
          </div>
        </div>

        <ClientOnly>
          <Swiper
            :space-between="20"
            :loop="false"
            :navigation="{
              prevEl: '#swiper-prev-btn', 
              nextEl: '#swiper-next-btn', 
            }"
            :breakpoints="{
              640: { slidesPerView: 2 },
              768: { slidesPerView: 3 },
              1024: { slidesPerView: 4 },
              1280: { slidesPerView: 4 },
            }"
            :modules="modules"
            class="rounded-2xl"
            @swiper="onFeaturedSwiper"
          >
            <SwiperSlide
              v-for="post in sliderPosts"
              :key="post.id"
              class="relative overflow-hidden rounded-2xl group cursor-pointer"
            >
              <NuxtLink :to="`/game/${post.slug}`">
                <div class="relative overflow-hidden rounded-2xl">
                  <img
                    :src="post.cover_image_url"
                    :alt="post.title"
                    class="h-32 w-full object-cover object-top rounded-sm"
                  />
                  <div
                    class="inset-0 bg-[#151518] flex items-end justify-start p-4 transition-all duration-300"
                  >
                    <div>
                      <p class="text-sm text-white group-hover:text-red-500 mb-1 truncate lg:w-64 w-72">
                        {{ post.title }}
                      </p>
                      <div class="flex items-center text-xs mt-3 gap-3 text-gray-300">
                        <div class="flex gap-1 items-center">
                          <Eye class="w-4. h-4 -mt-0.5" /> {{ post.view_count || 0 }} بازدید
                        </div>
                        <div class="flex gap-1 items-center">
                          <Heart class="w-4 h-4 text-red-500 -mt-0.5" /> {{ post.like_count || 0 }} لایک
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </NuxtLink>
            </SwiperSlide>
          </Swiper>
          <template #fallback>
            <div class="h-40 w-full bg-zinc-800 rounded-2xl animate-pulse"></div>
          </template>
        </ClientOnly>
      </section>

      <section v-if="blogPosts.length" class="relative mb-12 max-w-7xl mx-auto lg:px-0 px-5">
        <div class="flex items-center justify-between mb-4">
          <h1 class="text-xl gap-2 flex items-center">
            <FileText class="w-5 h-5 -mt-1" />
            آخرین مقالات وبلاگ
          </h1>
          <NuxtLink 
            to="/blog" 
            class="text-sm text-zinc-400 hover:text-red-500 transition-colors"
          >
            مشاهده همه
          </NuxtLink>
        </div>

        <ClientOnly>
          <Swiper
            :space-between="20"
            :loop="false"
            :breakpoints="{
              640: { slidesPerView: 2 },
              768: { slidesPerView: 3 },
              1024: { slidesPerView: 4 },
              1280: { slidesPerView: 4 },
            }"
            :modules="modules"
            class="rounded-2xl"
          >
            <SwiperSlide
              v-for="post in blogPosts"
              :key="post.id"
              class="relative overflow-hidden rounded-2xl group cursor-pointer"
            >
              <NuxtLink :to="`/game/${post.slug}`">
                <div class="relative overflow-hidden rounded-2xl">
                  <img
                    :src="post.cover_image_url"
                    :alt="post.title"
                    class="h-32 w-full object-cover object-top rounded-sm"
                  />
                  <div
                    class="inset-0 bg-[#151518] flex items-end justify-start p-4 transition-all duration-300"
                  >
                    <div>
                      <p class="text-sm text-white group-hover:text-red-500 mb-1 truncate lg:w-64 w-72">
                        {{ post.title }}
                      </p>
                      <div class="flex items-center text-xs mt-3 gap-3 text-gray-300">
                        <div class="flex gap-1 items-center">
                          <Calendar class="w-4 h-4 -mt-0.5" /> {{ formatDate(post.created_at) }}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </NuxtLink>
            </SwiperSlide>
          </Swiper>
          <template #fallback>
            <div class="h-40 w-full bg-zinc-800 rounded-2xl animate-pulse"></div>
          </template>
        </ClientOnly>
      </section>
      <section class="max-w-7xl sticky top-24 mx-auto px-5 lg:px-0 grid grid-cols-12 gap-5">
        <aside
          v-if="(showLeftSidebar && leftSidebarItems.length) || sidebarCategories.left.length"
          class="hidden xl:block col-span-3 space-y-6"
        >
          <div v-if="sidebarCategories.left.length" class="space-y-3 sticky top-24">
            <h2 class="text-lg flex items-center gap-1.5">
              <Tags class="w-5 h-5" />
              دسته بندی بازی ها
            </h2>
            <NuxtLink
              v-for="category in sidebarCategories.left"
              :key="category.slug"
              :to="`/category/${category.slug}`"
              class="relative block rounded-xl shadow-xl overflow-hidden h-[65px] group transition-all duration-300"
            >
              <img
                :src="category.image_url"
                :alt="category.title"
                class="w-full h-full object-cover rounded-3xl absolute inset-0 transition-opacity duration-200"
              />
              <div
                class="absolute inset-0 border rounded-2xl border-zinc-700/30 bg-black/90 shadow-2xl flex items-center justify-start pr-10 transition-all duration-200"
              >
                <span class="text-white text-md z-10">{{ category.title }}</span>
              </div>
            </NuxtLink>
          </div>
          
          <div
            v-for="(item, i) in leftSidebarItems" 
            :key="i"
            class="sticky top-24">
            <h2 class="text-lg flex items-center gap-1.5 mb-3">
              <Megaphone class="w-5 h-5 -mt-0.5" />
              تبلیغات چپ
            </h2>
            <div
              v-for="(item, j) in leftSidebarItems" 
              :key="j"
              class="bg-[#151518] border border-zinc-500/20 rounded-2xl overflow-hidden transition-all duration-300"
            >
              <a :href="item.content_link" target="_blank" class="block">
                <img
                  v-if="item.content_image_url"
                  :src="item.content_image_url"
                  :alt="item.title"
                  class="w-full h-auto object-cover"
                />
                <div
                  v-if="item.content_text"
                  class="px-5 py-4 text-sm text-zinc-100 hover:text-zinc-300 transition-colors duration-300"
                >
                  <span class="flex items-center justify-between">
                    {{ item.content_text }}
                    <ChevronLeft class="-ml-1.5" />
                  </span>
                </div>
              </a>
            </div>
          </div>
        </aside>

        <main
          :class="[
            'col-span-12 space-y-5',
            showLeftSidebar && showRightSidebar
              ? 'xl:col-span-6'
              : (showLeftSidebar && (leftSidebarItems.length || sidebarCategories.left.length)) ||
                (showRightSidebar && (rightSidebarItems.length || sidebarCategories.right.length || upcomingGames.length))
              ? 'xl:col-span-9'
              : 'xl:col-span-12',
          ]"
        >
          <div class="flex items-center justify-between mb-3">
            <h2 class="text-xl gap-2 flex items-center">
              <Gamepad2 />
              جدید ترین ها
            </h2>
            <div class="text-sm text-gray-400">
              نمایش {{ posts.length }} از {{ pagination.totalPosts }} بازی
            </div>
          </div>

          <article
            v-for="post in posts"
            :key="post.id"
            class="bg-[#151518] rounded-2xl overflow-hidden cursor-pointer transition-all duration-500 group"
          >
            <NuxtLink :to="`/game/${post.slug}`">
              <div class="overflow-hidden relative">
                <img
                  :src="post.cover_image_url"
                  :alt="post.title"
                  class="w-full object-top lg:h-64 h-40 object-cover rounded-t-2xl"
                />
                <div
                  class="w-full h-full rounded-t-2xl bg-black/40 group-hover:bg-black/20 absolute top-0"
                ></div>
              </div>
            </NuxtLink>
            <div class="h-40 relative">
              <NuxtLink
                :to="`/game/${post.slug}`"
                class="block px-5 pt-5 lg:text-xl text-md mb-3 group-hover:text-red-500 transition-colors duration-300 truncate"
              >
                {{ post.title }}
              </NuxtLink>
              <p class="text-gray-400 px-5 lg:text-sm text-[13px] leading-relaxed line-clamp-2 mb-4">
                {{ cleanText(post.content) }}
              </p>
              <div class="flex items-center absolute bottom-4 justify-between text-sm text-gray-500">
                <div class="flex items-center gap-3 space-x-reverse pr-5">
                  <span class="flex items-center text-[13px] gap-1.5">
                    <Eye class="w-4 h-4" /> {{ post.view_count || 0 }} بازدید
                  </span>
                  <span class="flex items-center text-[13px] gap-1.5">
                    <Heart class="w-4 h-4" /> {{ post.like_count || 0 }} لایک
                  </span>
                  <span class="flex items-center text-[13px] gap-1.5">
                    <Calendar class="w-4 h-4" /> {{ formatDate(post.created_at) }}
                  </span>
                </div>
              </div>
            </div>
          </article>

          <div v-if="pagination.hasNext" class="text-center">
            <button
              @click="loadMore"
              :disabled="loading"
              class="px-8 py-3 bg-zinc-800 hover:bg-zinc-700 rounded-xl font-medium transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed flex items-center mx-auto"
            >
              <span v-if="loading" class="flex items-center">
                <svg
                  class="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    class="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    stroke-width="4"
                  ></circle>
                  <path
                    class="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                در حال بارگذاری...
              </span>
              <span v-else class="flex items-center">
                نمایش بازی‌ های بیشتر
                <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </span>
            </button>
          </div>

          <div v-else-if="posts.length > 0" class="text-center py-5">
            <div class="text-gray-400 text-sm lg:text-md">🎉 به انتهای لیست رسیدید!</div>
          </div>
        </main>

        <aside
          v-if="(showRightSidebar && rightSidebarItems.length) || sidebarCategories.right.length || upcomingGames.length"
          class="hidden xl:block col-span-3 space-y-6"
        >
          
          <div v-if="upcomingGames.length" class="space-y-3 sticky top-24">
            <h2 class="text-lg flex items-center gap-1.5 mb-3">
              <CalendarClock class="w-5 h-5 -mt-0.5" />
              بازی های مورد انتظار
            </h2>

            <div
              v-for="game in upcomingGames.slice(0, 5)"
              :key="game.id"
              @click="toggleAccordion(game.id)"
              :class="[
                'relative rounded-xl cursor-pointer group select-none',
                'accordion-item', 
                openGameId === game.id 
                    ? 'accordion-open' 
                    : 'accordion-closed'
              ]"
              style="will-change: height;" 
            >
              <img
                :src="game.cover_image_url"
                :alt="game.title"
                class="w-full h-full object-cover absolute inset-0 opacity-80 transition-transform duration-300"
                :class="{
                    'opacity-100': openGameId === game.id, 
                    'opacity-80': openGameId !== game.id
                }"
              />
              
              <div
                class="absolute inset-0 bg-gradient-to-t from-black/95 to-black/50 flex flex-col justify-end p-3 transition-all duration-300"
                :class="{
                    'pb-3': openGameId === game.id, 
                    'pb-3': openGameId !== gameId 
                }"
              >
                
                <h3 
                  class="text-left font-medium line-clamp-1 transition-all duration-300"
                  :class="[
                      openGameId === game.id ? 'text-lg text-zinc-200' : 'text-sm text-zinc-200' 
                  ]"
                >
                  {{ game.title }}
                </h3>

                <div 
                    class="flex justify-between items-center text-xs transition-all duration-300"
                    :class="{ 
                        '': openGameId === game.id, 
                        '': openGameId !== gameId 
                    }"
                >
                  <span class="text-[12px] font-light text-zinc-200">{{ formatDate(game.release_date) }}</span>
                  <span class="text-[10px] text-zinc-300">{{ game.platforms?.join(' . ') }}</span>
                </div>

                <div
                  v-if="daysUntil(game.release_date) !== null"
                  :class="[
                      'absolute top-2 left-2 bg-red-600/50 backdrop-blur text-white text-xs px-2.5 py-1 pt-1.5 rounded-lg transition-all duration-500',
                      openGameId === game.id 
                          ? 'opacity-100 translate-y-0' 
                          : 'opacity-0 translate-y-4 pointer-events-none'
                  ]"
                >
                  {{ daysUntil(game.release_date) }} روز تا انتشار
                </div>

              </div>
            </div>
          </div>

          <div
            v-if="sidebarCategories.right.length"
            class="bg-[#151518] border border-[#1f1f22] rounded-2xl p-4 space-y-3"
          >
            <h2 class="text-lg flex items-center gap-1.5">
              <Tags class="w-5 h-5 -mt-0.5 text-red-500" />
              دسته‌بندی‌های برتر
            </h2>
            <ul class="space-y-3">
              <li
                v-for="category in sidebarCategories.right"
                :key="category.slug"
                class="relative rounded-lg overflow-hidden h-16 group hover:scale-[1.02] transition-transform duration-300 border border-transparent hover:border-red-500/50"
              >
                <NuxtLink :to="`/category/${category.slug}`" class="block w-full h-full">
                  <img
                    :src="category.image_url"
                    :alt="category.title"
                    class="w-full h-full object-cover absolute inset-0 transition-opacity duration-300 opacity-80 group-hover:opacity-50"
                  />
                  <div
                    class="absolute inset-0 bg-black/40 flex items-center px-4 transition-all duration-300"
                  >
                    <span class="text-white text-sm font-medium z-10">{{ category.title }}</span>
                  </div>
                </NuxtLink>
              </li>
            </ul>
          </div>
          
          <div
            v-for="(item, i) in rightSidebarItems"
            :key="i"
            class="sticky top-24"
          >
            <h2 class="text-lg flex items-center gap-1.5 mb-3">
              <Megaphone class="w-5 h-5 -mt-0.5" />
              تبلیغات راست
            </h2>
            <div
              v-for="(item, j) in rightSidebarItems"
              :key="j"
              class="bg-[#151518] border border-[#1f1f22] rounded-2xl overflow-hidden transition-all duration-300"
            >
              <a :href="item.content_link" target="_blank" class="block">
                <img
                  v-if="item.content_image_url"
                  :src="item.content_image_url"
                  :alt="item.title"
                  class="w-full h-auto object-cover"
                />
                <div v-if="item.content_text" class="p-4 text-sm text-gray-300 transition-colors">
                  {{ item.content_text }}
                </div>
              </a>
            </div>
          </div>
        </aside>
      </section>
    </div>
    <div v-if="loading && posts.length === 0" class="h-40"></div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { Swiper, SwiperSlide } from 'swiper/vue'
import { Navigation } from 'swiper/modules'

import {
  ScanSearch,
  ChevronLeft,
  Gamepad2,
  Eye,
  Heart,
  Calendar,
  Megaphone,
  Tags,
  CalendarClock,
  ChevronRight,
  FileText // 🔑 [جدید] آیکون وبلاگ
} from 'lucide-vue-next'

const { $axios } = useNuxtApp() 

const modules = [Navigation]

const prevBtn = ref(null)
const nextBtn = ref(null)

const openGameId = ref(null)

function toggleAccordion(gameId) {
  if (openGameId.value === gameId) {
    return; 
  } else {
    openGameId.value = gameId
  }
}

// 🔑 [Nuxt]: استفاده از runtimeConfig
const config = useRuntimeConfig()
const API_URL = config.public.baseURL || 'https://gamefull.ir' 

function onFeaturedSwiper(swiper) {
  setTimeout(() => {
    swiper.params.navigation.prevEl = '#swiper-prev-btn'
    swiper.params.navigation.nextEl = '#swiper-next-btn'
    swiper.navigation.init()
    swiper.navigation.update()
  }, 0)
}

// Reactive data
const posts = ref([])
// 🔑 [جدید] داده‌های اسلایدر و وبلاگ
const sliderPosts = ref([])
const blogPosts = ref([])
const featuredPosts = ref([])
const popularGames = ref([])
const newestGames = ref([])
const categories = ref([])
const leftSidebarItems = ref([])
const rightSidebarItems = ref([])
const showLeftSidebar = ref(false)
const showRightSidebar = ref(false)
const pagination = ref({ page: 1, hasNext: false, totalPosts: 0 })
const loading = ref(false)
const gamingGalleryPosts = ref([])
const sidebarCategories = ref({ left: [], right: [] })
const upcomingGames = ref([])


// 🔑 [اصلاح شد] این computed property حالا از داده‌های اسلایدر استفاده می‌کند
const sortedPosts = computed(() => {
  // 🔑 [اصلاح شد] منبع داده به sliderPosts تغییر کرد
  if (!sliderPosts.value || sliderPosts.value.length === 0) return [];
  
  // 🔑 [حذف شد] مرتب‌سازی حذف شد، چون API از قبل مرتب‌شده می‌فرستد
  return sliderPosts.value; 
});


// Utility functions
function cleanText(html) {
  if (typeof document === 'undefined') return ''; // 🔑 [Nuxt SSR Fix]
  if (!html) return ''
  const div = document.createElement('div')
  div.innerHTML = html
  return div.textContent || div.innerText || ''
}

function formatDate(dateString) {
  if (!dateString) return ''
  const date = new Date(dateString)
  const options = { year: 'numeric', month: 'long', day: 'numeric' }
  return date.toLocaleDateString('fa-IR', options)
}

function daysUntil(dateString) {
  if (!dateString) return null
  const oneDay = 24 * 60 * 60 * 1000 
  const today = new Date()
  const releaseDate = new Date(dateString)
  
  today.setHours(0, 0, 0, 0)
  releaseDate.setHours(0, 0, 0, 0)

  const diffTime = releaseDate.getTime() - today.getTime()
  const diffDays = Math.ceil(diffTime / oneDay) 
  
  return diffDays > 0 ? diffDays : null
}


function filterByCategory(categoryId) {
  console.log('Filter by category:', categoryId)
}


// -------------------------------------------------------------------------
// 🔑 [Nuxt SSR] - تابع واکشی داده اولیه
// -------------------------------------------------------------------------
async function fetchHomeData(page = 1) {
  loading.value = true
  
  const requests = [
    $axios.get(`${API_URL}/api/home`, { params: { page, limit: 8 } }),
    $axios.get(`${API_URL}/api/site-settings/seo`),
    $axios.get(`${API_URL}/api/upcoming-games`), 
  ];
  
  try {
    const [homeRes, seoRes, upcomingRes] = await Promise.all(requests)

    const homeData = homeRes.data;
    const seoData = seoRes.data;
    const upcomingData = upcomingRes.data;

    // 1. به‌روزرسانی SEO
    if (seoData) {
        useHead({
            title: seoData.seo_site_title || 'گیم فول',
            meta: [
                { name: 'description', content: seoData.seo_site_description || '' },
                { name: 'keywords', content: seoData.seo_site_keywords || '' },
            ],
        });
    }
    
    // 2. به‌روزرسانی بازی‌های مورد انتظار
    upcomingGames.value = upcomingData || [];

    // 3. به‌روزرسانی داده‌های اصلی
    const data = homeData;
    if (page === 1) {
      posts.value = data.posts || []
    } else {
      posts.value.push(...(data.posts || []))
    }

    featuredPosts.value = data.featured || []
    
    // 🔑 [جدید] پر کردن ref های جدید
    sliderPosts.value = data.slider || [] 
    blogPosts.value = data.blogPosts || []

    popularGames.value = data.popularGames || []
    newestGames.value = data.newest || []
    categories.value = data.categories || []
    gamingGalleryPosts.value = data.gamingGallery || []

    sidebarCategories.value = {
      left: data.sidebarCategories?.left || [],
      right: data.sidebarCategories?.right || [],
    }

    showLeftSidebar.value = data.sidebars?.settings?.show_left_sidebar || false
    showRightSidebar.value = data.sidebars?.settings?.show_right_sidebar || false

    leftSidebarItems.value = data.sidebars?.left || []
    rightSidebarItems.value = data.sidebars?.right || []

    pagination.value = {
      page: data.pagination?.currentPage || page,
      hasNext: data.pagination?.hasNext || false,
      totalPosts: data.pagination?.totalPosts || 0,
    }

  } catch (err) {
    console.error('FATAL Home data fetch error:', err)
  } finally {
    loading.value = false

    if (process.client && upcomingGames.value.length > 0 && !openGameId.value) {
      openGameId.value = upcomingGames.value[0].id
    }
  }
}


// -------------------------------------------------------------------------
// 🔑 [Nuxt SSR] - واکشی داده اولیه با useAsyncData
// -------------------------------------------------------------------------

const { data: initialData, error: initialError, pending: initialPending } = await useAsyncData(
    'home-posts', 
    () => fetchHomeData(1)
);

// 💡 منطق Infinite Scroll (loadMore)
async function loadMore() {
  if (pagination.value.hasNext && !loading.value) {
    const nextPage = pagination.value.page + 1
    await fetchHomeData(nextPage)
  }
}

</script>

<style scoped>
/* Utility classes */
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.line-clamp-3 {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Animations */

.fade-in-up {
  animation: fadeInUp 0.8s ease-out;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

/* Custom scrollbar */
::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-track {
  background: #1a1a1a;
}

::-webkit-scrollbar-thumb {
  background: #3b82f6;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #2563eb;
}

/* Glass morphism effect */
.glass-effect {
  backdrop-filter: blur(10px);
  background: rgba(255, 255, 255, 0.1);
}

/* Smooth transitions */
* {
  transition-property: color, background-color, border-color, transform, box-shadow;
  transition-duration: 0.3s;
  transition-timing-function: ease-in-out;
}

/* Focus states */
button:focus,
input:focus {
  outline: 2px solid #3b82f6;
  outline-offset: 2px;
}

/* Loading animation */
@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.animate-pulse {
  animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

/* 🔑 [جدید] استایل‌های سفارشی برای انیمیشن آکاردئون */
.accordion-item {
  transition: height 0.3s ease-in-out;
  overflow: hidden;
}

.accordion-closed {
  height: 64px;
}

.accordion-open {
  height: 130px;
}
</style>