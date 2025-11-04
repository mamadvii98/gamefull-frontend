<script setup>
import { ref, onMounted, computed, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import axios from 'axios'
import {
  Download,
  Link,
  MessageSquare,
  Heart,
  Eye,
  Copy,
  Calendar,
  ChevronRight,
  ChevronLeft,
  HelpCircle,
  ShieldAlert,
  QrCode,
  Bug,
  Send,
  Plus, 
  X, 
  Video,
  FileText,
} from 'lucide-vue-next'
import CommentItem from '~/components/CommentItem.vue'
import BaseModal from '~/components/BaseModal.vue'
import QrcodeVue from 'qrcode.vue'
import SidebarItem from '~/components/SidebarItem.vue'

const route = useRoute() 
const slug = route.params.slug
const API_URL = 'https://gamefull.ir'

// --- State and Data ---
const post = ref(null)
const isLoading = ref(true)
const error = ref(null)
const commentText = ref('')
const guestName = ref('')
const commentSuccessMessage = ref(null)
const comments = ref([])

const replyingTo = ref(null)
const replyText = ref('')
const replyingToAuthorName = ref(null)

const isLiked = ref(false)
const likeMessage = ref(null)
const activeDownloadBoxId = ref(null)

const copyMessage = ref(null)

// صفحه‌بندی کامنت‌ها
const currentPage = ref(1)
const totalPages = ref(1)
const totalComments = ref(0)
const isLoadingComments = ref(false)

// --- State سایدبار ---
const sidebarSettings = ref({ show_right_sidebar: false, show_left_sidebar: false })
const sidebarItems = ref([])

// --- State سیستم تب ---
// 🔑 [تغییر] پیش‌فرض بر اساس منطق fetchPostData تنظیم خواهد شد
const activeTab = ref('about') 
const tabContainerRef = ref(null)
const indicatorStyle = ref({})

// --- Computed Properties ---

const filePassword = computed(() => {
    return post.value?.file_password || 'رمز عبور ندارد'; 
});

const showRightSidebar = computed(() => sidebarSettings.value.show_right_sidebar)
const showLeftSidebar = computed(() => sidebarSettings.value.show_left_sidebar)

const rightSidebarItems = computed(() =>
  sidebarItems.value.filter((item) => item.sidebar_location === 'right' && item.is_active),
)
const leftSidebarItems = computed(() =>
  sidebarItems.value.filter((item) => item.sidebar_location === 'left' && item.is_active),
)

const mainContentClass = computed(() => {
  if (showRightSidebar.value && showLeftSidebar.value) {
    return 'lg:max-w-4xl' 
  }
  if (showRightSidebar.value || showLeftSidebar.value) {
    return 'lg:max-w-5xl' 
  }
  return 'lg:max-w-6xl' 
})

const hasActiveDownloadBoxes = computed(() => {
  if (!post.value || !post.value.downloadBoxes) return false
  return post.value.downloadBoxes.length > 0
})

// [اصلاح شده] Computed Property برای تبدیل لینک تریلر
const embedTrailerUrl = computed(() => {
  if (!post.value || !post.value.trailer_url) {
    return null
  }
  try {
    const url = new URL(post.value.trailer_url)
    
    // مدیریت یوتیوب
    if (url.hostname === 'www.youtube.com' || url.hostname === 'youtube.com') {
      const videoId = url.searchParams.get('v')
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}`
      }
    }
    // مدیریت youtu.be
    if (url.hostname === 'youtu.be') {
      const videoId = url.pathname.substring(1)
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}`
      }
    }
    
    // 🔑 مدیریت آپارات با فرمت embed صحیح
    if (url.hostname === 'www.aparat.com' || url.hostname === 'aparat.com') {
      let videoId = null;
      if (url.pathname.includes('/v/')) {
        const pathParts = url.pathname.split('/')
        videoId = pathParts[pathParts.indexOf('v') + 1]
      } else if (url.pathname.includes('/videohash/')) {
        const pathParts = url.pathname.split('/')
        videoId = pathParts[pathParts.indexOf('videohash') + 1]
      }

      if (videoId) {
        return `https://www.aparat.com/video/video/embed/videohash/${videoId}/vt/frame`
      }
    }

  } catch (e) {
    console.error('Invalid trailer URL provided:', post.value.trailer_url, e)
    return null
  }
  
  if (post.value.trailer_url.includes('embed')) {
      return post.value.trailer_url;
  }
  
  return null
})


// --- State مودال‌ها ---
const showGuideModal = ref(false)
const showQrModal = ref(false)
const showBrokenLinkModal = ref(false)
const showProblemModal = ref(false)

// --- State فرم گزارش لینک خراب ---
const reportBrokenLink = ref({
  currentLink: '', 
  linksList: [], 
  description: '',
  message: null,
  messageType: 'success',
  isLoading: false,
})

// --- State فرم گزارش مشکل ---
const reportProblem = ref({
  description: '',
  message: null,
  messageType: 'success',
  isLoading: false,
})

// --- Writable Computed Property ---
const activeCommentText = computed({
  get() {
    return replyingTo.value ? replyText.value : commentText.value
  },
  set(newValue) {
    if (replyingTo.value) {
      replyText.value = newValue
    } else {
      commentText.value = newValue
    }
  },
})

// --- Comment Tree Builder Logic ---
const buildCommentTree = (flatList) => {
  const map = {}
  const tree = []

  flatList.forEach((comment) => {
    comment.author_name = comment.author_name || comment.guest_name || 'مهمان'
    if (comment.guest_name === 'مدیر وبسایت') {
      comment.author_name = 'مدیر وبسایت'
    }

    map[comment.id] = { ...comment, children: [] }
  })

  flatList.forEach((comment) => {
    if (comment.parent_comment_id && map[comment.parent_comment_id]) {
      map[comment.parent_comment_id].children.push(map[comment.id])
    } else {
      tree.push(map[comment.id])
    }
  })

  return tree
}

// --- Fetching Data & Logic ---

const fetchApprovedComments = async (gameId, page = 1) => {
  try {
    isLoadingComments.value = true
    const response = await axios.get(`${API_URL}/api/games/${gameId}/comments?page=${page}`)

    comments.value = buildCommentTree(response.data.comments)
    currentPage.value = response.data.pagination.currentPage
    totalPages.value = response.data.pagination.totalPages
    totalComments.value = response.data.pagination.totalComments
  } catch (error) {
    console.error('Error fetching approved comments:', error)
  } finally {
    isLoadingComments.value = false
  }
}

const changePage = (page) => {
  if (page < 1 || page > totalPages.value) return
  currentPage.value = page
  fetchApprovedComments(post.value.id, page)

  setTimeout(() => {
    document.getElementById('comments-section')?.scrollIntoView({ behavior: 'smooth' })
  }, 100)
}

const checkUserLikeStatus = async (gameId) => {
  try {
    const response = await axios.get(`${API_URL}/api/games/${gameId}/like-status`)
    isLiked.value = response.data.is_liked
  } catch (err) {
    console.error('Error fetching like status:', err)
  }
}

const incrementViewCount = async (gameId) => {
  try {
    await axios.post(`${API_URL}/api/games/${gameId}/view`)
    if (post.value) {
      post.value.view_count = (post.value.view_count || 0) + 1
    }
  } catch (err) {
    console.error('Error incrementing view count:', err)
  }
}

const clearLikeMessage = () => {
  setTimeout(() => (likeMessage.value = null), 5000)
}

const toggleLike = async () => {
  if (!post.value) return
  likeMessage.value = null

  try {
    const action = isLiked.value ? 'unlike' : 'like'
    const endpoint = `${API_URL}/api/games/${post.value.id}/${action}`

    const response = await axios.post(endpoint)

    isLiked.value = !isLiked.value
    post.value.like_count = response.data.new_like_count

    likeMessage.value = {
      type: 'success',
      text: response.data.message,
    }
  } catch (err) {
    if (err.response && (err.response.status === 409 || err.response.status === 404)) {
      likeMessage.value = {
        type: 'error',
        text: err.response.data.message || 'خطا در عملیات لایک/آن‌لایک.',
      }
    } else {
      console.error('Error toggling like:', err)
      likeMessage.value = {
        type: 'error',
        text: err.response?.data?.message || 'خطا در سرور هنگام لایک.',
      }
    }
  }

  clearLikeMessage()
}

const setDownloadBox = (boxId) => {
  activeDownloadBoxId.value = boxId
}

const copyPassword = async () => {
  const passwordToCopy = filePassword.value;

  if (!passwordToCopy || passwordToCopy === 'رمز عبور ندارد') return;

  try {
    await navigator.clipboard.writeText(passwordToCopy)
    copyMessage.value = 'رمز عبور کپی شد!'
    setTimeout(() => {
      copyMessage.value = null
    }, 3000)
  } catch (err) {
    console.error('خطا در کپی کردن:', err)
    copyMessage.value = 'خطا در کپی! لطفا به صورت دستی کپی کنید.'
    setTimeout(() => {
      copyMessage.value = null
    }, 3000)
  }
}

const fetchPostData = async () => {
  isLoading.value = true
  error.value = null
  try {
    // 🔑 [تغییر] API شما باید is_download_post را برگرداند
    const [postResponse, sidebarResponse] = await Promise.all([
      axios.get(`${API_URL}/api/games/${slug}`),
      axios.get(`${API_URL}/api/sidebar-content`),
    ])

    post.value = postResponse.data

    if (post.value.downloadBoxes && post.value.downloadBoxes.length > 0) {
      activeDownloadBoxId.value = post.value.downloadBoxes[0].id
    }
    
    // 🔑 [اصلاح شده] تنظیم تب فعال پیش‌فرض بر اساس نوع پست
    if (post.value.is_download_post) {
      // اگر پست دانلودی است، اولویت با دانلود
      if (post.value.downloadBoxes && post.value.downloadBoxes.length > 0) {
        activeTab.value = 'download'
      } else if (post.value.about_game && post.value.about_game.trim() !== '') {
        activeTab.value = 'about'
      } else if (post.value.trailer_url) {
        activeTab.value = 'trailer'
      }
    } else {
      // اگر پست وبلاگی است، اولویت با "درباره بازی"
      if (post.value.about_game && post.value.about_game.trim() !== '') {
        activeTab.value = 'about'
      }
      // (تب دانلود و تریلر نمایش داده نمی‌شوند)
    }


    const gameTitle = post.value.title || 'جزئیات بازی'
    document.title = `${gameTitle} - گیم فول`

    const description = post.value.about_game.substring(0, 160)

    let metaDescription = document.querySelector('meta[name="description"]')
    if (!metaDescription) {
      metaDescription = document.createElement('meta')
      metaDescription.name = 'description'
      document.head.appendChild(metaDescription)
    }
    metaDescription.content = description.trim()

    sidebarSettings.value = sidebarResponse.data.settings
    sidebarItems.value = sidebarResponse.data.items

    await fetchApprovedComments(post.value.id, 1)
    await checkUserLikeStatus(post.value.id)
    await incrementViewCount(post.value.id)
  } catch (err) {
    console.error('Error fetching post data:', err)
    error.value = 'پست مورد نظر یافت نشد یا خطا در بارگذاری رخ داده است.'
  } finally {
    isLoading.value = false
  }
}

const handleReply = (commentId, authorName) => {
  replyingTo.value = commentId
  replyingToAuthorName.value = authorName
  document.getElementById('comment-form').scrollIntoView({ behavior: 'smooth' })
}

const submitComment = async () => {
  commentSuccessMessage.value = null
  const finalContent = activeCommentText.value
  const parentId = replyingTo.value

  if (!finalContent.trim()) return

  try {
    const response = await axios.post(`${API_URL}/api/comments`, {
      game_id: post.value.id,
      content: finalContent,
      guest_name: guestName.value || null,
      parent_id: parentId,
    })

    commentSuccessMessage.value =
      response.data.message || 'دیدگاه شما با موفقیت ثبت شد و منتظر تأیید مدیر است.'

    activeCommentText.value = ''
    guestName.value = ''
    replyingTo.value = null
    replyingToAuthorName.value = null
    replyText.value = ''

    setTimeout(() => (commentSuccessMessage.value = null), 5000)

    if (response.data.comment.is_approved) {
      await fetchApprovedComments(post.value.id, currentPage.value)
    }
  } catch (err) {
    console.error('Comment submission error:', err)
    alert(err.response?.data?.message || 'خطا در ثبت دیدگاه.')
  }
}

// --- توابع ارسال فرم‌های گزارش ---

function resetFormMessage(formRef) {
  setTimeout(() => {
    formRef.value.message = null
  }, 5000)
}

const addLinkToList = () => {
  const link = reportBrokenLink.value.currentLink.trim()
  if (link) {
    if (!reportBrokenLink.value.linksList.includes(link)) {
      reportBrokenLink.value.linksList.push(link)
    }
    reportBrokenLink.value.currentLink = '' 
  }
}

const removeLink = (index) => {
  reportBrokenLink.value.linksList.splice(index, 1)
}

const submitBrokenLinkReport = async () => {
  if (reportBrokenLink.value.linksList.length === 0 && !reportBrokenLink.value.description.trim()) {
    reportBrokenLink.value.messageType = 'error'
    reportBrokenLink.value.message = 'لطفا حداقل یک لینک یا توضیحات را وارد کنید.'
    resetFormMessage(reportBrokenLink)
    return
  }

  reportBrokenLink.value.isLoading = true
  reportBrokenLink.value.message = null

  try {
    const response = await axios.post(`${API_URL}/api/reports/broken-link`, {
      game_id: post.value.id,
      broken_links: reportBrokenLink.value.linksList, 
      description: reportBrokenLink.value.description,
    })

    reportBrokenLink.value.messageType = 'success'
    reportBrokenLink.value.message = response.data.message
    reportBrokenLink.value.linksList = [] 
    reportBrokenLink.value.description = ''
  } catch (err) {
    reportBrokenLink.value.messageType = 'error'
    reportBrokenLink.value.message = err.response?.data?.message || 'خطا در ارسال گزارش.'
  } finally {
    reportBrokenLink.value.isLoading = false
    resetFormMessage(reportBrokenLink)
  }
}

const submitProblemReport = async () => {
  if (!reportProblem.value.description.trim()) {
    reportProblem.value.messageType = 'error'
    reportProblem.value.message = 'لطفا توضیحات مشکل را وارد کنید.'
    resetFormMessage(reportProblem)
    return
  }

  reportProblem.value.isLoading = true
  reportProblem.value.message = null

  try {
    const response = await axios.post(`${API_URL}/api/reports/problem`, {
      game_id: post.value.id,
      description: reportProblem.value.description,
    })

    reportProblem.value.messageType = 'success'
    reportProblem.value.message = response.data.message
    reportProblem.value.description = ''
  } catch (err) {
    reportProblem.value.messageType = 'error'
    reportProblem.value.message = err.response?.data?.message || 'خطا در ارسال گزارش.'
  } finally {
    reportProblem.value.isLoading = false
    resetFormMessage(reportProblem)
  }
}

const BASE_URL = 'https://gamefull.ir'

const updateMetaTags = () => {
  if (!post.value) return

  const game = post.value
  const fullUrl = `${API_URL}/game/${game.slug}`

  const fullCanonicalUrl = `${BASE_URL}${route.path}` 

  const description = game.meta_description || game.about_game.substring(0, 160)
  const keywords = game.meta_keywords || game.category_names.join(', ')

  let canonicalLink = document.querySelector('link[rel="canonical"]')
  if (!canonicalLink) {
    canonicalLink = document.createElement('link')
    canonicalLink.rel = 'canonical'
    document.head.appendChild(canonicalLink)
  }
  canonicalLink.href = fullCanonicalUrl

  let metaDescription = document.querySelector('meta[name="description"]')
  if (!metaDescription) {
    metaDescription = document.createElement('meta')
    metaDescription.name = 'description'
    document.head.appendChild(metaDescription)
  }
  metaDescription.content = description.trim()

  let metaKeywords = document.querySelector('meta[name="keywords"]')
  if (!metaKeywords) {
    metaKeywords = document.createElement('meta')
    metaKeywords.name = 'keywords'
    document.head.appendChild(metaKeywords)
  }
  metaKeywords.content = keywords.trim()

  const schemaData = {
    '@context': 'https://schema.org',
    '@type': 'Game', 
    headline: game.title,
    description: description.trim(),
    image: `${API_URL}${game.cover_image_url}`,
    datePublished: game.created_at,
    dateModified: game.updated_at || game.created_at,
    author: {
      '@type': 'Organization', 
      name: 'gamefull', 
    },
    publisher: {
      '@type': 'Organization',
      name: 'گیم فول',
      logo: {
        '@type': 'ImageObject',
        url: `${API_URL}/logo-dark.svg`, 
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': fullUrl,
    },
  }

  let schemaScript = document.querySelector('script[type="application/ld+json"]')
  if (schemaScript) {
    schemaScript.remove()
  }

  schemaScript = document.createElement('script')
  schemaScript.setAttribute('type', 'application/ld+json')
  schemaScript.textContent = JSON.stringify(schemaData, null, 2)
  document.head.appendChild(schemaScript)

  console.log('Meta Tags and Schema Updated for:', game.title)
}

// --- منطق انیمیشن تب‌ها (کپسولی) ---
const updateIndicator = async () => {
  await nextTick() 
  if (!tabContainerRef.value) return

  const activeTabEl = tabContainerRef.value.querySelector('.active-tab-button')
  
  if (activeTabEl) {
    indicatorStyle.value = {
      top: `${activeTabEl.offsetTop}px`,
      height: `${activeTabEl.offsetHeight}px`,
      left: `${activeTabEl.offsetLeft}px`,
      width: `${activeTabEl.offsetWidth}px`,
      opacity: 1, 
    }
  } else {
    indicatorStyle.value = {
      opacity: 0, 
    }
  }
}

watch(activeTab, updateIndicator)

watch(post, async (newPost) => {
  if (newPost) {
    await nextTick() 
    updateIndicator()
  }
}, { deep: true })


onMounted(() => {
  fetchPostData()
  updateMetaTags()
})
</script>

<template>
  <main class="text-zinc-200 bg-[#09090b] min-h-screen" dir="rtl">
    <Transition name="slide-fade">
      <div
        v-if="likeMessage"
        :class="[
          'p-4 rounded-2xl shadow-2xl text-sm font-medium transition-all duration-300 fixed bottom-6 right-6 z-50 w-72 backdrop-blur-lg',
          likeMessage.type === 'success'
            ? 'bg-gradient-to-r from-green-600/90 to-green-700/90 border border-green-400/30 text-white'
            : 'bg-gradient-to-r from-red-600/90 to-red-700/90 border border-red-400/30 text-white',
        ]"
      >
        <div class="flex items-center gap-3">
          <div
            class="w-2 h-2 rounded-full animate-pulse"
            :class="likeMessage.type === 'success' ? 'bg-green-300' : 'bg-red-300'"
          ></div>
          {{ likeMessage.text }}
        </div>
      </div>
    </Transition>

    <div v-if="post" class="relative">
      <div class="relative w-full h-full overflow-hidden">
        <div class="relative lg:h-full max-w-4xl mx-auto lg:px-9 px-5 flex flex-col justify-end">

          <nav class="mb-4 w-full flex justify-start">
            <div
              class="flex w-full text-xs items-center gap-2 lg:text-sm lg:w-fit"
            >
              <a href="/" class="text-zinc-400 hover:text-red-500 transition-colors"
                >صفحه اصلی</a
              >
              <ChevronLeft class="w-3 h-3 text-zinc-600" />
              
              <nuxt-link 
                :to="post.is_download_post ? '/games' : '/blog'" 
                class="text-zinc-400 hover:text-red-500 transition-colors"
              >
                {{ post.is_download_post ? 'بازی ها' : 'بلاگ' }}
              </nuxt-link>
              
              <ChevronLeft class="w-3 h-3 text-zinc-600" />
              <span class="text-white font-medium truncate w-48 lg:w-fit">{{ post.title }}</span>
            </div>
          </nav>

          <div class="cover relative">
            <img
              :src="post.cover_image_url"
              alt="تصویر پس زمینه"
              class="w-full h-72 lg:h-72 object-cover object-center rounded-2xl"
            />

            <button
              @click="toggleLike"
              class="backdrop-blur-xl lg:hidden block shadow-xl z-10 border-none absolute top-3 left-3 rounded-xl px-3.5 py-2 pt-2.5 cursor-pointer border flex items-center gap-2 transition-all"
              :class="[
                isLiked
                  ? 'bg-red-800/80'
                  : 'bg-zinc-900/70',
              ]"
            >
              <Heart
                :class="[
                  'w-4 h-4 transition-all',
                  isLiked ? 'text-red-500 fill-red-500' : 'text-zinc-200',
                ]"
              />
              <span class="text-xs pt-0.5">{{ post.like_count || 0 }} لایک</span>
            </button>

            <div class="lg:block lg:mt-3 hidden absolute top-[20%] z-10 w-full">
              <h1
                class="text-xl mt-6 lg:text-4xl text-center text-white leading-tight lg:mb-2 drop-shadow-2xl"
              >
                {{ post.title }}
              </h1>

              <div class="w-full flex justify-center">
                <div
                  class="text-[13px] lg:text-sm text-zinc-300 text-center max-w-3xl backdrop-blur-sm lg:bg-zinc-900/50 rounded-2xl lg:p-4"
                  v-html="post.about_game"
                ></div>
              </div>
            </div>

            <div class="absolute top-20 z-10 lg:hidden block">
              <h1
                class="text-xl mt-5 lg:text-4xl text-center text-white leading-tight lg:mb-6 mb-1 drop-shadow-2xl"
              >
                {{ post.title }}
              </h1>
              <div class="w-full flex justify-center px-5">
                <div
                  class="text-[12px] p-2 lg:text-sm text-zinc-100 text-center max-w-3xl backdrop-blur-sm bg-zinc-900/40 rounded-2xl lg:p-4 lg:border border-zinc-700/30"
                  v-html="post.about_game"
                ></div>
              </div>
            </div>

            <div
              class="bg w-full h-full bg-gradient-to-t from-[#09090b]/95 to-[#09090b]/50 absolute top-0 rounded-xl"
            ></div>

            <div
              class="flex absolute bottom-3 right-3.5 lg:hidden block flex-wrap justify-between items-center gap-4"
            >
              <div class="flex gap-4">
                <div class="flex items-center gap-1.5 hover:bg-zinc-900/70 transition-all group">
                  <Calendar class="w-4 h-4 text-zinc-300 duration-200 transition-transform" />
                  <span class="text-xs font-medium pt-1">{{
                    new Date(post.created_at).toLocaleDateString('fa-IR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })
                  }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <MessageSquare
                    class="w-4 h-4 text-zinc-300 duration-200 transition-transform"
                  />
                  <span class="text-xs font-medium pt-1">{{ totalComments }} دیدگاه</span>
                </div>
                <div class="flex items-center gap-1.5">
                  <Eye class="w-5 h-5 text-zinc-300 duration-200 mt-0.5 transition-transform" />
                  <span class="text-xs font-medium pt-1">{{ post.view_count || 0 }} بازدید</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="w-full max-w-screen-xl mx-auto lg:px-0 px-5 py-5 lg:flex lg:gap-6 -mt-5 lg:-mt-0">
        <aside v-if="showRightSidebar" class="hidden lg:block w-full lg:w-1/4 space-y-5">
          <SidebarItem v-for="item in rightSidebarItems" :key="item.id" :item="item" />
        </aside>

        <div class="w-full space-y-5 mx-auto transition-all duration-300" :class="mainContentClass">
          <div class="lg:flex lg:block hidden flex-wrap justify-between items-center gap-4">
            <div class="flex gap-3">
              <div
                class="backdrop-blur-xl bg-zinc-900/50 rounded-2xl px-5 py-3 border border-zinc-700/50 flex items-center gap-3 hover:bg-zinc-900/70 transition-all group"
              >
                <Calendar class="w-5 h-5 text-zinc-300 duration-200 transition-transform" />
                <span class="text-sm font-medium pt-1">{{
                  new Date(post.created_at).toLocaleDateString('fa-IR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })
                }}</span>
              </div>
              <div
                class="backdrop-blur-xl bg-zinc-900/50 rounded-2xl px-5 py-3 border border-zinc-700/50 flex items-center gap-3 hover:bg-zinc-900/70 transition-all group"
              >
                <MessageSquare class="w-5 h-5 text-zinc-300 duration-200 transition-transform" />
                <span class="text-sm font-medium pt-1">{{ totalComments }} دیدگاه</span>
              </div>
              <div
                class="backdrop-blur-xl bg-zinc-900/50 rounded-2xl px-5 py-3 border border-zinc-700/50 flex items-center gap-3 hover:bg-zinc-900/70 transition-all group"
              >
                <Eye class="w-5 h-5 text-zinc-300 duration-200 mt-0.5 transition-transform" />
                <span class="text-sm font-medium pt-0.5">{{ post.view_count || 0 }} بازدید</span>
              </div>
            </div>
            <button
              @click="toggleLike"
              class="backdrop-blur-xl rounded-2xl px-5 py-3 cursor-pointer border flex items-center gap-3 transition-all hover:opacity-70"
              :class="[
                isLiked
                  ? 'bg-red-500/20 border-red-500/50 hover:bg-red-500/30'
                  : 'bg-zinc-900/50 border-zinc-700/50 hover:bg-zinc-900/70',
              ]"
            >
              <Heart
                :class="[
                  'w-5 h-5 transition-all',
                  isLiked ? 'text-red-500 fill-red-500 animate-pulse' : 'text-zinc-400',
                ]"
              />
              <span class="text-sm font-medium pt-0.5">{{ post.like_count || 0 }} لایک</span>
            </button>
          </div>

          <article
            v-if="post.content"
            class="bg-gradient-to-br from-zinc-900/50 to-zinc-900/30 rounded-3xl p-5 lg:p-6 lg:px-7 border border-zinc-800/50 backdrop-blur-sm"
          >
            <div class="prose prose-invert text-justify text-sm leading-6 tracking-wide prose-lg max-w-none" v-html="post.content"></div>
          </article>

          <div class="space-y-0" v-if="post.about_game || (hasActiveDownloadBoxes && post.is_download_post) || (embedTrailerUrl && post.is_download_post)">
            
            <div
              class="backdrop-blur-sm rounded-xl relative"
              ref="tabContainerRef"
            >
              <div
                class="absolute z-0 bg-zinc-700/80 rounded-lg shadow-inner shadow-black/20 transition-all duration-300 ease-out"
                :style="indicatorStyle"
                style="opacity: 0"
              ></div>

              <div class="flex items-center gap-1 lg:gap-2 relative z-10">

                <button
                  v-if="hasActiveDownloadBoxes && post.is_download_post"
                  @click="activeTab = 'download'"
                  :class="[
                    'flex-1 lg:flex-initial flex items-center justify-center gap-2 py-2.5 lg:px-4 px-3 rounded-lg text-xs lg:text-sm transition-colors duration-300',
                    activeTab === 'download'
                      ? 'text-white active-tab-button bg-zinc-900'
                      : 'text-zinc-400 hover:text-white',
                  ]"
                >
                  <Download class="w-4 h-4" />
                  <span>بخش دانلود</span>
                </button>
                
                <button
                v-if="post.about_game"
                @click="activeTab = 'about'"
                :class="[
                  'flex-1 lg:flex-initial flex items-center justify-center gap-2 py-2.5 lg:px-4 px-3 rounded-lg text-xs lg:text-sm transition-colors duration-300',
                  activeTab === 'about'
                    ? 'text-white active-tab-button bg-zinc-900'
                    : 'text-zinc-400 hover:text-white',
                ]"
              >
                <FileText class="w-4 h-4" />
                <span>{{ post.is_download_post ? 'خلاصه بازی' : 'خلاصه مطلب' }}</span>
                </button>
                
                <button
                  v-if="embedTrailerUrl && post.is_download_post"
                  @click="activeTab = 'trailer'"
                  :class="[
                    'flex-1 lg:flex-initial flex items-center justify-center gap-2 py-2.5 lg:px-4 px-3 rounded-lg text-xs lg:text-sm transition-colors duration-300',
                    activeTab === 'trailer'
                      ? 'text-white active-tab-button bg-zinc-900'
                      : 'text-zinc-400 hover:text-white',
                  ]"
                >
                  <Video class="w-4 h-4" />
                  <span>تریلر بازی</span>
                </button>
              </div>
            </div>

            <div>
              <Transition name="tab-content" mode="out-in">
                
                <div v-if="activeTab === 'about'" key="about">
                  <article class="mt-3">
                    <div
                      class="text-[13px] lg:text-sm bg-zinc-900/50 text-zinc-300 p-5 border border-zinc-800/50 rounded-2xl"
                      v-html="post.about_game"
                    ></div>
                  </article>
                </div>

                <div v-else-if="activeTab === 'download' && post.is_download_post" key="download" class="mt-3">
                  <div class="space-y-4"> 
                    <section
                      v-if="hasActiveDownloadBoxes"
                      class="bg-gradient-to-br from-zinc-950/30 to-zinc-900/50 rounded-2xl lg:p-8 p-4 lg:p-10 border border-zinc-800/50 backdrop-blur-sm relative overflow-hidden"
                    >
                      <div
                        class="absolute top-0 right-0 w-96 h-96 bg-zinc-500/5 rounded-full blur-3xl"
                      ></div>
                      <div class="relative z-10">
                        <div
                          class="flex lg:items-center lg:flex-row flex-col lg:justify-between gap-3 mb-5"
                        >
                          <div class="flex items-center gap-3 lg:-mt-7 mb-2 lg:mb-0">
                            <div
                              class="bg-gradient-to-br from-red-500 to-red-600 p-3 rounded-2xl shadow-lg shadow-red-500/30"
                            >
                              <Download class="w-5 h-5 text-white" />
                            </div>
                            <h3 class="text-2xl text-transparent text-zinc-200">باکس دانلود</h3>
                          </div>
                          <div class="flex gap-3 items-center">
                            <div class="flex lg:w-fit w-full relative flex-col">
                              <label for="" class="text-sm mb-2">رمز عبور فایل</label>
                              <input
                                id="file-pass-input"
                                type="text"
                                :value="copyMessage ? copyMessage : filePassword"
                                readonly
                                class="lg:w-64 w-full pr-4 pl-10 pt-[12px] pb-[11px] text-sm bg-zinc-900 rounded-lg text-zinc-200 transition-colors outline-none cursor-pointer"
                                @click="copyPassword"
                              />
                              <button
                                @click="copyPassword"
                                class="flex-shrink-0 p-2 flex items-center justify-center w-8 absolute top-[34px] left-1.5 h-8 gap-2 bg-zinc-700 text-white text-sm rounded-lg transition-all duration-200 hover:opacity-80"
                              >
                                <Copy class="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                        <div class="flex flex-wrap gap-3 mb-4 mt-2">
                          <button
                            v-for="box in post.downloadBoxes"
                            :key="box.id"
                            @click="setDownloadBox(box.id)"
                            :class="[
                              'py-2.5 px-5 rounded-xl text-sm outline-none border-none transition-all duration-300',
                              activeDownloadBoxId === box.id
                                ? 'bg-zinc-700 text-white'
                                : 'bg-zinc-800/50 text-zinc-400 hover:bg-zinc-700/50 border-none',
                            ]"
                          >
                            {{ box.title }}
                          </button>
                        </div>
                        <div v-for="box in post.downloadBoxes" :key="box.id">
                          <Transition name="slide-up">
                            <div v-if="activeDownloadBoxId === box.id" class="space-y-4">
                              <h4
                                class="text-md text-zinc-200 mb-2 flex items-center gap-2"
                              >
                                <div
                                  class="w-1 h-6 bg-gradient-to-b from-red-500 to-red-600 rounded-full"
                                ></div>
                                لینک‌ های دانلود
                                <span class="text-red-500">{{ box.title }}</span>
                              </h4>
                              <div
                                v-for="link in box.links"
                                :key="link.id"
                                class="group bg-zinc-900/40 hover:bg-zinc-900/70 rounded-2xl p-3 border border-zinc-800/50 hover:border-zinc-800 duration-200 transition-all"
                              >
                                <div
                                  class="flex items-center justify-between gap-3 flex-wrap"
                                >
                                  <div class="flex items-center gap-2.5 flex-1">
                                    <div
                                      class="bg-zinc-800 group-hover:bg-zinc-700 duration-300 rounded-xl p-3"
                                    >
                                      <Link class="w-4 h-4 text-red-500" />
                                    </div>
                                    <div class="flex flex-col gap-0">
                                      <span
                                        class="text-sm font-medium text-zinc-300"
                                        >{{ link.part_name }}</span
                                      >
                                      <span class="text-xs text-zinc-500"
                                        >حجم : {{ link.part_size_text }}</span
                                      >
                                    </div>
                                  </div>
                                  <a
                                    :href="link.url"
                                    target="_blank"
                                    class="bg-gradient-to-r text-sm from-zinc-600 to-zinc-700 text-white py-2 px-5 rounded-xl flex items-center gap-2"
                                  >
                                    <Download class="w-4 h-4" />
                                    <span>دانلود</span>
                                  </a>
                                </div>
                              </div>
                            </div>
                          </Transition>
                        </div>
                      </div>
                    </section>

                    <section
                      v-if="hasActiveDownloadBoxes"
                      class="grid grid-cols-2 lg:grid-cols-4 gap-4"
                    >
                      <button
                        @click="showGuideModal = true"
                        class="flex items-center justify-center gap-3 lg:text-sm text-xs font-medium py-3 lg:px-5 px-3 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:border-zinc-700 transition-all hover:scale-105"
                      >
                        <HelpCircle class="w-4 h-4 text-yellow-500" />
                        راهنمای دانلود
                      </button>
                      <button
                        @click="showBrokenLinkModal = true"
                        class="flex items-center justify-center gap-3 lg:text-sm text-xs font-medium py-3 lg:px-5 px-3 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:border-zinc-700 transition-all hover:scale-105"
                      >
                        <ShieldAlert class="w-4 h-4 text-red-500" />
                        گـزارش خرابی لینـک
                      </button>
                      <button
                        @click="showQrModal = true"
                        class="flex items-center justify-center gap-3 lg:text-sm text-xs font-medium py-3 lg:px-5 px-3 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:border-zinc-700 transition-all hover:scale-105"
                      >
                        <QrCode class="w-4 h-4 text-blue-500" />
                        مشاهده QR
                      </button>
                      <button
                        @click="showProblemModal = true"
                        class="flex items-center justify-center gap-3 lg:text-sm text-xs font-medium py-3 lg:px-5 px-3 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:border-zinc-700 transition-all hover:scale-105"
                      >
                        <Bug class="w-4 h-4 text-green-500" />
                        گزارش مشکل
                      </button>
                    </section>
                  </div>
                </div>
                
                <div v-else-if="activeTab === 'trailer' && post.is_download_post" key="trailer" class="mt-3">
                  <div v-if="embedTrailerUrl" class="aspect-video bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-5">
                    <iframe
                      :src="embedTrailerUrl"
                      frameborder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowfullscreen
                      class="w-full h-full rounded-2xl shadow-lg"
                    ></iframe>
                  </div>
                  <div v-else class="text-center py-16 text-zinc-400">
                    <Video class="w-12 h-12 mx-auto mb-4 text-zinc-500" />
                    <p class="text-lg">تریلری برای این بازی یافت نشد.</p>
                  </div>
                </div>
                
              </Transition>
            </div>
          </div>
          <section class="space-y-6 mt-8" id="comments-section">
            <div class="flex items-center justify-between mb-5">
              <h2 class="text-3xl lg:text-2xl text-[25px] flex items-center gap-2">
                <div
                  class="w-1.5 h-8 bg-gradient-to-b from-red-500 to-red-500 rounded-full"
                ></div>
                نظرات
                <span class="text-zinc-500 lg:text-lg text-sm">({{ totalComments }} نظر)</span>
              </h2>
            </div>
            <form
              @submit.prevent="submitComment"
              class="bg-gradient-to-br from-zinc-900/70 to-zinc-900/40 rounded-3xl p-6 lg:p-8 border border-zinc-800/50 backdrop-blur-sm"
              id="comment-form"
            >
              <h3 class="text-xl text-zinc-200 mb-6">
                <span v-if="replyingToAuthorName">پاسخ به دیدگاه {{ replyingToAuthorName }}</span>
                <span v-else>نظر خود را بنویسید</span>
              </h3>
              <Transition name="fade">
                <div
                  v-if="commentSuccessMessage"
                  class="p-4 bg-green-500/20 border border-green-500/50 text-green-400 rounded-xl mb-6 flex items-center gap-3"
                >
                  <div class="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  {{ commentSuccessMessage }}
                </div>
              </Transition>
              <div class="space-y-5">
                <div>
                  <label for="guestName" class="block mb-2 text-sm font-medium text-zinc-400"
                    >نام شما</label
                  >
                  <input
                    type="text"
                    id="guestName"
                    v-model="guestName"
                    required
                    class="w-full px-5 py-3 text-sm outline-none bg-zinc-800/50 border border-zinc-800 focus:border-red-500 rounded-xl transition-colors backdrop-blur-sm"
                    placeholder="مثال: علی محمدی"
                  />
                </div>
                <div>
                  <label for="commentText" class="block mb-2 text-sm font-medium text-zinc-400"
                    >متن دیدگاه</label
                  >
                  <textarea
                    id="commentText"
                    v-model="activeCommentText"
                    rows="5"
                    class="w-full px-5 py-3 text-sm outline-none bg-zinc-800/50 border border-zinc-800 focus:border-red-500 rounded-xl resize-none transition-colors backdrop-blur-sm"
                    required
                    placeholder="نظر خود را اینجا بنویسید..."
                  ></textarea>
                </div>
                <div class="flex gap-3 justify-end">
                  <button
                    v-if="replyingTo"
                    type="button"
                    @click="
                      replyingTo = null;
                      replyingToAuthorName = null;
                      replyText = '';
                    "
                    class="bg-zinc-700 hover:bg-zinc-600 text-white py-3 px-8 rounded-xl transition-all"
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    class="bg-zinc-800 text-sm text-white py-3 px-10 rounded-xl cursor-pointer duration-300 hover:opacity-85"
                  >
                    ارسال دیدگاه
                  </button>
                </div>
              </div>
            </form>
            <div v-if="isLoadingComments" class="text-center py-16">
              <div
                class="inline-block w-12 h-12 border-4 border-zinc-800 border-t-yellow-500 rounded-full animate-spin"
              ></div>
              <p class="mt-4 text-zinc-400">در حال بارگذاری دیدگاه‌ها...</p>
            </div>
            <div v-else-if="comments.length === 0" class="text-center py-16">
              <div class="text-6xl mb-4">💬</div>
              <p class="text-zinc-500 text-lg">هنوز نظری ثبت نشده است</p>
              <p class="text-zinc-600 text-sm mt-2">اولین نفری باشید که نظر می‌دهد!</p>
            </div>
            <div v-else class="space-y-5">
              <CommentItem
                v-for="comment in comments"
                :key="comment.id"
                :comment="comment"
                :depth="0"
                :on-reply="handleReply"
              />
            </div>
            <Transition name="fade">
              <div
                v-if="totalPages > 1"
                class="flex justify-center items-center gap-3 mt-12 flex-wrap"
              >
                <button
                  @click="changePage(currentPage - 1)"
                  :disabled="currentPage === 1"
                  :class="[
                    'lg:px-4 px-3 lg:pl-5 pl-4 py-2 rounded-xl  transition-all flex items-center gap-2',
                    currentPage === 1
                      ? 'bg-zinc-900/30 text-zinc-700 cursor-not-allowed border border-zinc-800'
                      : 'bg-zinc-900/50 text-zinc-200 hover:bg-zinc-800 border border-zinc-700 hover:scale-105',
                  ]"
                >
                  <ChevronRight class="w-4 h-4" />
                  <span>قبلی</span>
                </button>
                <div class="flex gap-2 flex-wrap justify-center">
                  <button
                    v-for="page in totalPages"
                    :key="page"
                    @click="changePage(page)"
                    :class="[
                      'min-w-[48px] h-10 rounded-xl  transition-all',
                      currentPage === page
                        ? 'bg-gradient-to-r from-zinc-600 to-zinc-700 text-white'
                        : 'bg-zinc-900/50 text-zinc-300 hover:bg-zinc-800 border border-zinc-700',
                    ]"
                  >
                    {{ page }}
                  </button>
                </div>
                <button
                  @click="changePage(currentPage + 1)"
                  :disabled="currentPage === totalPages"
                  :class="[
                    'lg:px-4 px-3 lg:pl-5 pl-4 py-2 rounded-xl transition-all flex items-center gap-2',
                    currentPage === totalPages
                      ? 'bg-zinc-900/30 text-zinc-700 cursor-not-allowed border border-zinc-800'
                      : 'bg-zinc-900/50 text-zinc-200 hover:bg-zinc-800 border border-zinc-700',
                  ]"
                >
                  <span>بعدی</span>
                  <ChevronLeft class="w-4 h-4" />
                </button>
              </div>
            </Transition>
          </section>
        </div>

        <aside v-if="showLeftSidebar" class="hidden lg:block w-full lg:w-1/4 space-y-5">
          <SidebarItem v-for="item in leftSidebarItems" :key="item.id" :item="item" />
        </aside>

        <aside v-if="showRightSidebar" class="hidden w-full space-y-5 mt-5">
          <SidebarItem v-for="item in rightSidebarItems" :key="item.id" :item="item" />
        </aside>
        <aside v-if="showLeftSidebar" class="hidden w-full space-y-5 mt-5">
          <SidebarItem v-for="item in leftSidebarItems" :key="item.id" :item="item" />
        </aside>
      </div>
    </div>
  </main>

  <BaseModal 
    :is-open="showGuideModal" 
    @close="showGuideModal = false" 
    title="راهنمای دانلود و استفاده از فایل‌ها"
  >
    <div class="space-y-4 text-sm leading-relaxed prose prose-invert max-w-none">
      <p>
        اگر نرم افزار مدیریت دانلود ندارید، قبل از دانلود هرگونه فایلی، یک نرم افزار مدیریت دانلود
        مانند IDM و یا FlashGet نصب کنید.
      </p>
      <p>
        برای دانلود، به روی عبارت “دانلود” کلیک کنید و منتظر بمانید تا پنجره مربوطه ظاهر شود سپس محل
        ذخیره شدن فایل را انتخاب کنید و منتظر بمانید تا دانلود تمام شود.
      </p>
      <p>
        در صورت بروز مشکل در دانلود فایل ها تنها کافی است از طریق دکمه "گزارش خرابی لینک" در پایین
        بخش دانلود، ما را مطلع سازید.
      </p>
      <p>
        فایل های قرار داده شده برای دانلود به منظور کاهش حجم و دریافت سریعتر فشرده شده اند، برای
        خارج سازی فایل ها از حالت فشرده از نرم افزار Winrar و یا مشابه آن استفاده کنید.
      </p>
      <p>
        چنانچه در مقابل لینک دانلود عبارت بخش اول، دوم و … مشاهده کردید تمام بخش ها می بایستی حتماً
        دانلود شود تا فایل قابل استفاده باشد.
      </p>
      <p>
        کلمه رمز جهت بازگشایی فایل فشرده عبارت
        <span class="text-red-500">www.gamefull.com</span> می باشد. (دقت کنید که این رمز در باکس
        دانلود نیز موجود است). تمامی حروف را می بایستی به صورت کوچک تایپ کنید و در هنگام تایپ به
        وضعیت EN/FA کیبورد خود توجه داشته باشید همچنین بهتر است کلمه رمز را تایپ کنید و از
        Copy-Paste آن بپرهیزید.
      </p>
      <p>
        چنانچه در هنگام خارج سازی فایل از حالت فشرده با پیغام CRC مواجه شدید، در صورتی که کلمه رمز
        را درست وارد کرده باشید. فایل به صورت خراب دانلود شده است و می بایستی مجدداً آن را دانلود
        کنید.
      </p>
      <p>
        فایل های کرک به دلیل ماهیت عملکرد در هنگام استفاده ممکن است توسط آنتی ویروس ها به عنوان فایل
        خطرناک شناسایی شوند در این گونه مواقع به صورت موقت آنتی ویروس خود را غیر فعال کنید.
      </p>
    </div>
  </BaseModal>

  <BaseModal 
    :is-open="showQrModal" 
    @close="showQrModal = false" 
    title="اسکن QR Code لینک صفحه"
  >
    <div class="flex flex-col items-center justify-center gap-4">
      <div class="p-4 bg-white rounded-lg">
        <QrcodeVue
          :value="post.slug ? `${API_URL}/games/${post.slug}` : API_URL"
          :size="200"
          level="H"
        />
      </div>
      <p class="text-zinc-400 text-sm">برای اشتراک‌گذاری، کد را با گوشی خود اسکن کنید.</p>
    </div>
  </BaseModal>

  <BaseModal 
    :is-open="showBrokenLinkModal" 
    @close="showBrokenLinkModal = false" 
    title="گزارش خرابی لینک دانلود"
  >
    <form @submit.prevent="submitBrokenLinkReport" class="space-y-5">
      <Transition name="fade">
        <div
          v-if="reportBrokenLink.message"
          class="p-3 rounded-lg text-sm"
          :class="
            reportBrokenLink.messageType === 'success'
              ? 'bg-green-500/20 text-green-400'
              : 'bg-red-500/20 text-red-400'
          "
        >
          {{ reportBrokenLink.message }}
        </div>
      </Transition>

      <div>
        <label for="brokenLinkInput" class="block mb-2 text-sm font-medium text-zinc-400"
          >لینک خراب (اختیاری)</label
        >
        <div class="flex gap-2">
          <input
            type="text"
            id="brokenLinkInput"
            v-model="reportBrokenLink.currentLink"
            @keydown.enter.prevent="addLinkToList"
            class="flex-grow px-4 py-2.5 text-sm outline-none bg-zinc-800/50 border border-zinc-700 focus:border-red-500 rounded-xl transition-colors"
            placeholder="لینک خراب را اینجا وارد کنید..."
          />
          <button
            type="button"
            @click="addLinkToList"
            title="افزودن لینک"
            class="flex-shrink-0 w-11 h-11 flex items-center justify-center bg-zinc-700 text-white rounded-xl transition-all duration-200 hover:bg-zinc-600"
          >
            <Plus class="w-5 h-5" />
          </button>
        </div>
      </div>

      <TransitionGroup
        v-if="reportBrokenLink.linksList.length > 0"
        name="list"
        tag="div"
        class="space-y-2 max-h-40 overflow-y-auto pr-2"
        style="scrollbar-width: thin"
      >
        <div
          v-for="(link, index) in reportBrokenLink.linksList"
          :key="link"
          class="list-item flex items-center justify-between gap-3 px-4 pt-[13px] pb-2.5 bg-zinc-800/40 rounded-lg border border-zinc-700/50"
        >
          <span class="text-sm text-zinc-300 lg:hidden block flex-1 min-w-0 truncate" :title="link">
            {{ link.length > 70 ? link.substring(0, 40) + '...' : link }}
          </span>

          <span class="text-sm text-zinc-300 lg:block hidden flex-1 min-w-0 truncate" :title="link">
            {{ link.length > 70 ? link.substring(0, 70) + '...' : link }}
          </span>
          <button
            type="button"
            @click="removeLink(index)"
            title="حذف لینک"
            class="flex-shrink-0 p-1.5 -ml-2 -mt-[25px] float-left rounded-full text-zinc-500 hover:text-red-500 hover:bg-red-500/10 transition-colors"
          >
            <X class="w-4 h-4" />
          </button>
        </div>
      </TransitionGroup>

      <div>
        <label for="brokenLinkDesc" class="block mb-2 text-sm font-medium text-zinc-400"
          >توضیحات بیشتر (اختیاری)</label
        >
        <textarea
          id="brokenLinkDesc"
          v-model="reportBrokenLink.description"
          rows="3"
          class="w-full px-5 py-3 text-sm outline-none bg-zinc-800/50 border border-zinc-700 focus:border-red-500 rounded-xl resize-none transition-colors"
          placeholder="مثال: پارت ۲ و ۳ کار نمی‌کنند..."
        ></textarea>
      </div>

      <div class="flex justify-end">
        <button
          type="submit"
          :disabled="reportBrokenLink.isLoading"
          class="bg-green-600 text-sm text-white py-2.5 px-6 rounded-xl cursor-pointer duration-300 hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
        >
          <Send class="w-4 h-4" />
          {{ reportBrokenLink.isLoading ? 'در حال ارسال...' : 'ارسال گزارش' }}
        </button>
      </div>
    </form>
  </BaseModal>

  <BaseModal 
    :is-open="showProblemModal" 
    @close="showProblemModal = false" 
    title="گزارش مشکل"
  >
    <form @submit.prevent="submitProblemReport" class="space-y-5">
      <Transition name="fade">
        <div
          v-if="reportProblem.message"
          class="p-3 rounded-lg text-sm"
          :class="
            reportProblem.messageType === 'success'
              ? 'bg-green-500/20 text-green-400'
              : 'bg-red-500/20 text-red-400'
          "
        >
          {{ reportProblem.message }}
        </div>
      </Transition>
      <div>
        <label for="problemDesc" class="block mb-2 text-sm font-medium text-zinc-400"
          >توضیحات مشکل (الزامی)</label
        >
        <textarea
          id="problemDesc"
          v-model="reportProblem.description"
          rows="5"
          required
          class="w-full px-5 py-3 text-sm outline-none bg-zinc-800/50 border border-zinc-700 focus:border-red-500 rounded-xl resize-none transition-colors"
          placeholder="لطفا مشکل را به طور کامل شرح دهید (مثلا: تصویر کاور نمایش داده نمی‌شود، محتوای متنی ناقص است و...)"
        ></textarea>
      </div>
      <div class="flex justify-end">
        <button
          type="submit"
          :disabled="reportProblem.isLoading"
          class="bg-green-600 text-sm text-white py-2.5 px-6 rounded-xl cursor-pointer duration-300 hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
        >
          <Send class="w-4 h-4" />
          {{ reportProblem.isLoading ? 'در حال ارسال...' : 'ارسال گزارش' }}
        </button>
      </div>
    </form>
  </BaseModal>
</template>

<style scoped>
/* انیمیشن‌های کلی */
@keyframes spin-slow {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.animate-spin-slow {
  animation: spin-slow 2s linear infinite;
}

/* Transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 🔑 [جدید] انیمیشن جابجایی محتوای تب */
.tab-content-enter-active,
.tab-content-leave-active {
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.tab-content-enter-from {
  opacity: 0;
  transform: translateY(15px); /* از کمی پایین‌تر وارد می‌شود */
}

.tab-content-leave-to {
  opacity: 0;
  transform: translateY(-15px); /* به سمت بالا محو می‌شود */
}


.slide-fade-enter-active {
  transition: all 0.4s ease-out;
}

.slide-fade-leave-active {
  transition: all 0.3s ease-in;
}

.slide-fade-enter-from {
  transform: translateX(30px);
  opacity: 0;
}

.slide-fade-leave-to {
  transform: translateX(-30px);
  opacity: 0;
}

.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.4s ease;
}

.slide-up-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.slide-up-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

/* انیمیشن برای لیست لینک‌ها */
.list-enter-active,
.list-leave-active {
  transition: all 0.3s ease;
}
.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

/* استایل‌های Prose برای محتوای HTML */
.prose-invert :deep(p) {
  color: #e4e4e7;
  margin-bottom: 1.25em;
  line-height: 1.8;
}

.prose img {
  margin: -10px 0px !important;
}

.prose-invert :deep(h3) {
  color: #f4f4f5;
  font-size: 1.5rem;
  font-weight: 700;
  margin-top: 1.6em;
  margin-bottom: 0.8em;
}

.prose-invert :deep(ul),
.prose-invert :deep(ol) {
  color: #e4e4e7;
  margin-bottom: 1.25em;
  padding-right: 1.5em;
}

.prose-invert :deep(li) {
  margin-bottom: 0.5em;
  line-height: 1.7;
}

.prose-invert :deep(blockquote) {
  border-right: 4px solid #3b82f6;
  padding-right: 1.5em;
  padding-top: 0.5em;
  padding-bottom: 0.5em;
  margin: 1.5em 0;
  font-style: italic;
  color: #a1a1aa;
  background: rgba(59, 130, 246, 0.05);
  border-radius: 0.5rem;
}

.prose-invert :deep(a) {
  color: #3b82f6;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s;
}

.prose-invert :deep(a:hover) {
  color: #60a5fa;
  text-decoration: underline;
}

.prose-invert :deep(strong) {
  font-weight: 700;
  color: #fafafa;
}

.prose-invert :deep(em) {
  font-style: italic;
  color: #d4d4d8;
}

.prose-invert :deep(code) {
  background: #18181b;
  color: #fbbf24;
  padding: 0.25rem 0.5rem;
  border-radius: 0.375rem;
  font-size: 0.875em;
  font-weight: 500;
}

.prose-invert :deep(img) {
  border-radius: 1rem;
  margin: 1em 0;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
}

.prose-invert :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 2em 0;
}

.prose-invert :deep(tr:hover) {
  background: rgba(39, 39, 42, 0.3);
}

/* اسکرول بار سفارشی */
::-webkit-scrollbar {
  width: 10px;
  height: 10px;
}

::-webkit-scrollbar-track {
  background: #18181b;
}

::-webkit-scrollbar-thumb {
  background: #3f3f46;
  border-radius: 5px;
}

::-webkit-scrollbar-thumb:hover {
  background: #52525b;
}
</style>