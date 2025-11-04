<script setup>
import { ref, watch, onMounted, onUnmounted, nextTick, computed } from 'vue' 
import {
  Bold,
  Italic,
  Strikethrough,
  Underline,
  List,
  ListOrdered,
  Link,
  Quote,
  Heading1,
  Heading2,
  Code,
  Trash2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Palette,
  Image,
  Eraser,
  Minus,
  Baseline, 
} from 'lucide-vue-next'

// --- Props & Emits ---
const props = defineProps({
  modelValue: String,
  placeholder: { type: String, default: 'محتوای اصلی پست را اینجا وارد کنید...' },
})
const emit = defineEmits(['update:modelValue'])

// --- State ---
const editorRef = ref(null)
const activeCommands = ref({})
const showColorPicker = ref(false)
const fontSizeValue = ref('p')
const isInternallyUpdating = ref(false) // 🔑 [کلیدی] پرچم جلوگیری از لوپ
// ... (سایر State ها) ...
const fontSizes = [
  { label: 'پاراگراف', value: 'p' },
  { label: 'تیتر ۱', value: 'H1' },
  { label: 'تیتر ۲', value: 'H2' },
  { label: 'تیتر ۳', value: 'H3' },
]

const currentFontSize = ref('3') 
const fontSizeList = [
  { label: 'خیلی کوچک', value: '1' },
  { label: 'کوچک', value: '2.5' },
  { label: 'معمولی', value: '3' },
  { label: 'متوسط', value: '4' },
  { label: 'بزرگ', value: '5' },
  { label: 'خیلی بزرگ', value: '6' },
  { label: 'بزرگترین', value: '7' },
]

const currentLineHeight = ref('1') 
const lineHeightList = [
  { label: 'فاصله ۱', value: '1' },
  { label: 'فاصله ۱.۲', value: '1.2' },
  { label: 'فاصله ۱.۵', value: '1.5' },
  { label: 'فاصله ۲', value: '2' },
]

const colorPalette = [
  '#FFFFFF',
  '#000000',
  '#FF0000',
  '#0000FF',
  '#FFFF00',
  '#FFA500',
  '#800080',
  '#3b82f6',
  '#22c55e',
  '#ef4444',
  '#71717a',
]

const toolbarButtons = [
  [
    { command: 'bold', icon: Bold, label: 'بولد' },
    { command: 'italic', icon: Italic, label: 'ایتالیک' },
    { command: 'underline', icon: Underline, label: 'زیرخط' },
    { command: 'strikeThrough', icon: Strikethrough, label: 'خط‌خورده' },
    { command: 'removeFormat', icon: Eraser, label: 'حذف فرمت' },
  ],
  [
    { command: 'insertUnorderedList', icon: List, label: 'لیست' },
    { command: 'insertOrderedList', icon: ListOrdered, label: 'لیست شماره‌دار' },
    { command: 'formatBlock', value: 'BLOCKQUOTE', icon: Quote, label: 'نقل قول', type: 'format' },
    { command: 'insertHorizontalRule', icon: Minus, label: 'خط افقی' },
    { command: 'createLink', icon: Link, label: 'لینک' },
    { command: 'undo', icon: Trash2, label: 'بازگشت' },
  ],
  [
    { command: 'justifyRight', icon: AlignRight, label: 'راست چین' },
    { command: 'justifyCenter', icon: AlignCenter, label: 'وسط چین' },
    { command: 'justifyLeft', icon: AlignLeft, label: 'چپ چین' },
    { command: 'justifyFull', icon: AlignJustify, label: 'تراز کامل' },
  ],
]

// --- توابع کمکی ---

/**
 * 🔑 تابع کلیدی: نرمال‌سازی محتوای HTML برای مقایسه دقیق.
 */
function normalizeHtml(html) {
  if (typeof html !== 'string') return ''
  // حذف فضای خالی، <p></p>، <p> </p>، <br>، و <div> های خالی
  let normalized = html.trim()
    .replace(/^<p>\s*(&nbsp;)?\s*<\/p>$/gi, '') 
    .replace(/^<div>\s*<br>\s*<\/div>$/gi, '') 
    .replace(/^<br>$/gi, '') 
    .trim()
    
  return normalized
}


function executeCommand(command, value = null) {
  if (typeof document === 'undefined') return; 
  
  if (command === 'createLink') {
    value = prompt('آدرس لینک (URL) را وارد کنید:')
    if (!value) return
  } else if (command === 'insertImage') {
    const url = prompt('آدرس تصویر (URL) را وارد کنید:')
    if (url) document.execCommand(command, false, url)
    else return
  } else if (command === 'foreColor' || command === 'backColor') {
    if (!value) {
      value = prompt('کد رنگ (مثل #FF0000) را وارد کنید:')
      if (!value) return
    }
  } else if (command === 'formatBlock' && value) {
    document.execCommand(command, false, value)
  }

  document.execCommand(command, false, value)
  editorRef.value.focus()
  updateModel()
  updateActiveStates()
}

function setBlockFormat(event) {
  if (typeof document === 'undefined') return;
  const format = event.target.value
  document.execCommand('formatBlock', false, format)
  updateModel()
  updateActiveStates()
}

function setFontSize(event) {
  if (typeof document === 'undefined') return;
  const size = event.target.value
  document.execCommand('fontSize', false, size)
  editorRef.value.focus()
  updateModel()
  updateActiveStates()
}

function setLineHeight(event) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const value = event.target.value
  const selection = window.getSelection()
  if (!selection.rangeCount) return

  let element = selection.anchorNode
  if (element.nodeType !== Node.ELEMENT_NODE) {
    element = element.parentElement
  }

  while (element && element !== editorRef.value) {
    const styles = getComputedStyle(element)
    if (styles.display === 'block' || ['P', 'H1', 'H2', 'H3', 'DIV', 'BLOCKQUOTE', 'LI'].includes(element.tagName)) {
      element.style.lineHeight = value
      break
    }
    element = element.parentElement
  }

  editorRef.value.focus()
  updateModel()
  updateActiveStates()
}

function applyColorCommand(command, color) {
  executeCommand(command, color)
  showColorPicker.value = false
}

function updateActiveStates() {
  if (typeof document === 'undefined') return;
  
  const newActiveCommands = {}
  toolbarButtons.flat().forEach((btn) => {
    let isActive = false
    try {
      if (btn.command === 'formatBlock' && btn.value) {
        const parent = document.getSelection().anchorNode.parentElement
        if (parent && parent.tagName === btn.value) {
          isActive = true
        }
      } else {
        isActive = document.queryCommandState(btn.command)
      }
    } catch (e) {
      isActive = false
    }
    newActiveCommands[btn.command + (btn.value || '')] = isActive
  })
  activeCommands.value = newActiveCommands

  try {
    const parent = document.getSelection().anchorNode.parentElement
    if (parent) {
      const tagName = parent.tagName
      if (['P', 'H1', 'H2', 'H3'].includes(tagName)) {
        fontSizeValue.value = tagName
      } else {
        fontSizeValue.value = 'p'
      }
    }
  } catch (e) {
    fontSizeValue.value = 'p'
  }

  try {
    const size = document.queryCommandValue('fontSize')
    if (size && fontSizeList.some((f) => f.value === size)) {
      currentFontSize.value = size
    } else {
      currentFontSize.value = '3'
    }
  } catch (e) {
    currentFontSize.value = '3'
  }

  try {
    let element = document.getSelection().anchorNode
    if (element.nodeType !== 1) element = element.parentElement
    let found = false
    while (element && element !== editorRef.value) {
      if (element.style.lineHeight && lineHeightList.some((lh) => lh.value === element.style.lineHeight)) {
        currentLineHeight.value = element.style.lineHeight
        found = true
        break
      }
      const styles = getComputedStyle(element)
      if (styles.display === 'block' || ['P', 'H1', 'H2', 'H3', 'DIV', 'BLOCKQUOTE', 'LI'].includes(element.tagName)) {
        break
      }
      element = element.parentElement
    }
    if (!found) {
      currentLineHeight.value = '1'
    }
  } catch (e) {
    currentLineHeight.value = '1'
  }
}

// 🔑 [اصلاح کلیدی]: استفاده از پرچم برای جلوگیری از لوپ
function updateModel() {
  if (editorRef.value) {
      const htmlContent = editorRef.value.innerHTML
      // 🛑 [حذف شد]: isInternallyUpdating حذف می شود
      emit('update:modelValue', htmlContent)
  }
}

// ----------------------------------------------------------------------
// 🔑 [اصلاح نهایی]: مدیریت همگام‌سازی محتوا با استفاده از نرمال‌سازی
// ----------------------------------------------------------------------
watch(
  () => props.modelValue,
  async (newValue) => {
    // 1. منتظر می‌مانیم تا DOM به‌روز شود.
    await nextTick()

    if (!editorRef.value) return

    const normalizedNewValue = normalizeHtml(newValue)
    const normalizedCurrentDom = normalizeHtml(editorRef.value.innerHTML)
    
    // 🔑 [کلیدی] اگر در حال به‌روزرسانی داخلی نیستیم و مقادیر متفاوتند، DOM را به‌روز کن
    if (!isInternallyUpdating.value && normalizedNewValue !== normalizedCurrentDom) { 
      
      if (normalizedNewValue) {
        // 3. اگر محتوای واقعی وجود دارد، آن را اعمال کن
        editorRef.value.innerHTML = newValue 
        editorRef.value.classList.remove('is-placeholder')
      } else {
        // 4. اگر محتوا خالی بود، مطمئن شو محتوای HTML را پاک کنیم
        editorRef.value.innerHTML = ''
        editorRef.value.classList.add('is-placeholder')
      }
    }
  },
  { immediate: true }, 
) 
// ----------------------------------------------------------------------

// Listenerها و مدیریت Placeholder (بدون تغییر در منطق)
onMounted(() => {
  if (editorRef.value) {
    // 1. اعمال محتوای اولیه از props.modelValue
    if (props.modelValue && props.modelValue.trim() !== '') {
        editorRef.value.innerHTML = props.modelValue
        editorRef.value.classList.remove('is-placeholder')
    } else {
        editorRef.value.classList.add('is-placeholder')
    }

    // 2. تنظیم Listenerها
    editorRef.value.addEventListener('mouseup', updateActiveStates)
    editorRef.value.addEventListener('keyup', updateActiveStates)
    // ... (سایر Listenerها) ...
    updateActiveStates()
  }
});

onUnmounted(() => {
  if (editorRef.value) {
    editorRef.value.removeEventListener('mouseup', updateActiveStates)
    editorRef.value.removeEventListener('keyup', updateActiveStates)
    if (typeof document !== 'undefined') {
        document.removeEventListener('click', (e) => {
            if (showColorPicker.value && !e.target.closest('.color-picker-container')) {
              showColorPicker.value = false
            }
        })
    }
  }
})

// watch نهایی برای مدیریت کلاس placeholder
watch(
  () => props.modelValue,
  (newValue) => {
    if (editorRef.value) {
      if (!newValue || normalizeHtml(newValue) === '') {
        editorRef.value.classList.add('is-placeholder')
      } else {
        editorRef.value.classList.remove('is-placeholder')
      }
    }
  },
  { immediate: true },
)
</script>

<template>
  <div class="border border-zinc-700 rounded-xl bg-zinc-900 flex flex-col">
    <div class="flex flex-wrap gap-2 p-2 border-b border-zinc-700 flex-shrink-0">
      <select
        v-model="fontSizeValue"
        @change="setBlockFormat"
        class="bg-zinc-800 pl-8 pr-3 py-1.5 rounded-md text-sm text-zinc-200 outline-none cursor-pointer appearance-none"
      >
        <option v-for="size in fontSizes" :key="size.value" :value="size.value">
          {{ size.label }}
        </option>
      </select>

      <select
        v-model="currentFontSize"
        @change="setFontSize"
        title="اندازه فونت"
        class="bg-zinc-800 px-3 py-1.5 rounded-md text-sm text-zinc-200 outline-none cursor-pointer appearance-none"
      >
        <option v-for="size in fontSizeList" :key="size.value" :value="size.value">
          {{ size.label }}
        </option>
      </select>

      <div class="relative flex items-center bg-zinc-700 rounded-md" title="فاصله خطوط">
        <select
          v-model="currentLineHeight"
          @change="setLineHeight"
          class="bg-zinc-800 pl-8 pr-3 py-1.5 rounded-md text-sm text-zinc-200 outline-none cursor-pointer appearance-none"
        >
          <option v-for="lh in lineHeightList" :key="lh.value" :value="lh.value">
            {{ lh.label }}
          </option>
        </select>
      </div>

      <template v-for="(block, index) in toolbarButtons" :key="index">
        <div class="flex gap-1 border-r border-zinc-700 pr-2 last:border-r-0">
          <button
            v-for="btn in block"
            :key="btn.command + (btn.value || '')"
            type="button"
            @click="executeCommand(btn.command, btn.value)"
            :title="btn.label"
            class="p-1.5 rounded-md transition-colors text-zinc-400 hover:bg-zinc-700 hover:text-white"
            :class="{
              'bg-zinc-700 text-white':
                activeCommands[btn.command + (btn.value || '')],
            }"
          >
            <component :is="btn.icon" class="w-4 h-4" />
          </button>
        </div>
      </template>

      <div class="flex gap-1 color-picker-container relative">
        <button
          type="button"
          @click="showColorPicker = !showColorPicker"
          title="رنگ‌ها"
          class="p-1.5 rounded-md transition-colors text-zinc-400 hover:bg-zinc-700 hover:text-white"
          :class="{ 'bg-zinc-700': showColorPicker }"
        >
          <Palette class="w-4 h-4" />
        </button>

        <button
          type="button"
          @click="executeCommand('insertImage')"
          title="درج تصویر از URL"
          class="p-1.5 rounded-md transition-colors text-zinc-400 hover:bg-zinc-700 hover:text-white"
        >
          <Image class="w-4 h-4" />
        </button>

        <div
          v-if="showColorPicker"
          @click.stop
          class="absolute right-0 top-full mt-2 z-10 p-3 bg-zinc-700 rounded-lg shadow-lg grid grid-cols-6 gap-2"
          style="width: 200px"
        >
          <button
            v-for="color in colorPalette"
            :key="color"
            @click="applyColorCommand('foreColor', color)"
            type="button"
            :title="color"
            class="w-6 h-6 rounded-full border border-zinc-600 hover:opacity-80 transition-opacity"
            :style="{ backgroundColor: color }"
          ></button>

          <button
            @click="applyColorCommand('backColor', '#FFFF00')"
            type="button"
            title="رنگ پس‌زمینه (Highlight)"
            class="col-span-6 mt-2 text-zinc-200 bg-zinc-600 hover:bg-zinc-500 rounded-md py-1 text-sm"
          >
            هایلایت (Yellow)
          </button>
        </div>
      </div>
    </div>

    <div
      ref="editorRef"
      contenteditable="true"
      @input="updateModel"
      @keyup="updateActiveStates"
      @mouseup="updateActiveStates"
      class="editor-content px-5 py-5 min-h-[300px] text-sm outline-none overflow-y-auto w-full flex-grow"
      :placeholder="placeholder"
    ></div>
  </div>
</template>

<style scoped>
/* کلاس‌های CSS اختصاصی برای ظاهر ویرایشگر */

.editor-content {
  font-family: 'Vazirmatn', sans-serif;
  color: #e4e4e7; /* text-zinc-200 */
}

/* --- استایل دهی به Placeholder --- */
.editor-content:empty:not(:focus)::before {
  content: attr(placeholder);
  color: #71717a; /* zinc-500 */
  font-style: italic;
  pointer-events: none;
}

/* این کلاس‌ها برای فرمت‌های اعمال شده در editor ضروری هستند
*/
.editor-content :deep(a) {
  color: #3b82f6;
  text-decoration: underline;
}
.editor-content :deep(p),
.editor-content :deep(ul),
.editor-content :deep(ol),
.editor-content :deep(blockquote),
.editor-content :deep(h1),
.editor-content :deep(h2),
.editor-content :deep(h3) {
  margin-bottom: 1em;
}
.editor-content :deep(ul),
.editor-content :deep(ol) {
  margin-right: 25px; /* برای راست چین */
  padding-right: 0;
}
.editor-content :deep(blockquote) {
  border-right: 4px solid #3b82f6;
  padding-right: 15px;
  margin-right: 0;
  font-style: italic;
  color: #a1a1aa;
}
.editor-content :deep(h1) {
  font-size: 2em;
  font-weight: bold;
  margin-top: 1em;
  color: #fff;
}
.editor-content :deep(h2) {
  font-size: 1.5em;
  font-weight: bold;
  margin-top: 1em;
  color: #fff;
}
.editor-content :deep(h3) {
  font-size: 1.25em;
  font-weight: bold;
  margin-top: 1em;
  color: #fff;
}
.editor-content :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  margin: 1em 0;
}
</style>