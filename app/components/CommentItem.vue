<script setup>
import { computed } from 'vue'
import { Reply, User, ShieldCheck, CornerDownRight } from 'lucide-vue-next'
import multiavatar from '@multiavatar/multiavatar/esm'

const {
  comment,
  depth = 0,
  onReply,
} = defineProps({
  comment: Object,
  depth: { type: Number, default: 0 },
  onReply: { type: Function, required: true },
})

// --- Computed Properties ---

// بررسی اینکه آیا کامنت برای مدیر است
const isAdmin = computed(() => comment.author_name === 'مدیر وبسایت')

// منطق آواتار
const avatarSeed = computed(() => {
  if (comment.user_id) return comment.user_id
  if (comment.guest_name) return comment.guest_name.trim().toLowerCase()
  return 'anonymous-user'
})
const avatarSvg = computed(() => {
  return multiavatar(avatarSeed.value)
})

// [تغییر یافته] محاسبه کلاس تورفتگی به pr-10
const indentClass = computed(() => {
  if (depth === 0) return ''
  // از pl-10 (padding-left) به pr-10 (padding-right) تغییر کرد
  return `pr-10`
})

// فرمت تاریخ خواناتر
const formattedDate = computed(() => {
  const date = new Date(comment.created_at)
  return new Intl.DateTimeFormat('fa-IR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
})
</script>

<template>
  <div class="comment-wrapper relative" :class="[indentClass]">
    
    <div v-if="depth > 0" class="thread-lines absolute right-4 top-0 h-full w-px">
      <div class="absolute right-0 top-0 h-full w-px bg-zinc-700/70"></div>
      <div class="absolute right-0 top-6 h-px w-6 bg-zinc-700/70"></div>
    </div>

    <article
      class="comment-box relative bg-zinc-900/70 backdrop-blur-sm rounded-lg shadow-xl shadow-black/30"
      :class="[
        isAdmin
          ? 'admin-comment'
          : 'user-comment',
      ]"
    >
      <header class="flex items-center gap-3 p-4">
        <div class="avatar-wrapper flex-shrink-0 relative">
          <div
            v-if="isAdmin"
            class="w-9 h-9 lg:w-12 lg:h-12 rounded-full bg-gradient-to-br from-red-500 to-red-700 p-0.5 shadow-2xl shadow-red-500"
          >
            <div
              class="w-full h-full rounded-full bg-zinc-900 flex items-center justify-center"
            >
              <img class="w-5 h-5 lg:w-7 lg:h-7" src="/favicon.ico" alt="Admin" />
            </div>
          </div>
          <div
            v-else
            v-html="avatarSvg"
            class="w-8 h-8 lg:w-12 lg:h-12 rounded-full shadow-md overflow-hidden"
          ></div>
        </div>

        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between">
            <div class="flex items-center lg:gap-1.5 gap-0.5">
              <span
                class="text-sm lg:text-lg"
                :class="isAdmin ? 'text-red-500' : 'text-zinc-200'"
              >
                {{ comment.author_name }}
              </span>
              <ShieldCheck
                v-if="isAdmin"
                class="lg:w-5 lg:h-5 w-4 h-4 text-red-500 flex-shrink-0"
                title="مدیر وبسایت"
              />
            </div>
            
            <span class="lg:text-xs text-[10px] text-zinc-400 lg:mt-1 sm:mt-0 flex-shrink-0">
              {{ formattedDate }}
            </span>
          </div>
          
          <div v-if="depth > 0" class="lg:text-xs text-[10px] text-zinc-500 flex items-center gap-1 mt-0.5">
            <CornerDownRight class="w-3 h-3" />
            <span>در پاسخ به کامنت بالاتر</span>
          </div>
        </div>
      </header>

      <div class="px-4 py-4 -mt-2">
        <p
          class="comment-content text-zinc-300 text-sm lg:text-base leading-relaxed break-words"
          v-html="comment.content"
        ></p>
      </div>

      <footer
        class="mt-1 pt-3 pb-3 px-3 border-t border-zinc-800/50 flex justify-end items-center gap-4"
      >
        
        <div
          v-if="depth > 0"
          class="flex items-center gap-1 text-xs text-zinc-600"
          title="عمق پاسخ"
        >
        <div
          class="w-1.5 h-1.5 rounded-full"
          :class="
            depth === 1 ? 'bg-blue-500' : depth === 2 ? 'bg-green-500' : 'bg-purple-500'
          "
        ></div>
          <span>پاسخ {{ depth }}</span>
        </div>

        <button
          v-if="depth < 3"
          @click="onReply(comment.id, comment.author_name)"
          class="flex items-center gap-1.5 text-xs lg:text-sm font-medium text-zinc-400 rounded-md px-3 py-1.5 transition-all duration-200 bg-zinc-800/50 hover:bg-red-600/30 hover:text-red-400"
        >
          <Reply class="w-4 h-4" />
          <span>پاسخ</span>
        </button>
        <span v-else class="text-zinc-600 text-xs lg:text-sm">
          (حداکثر عمق پاسخ)
        </span>

      </footer>
    </article>

    <div
      v-if="comment.children && comment.children.length"
      class="mt-4 space-y-4"
    >
      <CommentItem
        v-for="child in comment.children"
        :key="child.id"
        :comment="child"
        :depth="depth + 1"
        :on-reply="onReply"
      />
    </div>
  </div>
</template>

<style scoped>
/* انیمیشن ظاهر شدن ظریف */
.comment-box {
  animation: fadeUp 0.4s ease-out forwards;
  opacity: 0;
}

@keyframes fadeUp {
  from {
    opacity: 0;
    transform: translateY(15px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* استایل‌های کلیدی برای ظاهر "گیمینگ" */

/* استایل پایه کاربر */
.user-comment {
  border: 1px solid transparent;
  transition:
    border-color 0.3s ease,
    background-color 0.3s ease;
  border-color: theme('colors.zinc.800');
}
.user-comment:hover {
  border-color: theme('colors.zinc.700');
  background-color: theme('colors.zinc.900');
}

/* استایل ویژه و درخشان مدیر (Admin)
*/
.admin-comment {
  position: relative;
  overflow: hidden;
  border: 1px solid theme('colors.red.500/30');
  background: radial-gradient(
    circle at 0% 0%,
    theme('colors.red.950/40'),
    theme('colors.zinc.900/60') 60%
  );
}

.admin-comment::before {
  content: '';
  position: absolute;
  /* نوار قرمز در سمت راست (start در RTL) */
  right: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: linear-gradient(
    180deg,
    theme('colors.red.600') 0%,
    theme('colors.red.400') 100%
  );
  box-shadow:
    0 0 12px theme('colors.red.500'),
    0 0 5px theme('colors.red.600');
}

/* خطوط اتصال (Thread Lines) */
.comment-wrapper {
  transition: background-color 0.2s ease;
}
/* هایلایت کردن کل زنجیره کامنت در زمان هاور */
.comment-wrapper:hover > .comment-box {
  background-color: theme('colors.zinc.800/50');
}

/* استایل برای محتوای HTML (مانند کامنت‌های مدیر) */
.comment-content :deep(p) {
  margin: 0 0 0.5em 0;
}
.comment-content :deep(p:last-child) {
  margin-bottom: 0;
}
.comment-content :deep(a) {
  color: theme('colors.blue.400');
  text-decoration: none;
  font-weight: 500;
}
.comment-content :deep(a:hover) {
  text-decoration: underline;
}
.comment-content :deep(strong) {
  font-weight: 700;
  color: theme('colors.zinc.100');
}
.comment-content :deep(em) {
  font-style: italic;
  color: theme('colors.zinc.400');
}
.comment-content :deep(blockquote) {
  border-right: 3px solid theme('colors.zinc.700');
  padding-right: 12px;
  margin-right: 5px;
  color: theme('colors.zinc.400');
  font-style: italic;
}
</style>