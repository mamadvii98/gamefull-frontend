<script setup>
import { X } from 'lucide-vue-next'

// 🔑 [کلیدی] تعیین نام های Prop و Emit برای رفع هشدارهای Vue
const props = defineProps({
  // 🔑 تغییر modelValue به isOpen برای تطابق با BaseModal
  isOpen: { 
    type: Boolean, 
    default: false 
  }, 
  // 🔑 [جدید] prop برای مدیریت حالت Danger (برای مودال های حذف/تایید)
  isDanger: { 
    type: Boolean, 
    default: false 
  },
  title: { 
    type: String, 
    default: 'عنوان مودال' 
  },
})

// 🔑 [کلیدی] تعریف emits برای رفع هشدار Vue
const emit = defineEmits(['close']) 

// --- Logic ---
function closeModal() {
  emit('close') // 🔑 استفاده از رویداد 'close' به جای 'update:modelValue'
}

// 🔑 [جدید] اگر کاربر دکمه Escape را بزند، مودال بسته شود
if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && props.isOpen) {
      closeModal()
    }
  })
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="isOpen" 
        @click.self="closeModal"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
        dir="rtl"
      >
        <div
          class="relative m-5 w-full max-w-2xl rounded-3xl bg-zinc-900 border shadow-2xl"
          :class="{ 
            'border-red-800': isDanger, 
            'border-zinc-800': !isDanger 
          }"
        >
          <div
            class="flex items-center justify-between p-5 border-b border-zinc-800"
          >
            <h3 class="text-lg font-bold text-zinc-200">{{ title }}</h3>
            <button
              @click="closeModal"
              class="p-1 rounded-full text-zinc-500 hover:text-white hover:bg-zinc-700 transition-colors"
            >
              <X class="w-5 h-5" />
            </button>
          </div>

          <div
            class="modal-body-scroll p-6 text-zinc-300 max-h-[70vh] overflow-y-auto"
          >
            <slot />
          </div>

          <div
            v-if="$slots.footer"
            class="flex justify-end gap-3 p-5 border-t border-zinc-800 bg-zinc-900/50 rounded-b-3xl"
          >
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.3s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

/* [جدید]
  کدهای CSS سفارشی‌سازی اسکرول‌بار شما
*/
.modal-body-scroll {
  --sb-track-color: #0c0c0e;
  --sb-thumb-color: #ed1c24;
  --sb-size: 9px;

  /* برای مرورگرهای فایرفاکس */
  scrollbar-color: var(--sb-thumb-color) var(--sb-track-color);
  scrollbar-width: thin; /* یا 'auto' */
}

/* برای مرورگرهای WebKit (کروم، اج، سافاری) */
.modal-body-scroll::-webkit-scrollbar {
  width: var(--sb-size);
}

.modal-body-scroll::-webkit-scrollbar-track {
  background: var(--sb-track-color);
  border-radius: 3px;
}

.modal-body-scroll::-webkit-scrollbar-thumb {
  background: var(--sb-thumb-color);
  border-radius: 3px;
}
</style>