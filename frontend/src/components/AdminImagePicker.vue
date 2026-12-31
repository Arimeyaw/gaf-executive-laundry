<script setup lang="ts">
import axios from 'axios'
import { onBeforeUnmount, ref, watch } from 'vue'
import { ImagePlus, LoaderCircle, Trash2 } from 'lucide-vue-next'
import { adminUploadService } from '../services/admin-upload.service'
import { getErrorMessage } from '../services/auth.service'

const props = defineProps<{ modelValue: string; label?: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string]; 'uploading-change': [value: boolean] }>()
const input = ref<HTMLInputElement | null>(null)
const preview = ref('')
const uploading = ref(false)
const preparing = ref(false)
const error = ref('')
let localPreview = ''

watch(() => props.modelValue, (value) => { if (!localPreview) preview.value = value }, { immediate: true })
onBeforeUnmount(() => { if (localPreview) URL.revokeObjectURL(localPreview) })

async function chooseImage(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  error.value = ''
  if (localPreview) URL.revokeObjectURL(localPreview)
  localPreview = URL.createObjectURL(file)
  preview.value = localPreview
  if (file.type && !file.type.startsWith('image/')) {
    error.value = 'Choose an image file.'
    if (input.value) input.value.value = ''
    return
  }
  if (file.size > 25 * 1024 * 1024) {
    error.value = 'This image is over 25 MB. Choose a smaller photo.'
    if (input.value) input.value.value = ''
    return
  }
  uploading.value = true
  preparing.value = true
  emit('uploading-change', true)
  try {
    const uploadFile = await prepareImage(file)
    preparing.value = false
    const result = await adminUploadService.image(uploadFile)
    emit('update:modelValue', result.url)
    preview.value = result.url
    URL.revokeObjectURL(localPreview)
    localPreview = ''
  } catch (cause) {
    if (cause instanceof Error && cause.message.startsWith('IMAGE_PICKER:')) {
      error.value = cause.message.replace('IMAGE_PICKER:', '')
    } else if (axios.isAxiosError(cause) && !cause.response) {
      error.value = 'Could not reach the upload service. Check that the backend is running, then try again.'
    } else {
      error.value = getErrorMessage(cause)
    }
    preview.value = props.modelValue
    URL.revokeObjectURL(localPreview)
    localPreview = ''
  } finally {
    uploading.value = false
    preparing.value = false
    emit('uploading-change', false)
    if (input.value) input.value.value = ''
  }
}

async function prepareImage(file: File): Promise<File> {
  if (['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size <= 5 * 1024 * 1024) return file
  if (typeof createImageBitmap === 'undefined') {
    throw new Error('IMAGE_PICKER:This photo needs conversion. Choose a JPEG, PNG, or WebP under 5 MB.')
  }
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('IMAGE_PICKER:This photo format could not be read. Save it as JPEG, PNG, or WebP and try again.')
  }
  try {
    const maxDimension = 1800
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('IMAGE_PICKER:Your browser could not prepare this image.')
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.84))
    if (!blob) throw new Error('IMAGE_PICKER:Your browser could not prepare this image.')
    if (blob.size > 5 * 1024 * 1024) throw new Error('IMAGE_PICKER:This photo is still too large after resizing. Choose a smaller image.')
    const filename = `${file.name.replace(/\.[^.]+$/, '') || 'laundry-photo'}.jpg`
    return new File([blob], filename, { type: 'image/jpeg', lastModified: Date.now() })
  } finally {
    bitmap.close()
  }
}

function clearImage() {
  if (localPreview) URL.revokeObjectURL(localPreview)
  localPreview = ''
  preview.value = ''
  emit('update:modelValue', '')
  error.value = ''
}
</script>

<template>
  <div class="image-picker">
    <span class="image-picker-label">{{ label || 'Product photo' }}</span>
    <div class="image-picker-row">
      <div class="image-picker-preview"><img v-if="preview" :src="preview" alt="Selected image preview"/><ImagePlus v-else :size="24"/></div>
      <div class="image-picker-actions">
        <input ref="input" type="file" accept="image/*" @change="chooseImage"/>
        <button type="button" class="image-picker-button" :disabled="uploading" @click="input?.click()">
          <LoaderCircle v-if="uploading" :size="16" class="spin"/><ImagePlus v-else :size="16"/>
          {{ preparing ? 'Preparing photo…' : uploading ? 'Uploading photo…' : preview ? 'Change photo' : 'Choose image' }}
        </button>
        <button v-if="preview" type="button" class="image-picker-clear" :disabled="uploading" @click="clearImage"><Trash2 :size="14"/> Remove</button>
        <small>JPEG, PNG or WebP · up to 5 MB</small>
      </div>
    </div>
    <p v-if="error" class="image-picker-error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.image-picker{display:grid;gap:8px;margin:12px 0}.image-picker-label{color:#536170;font-size:12px;font-weight:600}.image-picker-row{display:flex;align-items:center;gap:13px;padding:11px;border:1px dashed #cbd3db;border-radius:8px;background:#fafbfc}.image-picker-preview{display:grid;place-items:center;width:72px;height:72px;flex:none;overflow:hidden;border-radius:6px;background:#f0f1f2;color:#9b8250}.image-picker-preview img{width:100%;height:100%;object-fit:cover}.image-picker-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px}.image-picker-actions input{display:none}.image-picker-button,.image-picker-clear{display:inline-flex;align-items:center;gap:6px;padding:9px 11px;border:1px solid #dfe4e8;border-radius:5px;background:white;color:#14283f;font:600 12px inherit;cursor:pointer}.image-picker-button:disabled,.image-picker-clear:disabled{opacity:.6}.image-picker-clear{color:#795353}.image-picker-actions small{width:100%;color:#77818c;font-size:10px}.image-picker-error{margin:0;color:#943c36;font-size:11px}.spin{animation:spin 1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}@media(max-width:420px){.image-picker-row{align-items:flex-start}.image-picker-preview{width:58px;height:58px}}
</style>
